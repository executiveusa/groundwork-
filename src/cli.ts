import { registerFounderCommands } from "./founder/cli.js"
import fs from "node:fs"
import path from "node:path"
import { Command } from "commander"

import { type AuditInputs, SYSTEM_PROMPT, analyze, buildUserPrompt } from "./analyze.js"
import { brand } from "./brand.js"
import { crawlSite } from "./crawl.js"
import {
  ApprovalError,
  approvalCard,
  appendAudit,
  budgetStatus,
  buildReceipt,
  decide,
  loadApprovals,
  loadAudit,
  loadBudget,
  proposeAction,
  renderReceipt,
  saveApprovals,
  saveBudget,
  saveReceipt,
  verifyChain,
} from "./gateway/index.js"
import { actionSchema } from "./gateway/types.js"
import { applicableChecklist, loadChecklist, loadPresence } from "./kb.js"
import { clientDir } from "./paths.js"
import { checkPresence } from "./presence.js"
import { type IrsRecord, lookupEin, searchOrgs } from "./records.js"
import { renderHtml, renderMarkdown, roadmapCsv } from "./report.js"
import { type Profile, PROFILE_TAGS, findingsFileSchema, profileSchema } from "./schema.js"
import { type SearchResult, firecrawlSearch, planQueries } from "./search.js"
import { technicalChecks } from "./technical.js"
import { createWorkspace, renderWalk, walkTest, workspaceDir } from "./workspace/index.js"

const read = <T>(slug: string, file: string, fallback: T): T => {
  const p = path.join(clientDir(slug), file)

  return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, "utf8")) as T) : fallback
}
const write = (slug: string, file: string, data: unknown) => {
  fs.mkdirSync(clientDir(slug), { recursive: true })
  fs.writeFileSync(path.join(clientDir(slug), file), typeof data === "string" ? data : JSON.stringify(data, null, 2))
}
const profileOf = (slug: string) => profileSchema.parse(read(slug, "profile.json", null))

function gather(slug: string): AuditInputs {
  const profile = profileOf(slug)
  const crawl = read(slug, "crawl.json", null)
  if (!crawl) throw new Error(`Run "audit scan ${slug}" first.`)

  return {
    profile,
    crawl,
    tech: read(slug, "tech.json", []),
    record: read<IrsRecord | null>(slug, "record.json", null),
    searches: read<SearchResult[]>(slug, "searches.json", []),
    presence: read(slug, "presence.json", []),
    checklist: applicableChecklist(profile),
  }
}

const program = new Command().name("audit").description(`${brand.name}: nonprofit website trust and funding-readiness audit`)

program
  .command("init <slug>")
  .requiredOption("--name <name>")
  .requiredOption("--url <url>")
  .option("--ein <ein>")
  .option("--state <st>")
  .option("--tags <tags>", `comma list: ${PROFILE_TAGS.join(",")}`, "")
  .option("--consent", "the site owner has asked for this audit")
  .action((slug: string, o: { name: string; url: string; ein?: string; state?: string; tags: string; consent?: boolean }) => {
    const profile: Profile = profileSchema.parse({
      slug, name: o.name, url: o.url, ein: o.ein, state: o.state?.toUpperCase(),
      tags: o.tags.split(",").map((t) => t.trim()).filter(Boolean), consentToAudit: Boolean(o.consent),
    })
    write(slug, "profile.json", profile)
    console.log(`Created ${path.join(clientDir(slug), "profile.json")}. Edit it to add leaders, funders and notes.`)
  })

program.command("scan <slug>").option("--max-pages <n>", "", "25").description("crawl, technical checks, IRS record").action(async (slug: string, o: { maxPages: string }) => {
  const profile = profileOf(slug)
  if (!profile.consentToAudit) console.warn("Note: consentToAudit is false. Free scans use public pages only; do not share findings about a named organization.")
  const crawl = await crawlSite(profile.url, Number(o.maxPages))
  write(slug, "crawl.json", crawl)
  write(slug, "tech.json", technicalChecks(crawl))
  if (profile.ein) {
    try {
      write(slug, "record.json", await lookupEin(profile.ein))
    } catch (e) {
      console.warn(`IRS lookup failed: ${(e as Error).message}`)
    }
  }
  const t = technicalChecks(crawl)
  console.log(`Crawled ${crawl.pages.length} pages, ${crawl.errors.length} errors. Technical checks: ${t.filter((x) => x.ok).length} pass, ${t.filter((x) => !x.ok).length} fail.`)
})

program.command("search <slug>").description("run the outside-world query plan (Firecrawl if FIRECRAWL_API_KEY set, else write queries to run by hand)").action(async (slug: string) => {
  const plan = planQueries(profileOf(slug))
  const key = process.env.FIRECRAWL_API_KEY
  if (!key) {
    write(slug, "search-queries.md", plan.map((p) => `- **${p.purpose}**: \`${p.query}\``).join("\n"))
    console.log(`No FIRECRAWL_API_KEY. Run the queries in ${path.join(clientDir(slug), "search-queries.md")} yourself and save hits as searches.json ([{id,query,provider,hits:[{title,url,snippet}]}]).`)

    return
  }
  const out: SearchResult[] = []
  for (const item of plan) out.push(await firecrawlSearch(item, key))
  write(slug, "searches.json", out)
  console.log(`Ran ${out.length} searches.`)
})

program.command("presence <slug>").description("where the org is and is not listed").action((slug: string) => {
  const i = gather(slug)
  const res = checkPresence(loadPresence(), i.crawl, i.searches, i.profile)
  write(slug, "presence.json", res)
  for (const r of res) console.log(`${r.status.padEnd(9)} ${r.entry.name}`)
})

program.command("checklist <slug>").description("list the checklist items that apply to this organization").action((slug: string) => {
  for (const c of applicableChecklist(profileOf(slug))) console.log(`${c.severity} ${c.id.padEnd(34)} ${c.title}`)
})

program.command("prompt <slug>").description("write analysis-prompt.md for use inside Claude Code (no API key)").action((slug: string) => {
  const i = gather(slug)
  write(slug, "analysis-prompt.md", `# System\n${SYSTEM_PROMPT}\n\n# Task\n${buildUserPrompt(i)}\n\nWrite the result as JSON matching findingsFileSchema to ${path.join(clientDir(slug), "findings.json")}.`)
  console.log(`Wrote ${path.join(clientDir(slug), "analysis-prompt.md")}`)
})

program.command("analyze <slug>").description("call the Claude API for the per-organization analysis").action(async (slug: string) => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not set. Use "audit prompt" with Claude Code instead.')
  write(slug, "findings.json", await analyze(gather(slug)))
  console.log("Wrote findings.json")
})

program.command("report <slug>").description("render report.html, report.md and roadmap.csv from findings.json").action((slug: string) => {
  const profile = profileOf(slug)
  const f = findingsFileSchema.parse(read(slug, "findings.json", null))
  write(slug, "report.md", renderMarkdown(profile, f))
  write(slug, "report.html", renderHtml(profile, f))
  write(slug, "roadmap.csv", roadmapCsv(f))
  console.log(`Wrote report.html, report.md, roadmap.csv in ${clientDir(slug)}`)
})

program.command("lookup-ein <ein>").action(async (ein: string) => console.log(JSON.stringify(await lookupEin(ein), null, 2)))
program.command("find-org <query>").option("--state <st>").action(async (q: string, o: { state?: string }) => console.log(JSON.stringify(await searchOrgs(q, o.state), null, 2)))

program.command("kb-check").description("validate the knowledge base").action(() => {
  const items = loadChecklist()
  const presence = loadPresence()
  console.log(`checklist: ${items.length} items, presence: ${presence.length} entries. OK`)
})

// ---- Workspace (ICM) ------------------------------------------------------------------------------
// One folder per organization: numbered stages carry the sequence, plain markdown carries the
// state, and a human can open any folder and see where the work stands.

program
  .command("workspace <slug>")
  .description("create the ICM workspace for a client and run the cold walk test")
  .option("--force", "overwrite an existing workspace")
  .action((slug: string, o: { force?: boolean }) => {
    const profile = profileOf(slug)
    const { dir, files } = createWorkspace(
      { slug, name: profile.name, url: profile.url, orgType: profile.orgType, stage: profile.stage, state: profile.state },
      { force: o.force },
    )
    console.log(`Created ${dir} (${files.length} files).`)
    console.log(renderWalk(walkTest(dir)))
  })

program
  .command("walk <slug>")
  .description("run the cold walk test on an existing workspace")
  .action((slug: string) => {
    const dir = workspaceDir(slug)
    if (!fs.existsSync(dir)) throw new Error(`No workspace for ${slug}. Run "audit workspace ${slug}" first.`)
    const result = walkTest(dir)
    console.log(renderWalk(result))
    if (!result.ok) process.exit(1)
  })

// ---- Gateway (approvals, receipts, budget) -------------------------------------------------------
// Nothing that sends, spends, publishes, files or deletes runs without a human approval that is
// bound to the exact content of the action.

const listArg = (value: string) => value.split("|").map((s) => s.trim()).filter(Boolean)

program
  .command("propose <slug>")
  .description("propose an action for approval and print the card a human answers")
  .requiredOption("--kind <kind>", "send_email | post_social | publish_page | spend | file_registry | delete | schedule | other")
  .requiredOption("--summary <text>", "one line describing what will happen")
  .option("--account <account>", "which connected account acts")
  .option("--to <list>", "recipients, pipe separated")
  .option("--target <target>", "URL or record the action lands on")
  .option("--body <text>", "the exact text that will be sent or published")
  .option("--cost <usd>", "projected cost in USD", "0")
  .option("--effect <list>", "side effects the user did not ask for, pipe separated")
  .action((slug: string, o: { kind: string; summary: string; account?: string; to?: string; target?: string; body?: string; cost: string; effect?: string }) => {
    const action = actionSchema.parse({
      kind: o.kind,
      summary: o.summary,
      account: o.account,
      recipients: o.to ? listArg(o.to) : [],
      target: o.target,
      body: o.body,
      costUsd: Number(o.cost) || 0,
      sideEffects: o.effect ? listArg(o.effect) : [],
    })
    const approval = proposeAction(action)
    saveApprovals(slug, [...loadApprovals(slug), approval])
    appendAudit(slug, { ts: approval.proposedAt, type: "proposed", actor: "agent", actionId: approval.id, actionHash: approval.hash, detail: { kind: action.kind, summary: action.summary } })
    console.log(approvalCard(approval))
  })

const decideCommand = (name: string, decision: "approve" | "deny" | "dismiss") =>
  program
    .command(`${name} <slug> <id>`)
    .description(`${name} a proposed action`)
    .option("--by <who>", "who decided")
    .option("--note <text>", "why")
    .action((slug: string, id: string, o: { by?: string; note?: string }) => {
      const approvals = loadApprovals(slug)
      const index = approvals.findIndex((a) => a.id === id)
      if (index < 0) throw new Error(`No approval with id ${id}.`)
      try {
        approvals[index] = decide(approvals[index] as never, decision, o)
      } catch (e) {
        if (e instanceof ApprovalError) throw new Error(e.message)
        throw e
      }
      saveApprovals(slug, approvals)
      appendAudit(slug, { ts: new Date().toISOString(), type: decision, actor: o.by ?? "owner", actionId: id, actionHash: approvals[index]?.hash, detail: { note: o.note ?? "" } })
      console.log(`${id}: ${approvals[index]?.status}`)
    })

decideCommand("approve", "approve")
decideCommand("deny", "deny")
decideCommand("dismiss", "dismiss")

program
  .command("approvals <slug>")
  .description("list proposed actions and their status")
  .action((slug: string) => {
    for (const a of loadApprovals(slug)) {
      console.log(`${a.status.padEnd(10)} ${a.id.padEnd(18)} ${a.action.kind.padEnd(13)} ${a.action.summary}`)
    }
  })

program
  .command("receipt <slug> <id>")
  .description("write a receipt for an executed action: what was read, sent, skipped and what it cost")
  .option("--read <list>", "what the agent read", "")
  .option("--sent <list>", "what the agent sent", "")
  .option("--skipped <list>", "what the agent did not touch", "")
  .action((slug: string, id: string, o: { read: string; sent: string; skipped: string }) => {
    const approvals = loadApprovals(slug)
    const approval = approvals.find((a) => a.id === id)
    if (!approval) throw new Error(`No approval with id ${id}.`)
    if (approval.status !== "approved" && approval.status !== "executed") {
      throw new Error(`Action ${id} is ${approval.status}; it was never approved.`)
    }
    const receipt = buildReceipt({
      approval,
      read: listArg(o.read),
      sent: listArg(o.sent),
      skipped: listArg(o.skipped),
    })
    saveReceipt(slug, receipt)
    const index = approvals.indexOf(approval)
    approvals[index] = { ...approval, status: "executed", executedAt: receipt.createdAt, receiptId: receipt.id }
    saveApprovals(slug, approvals)
    appendAudit(slug, { ts: receipt.createdAt, type: "executed", actor: "agent", actionId: id, actionHash: approval.hash, detail: { receiptId: receipt.id, costUsd: receipt.costUsd } })
    console.log(renderReceipt(receipt))
  })

program
  .command("audit <slug>")
  .description("show the append-only audit log and verify its hash chain")
  .action((slug: string) => {
    const log = loadAudit(slug)
    for (const e of log) console.log(`${e.seq}\t${e.ts}\t${e.type}\t${e.actor}\t${e.actionId ?? ""}`)
    const chain = verifyChain(log)
    console.log(chain.ok ? "audit chain OK" : `audit chain BROKEN at seq ${chain.brokenAt}`)
  })

program
  .command("budget <slug>")
  .description("show spend against the organization's ceilings")
  .action((slug: string) => {
    const status = budgetStatus(loadBudget(slug))
    console.log(`today   $${status.dayUsd.toFixed(2)} / $${status.budget.dailyUsd.toFixed(2)}   ${status.dayTokens} / ${status.budget.dailyTokens} tokens`)
    console.log(`month   $${status.monthUsd.toFixed(2)} / $${status.budget.monthlyUsd.toFixed(2)}   ${status.monthTokens} / ${status.budget.monthlyTokens} tokens`)
    if (status.over) console.log(`OVER CEILING: ${status.reasons.join("; ")}`)
  })

registerFounderCommands(program)

program.parseAsync().catch((e: Error) => {
  console.error(e.message)
  process.exit(1)
})
