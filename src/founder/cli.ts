import fs from "node:fs"
import path from "node:path"
import type { Command } from "commander"
import { CLIENTS_DIR } from "../paths.js"
import { actionHash, appendAudit, approvalCard, loadApprovals, proposeAction, saveApprovals } from "../gateway/index.js"
import { campaignPlan, draftBriefs, finalizeDrafts, founderContext, planAction, reviewPackets } from "./intelligence.js"

const validId = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 80 && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s)
function safeDirectory(slug: string, parts: string[]) {
  if (!validId(slug) || parts.some(p => !validId(p) && !["00_establish", "02_grow"].includes(p))) throw new Error("Invalid tenant or run identifier")
  let current = path.resolve(CLIENTS_DIR)
  fs.mkdirSync(current, { recursive: true })
  for (const part of [slug, ...parts]) {
    current = path.join(current, part)
    if (!fs.existsSync(current)) fs.mkdirSync(current)
    const info = fs.lstatSync(current)
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Unsafe workspace directory")
  }
  return current
}
function read(dir: string, name: string): unknown {
  const file = path.join(dir, name)
  const info = fs.lstatSync(file)
  if (!info.isFile() || info.isSymbolicLink() || info.size > 6_000_000) throw new Error("Unsafe or oversized input")
  return JSON.parse(fs.readFileSync(file, "utf8"))
}
function write(dir: string, name: string, data: unknown) {
  const target = path.join(dir, name)
  if (fs.existsSync(target) && fs.lstatSync(target).isSymbolicLink()) throw new Error("Unsafe output")
  const temp = target + "." + cryptoId() + ".tmp"
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + "\n", { flag: "wx", mode: 0o600 })
  fs.renameSync(temp, target)
}
const cryptoId = () => process.pid.toString() + "-" + Date.now().toString()
function dirs(slug: string, run: string) {
  if (!validId(run)) throw new Error("Invalid run")
  return {
    input: safeDirectory(slug, ["workspace", "00_establish", "output", "founder-intelligence", run]),
    output: safeDirectory(slug, ["workspace", "02_grow", "output", "founder-intelligence", run]),
    gateway: safeDirectory(slug, ["gateway"]),
  }
}
function getState(slug: string, run: string) {
  const d = dirs(slug, run)
  const context = founderContext(read(d.input, "intake.json"), slug)
  return { ...d, context, plan: campaignPlan(context, read(d.input, "plan-input.json"), run) }
}
function approved(slug: string, run: string, id: string) {
  const s = getState(slug, run)
  const a = loadApprovals(slug).find(x => x.id === id)
  if (!a) throw new Error("No approval for this tenant")
  return { ...s, briefs: draftBriefs(s.context, s.plan, a) }
}

export function registerFounderCommands(program: Command) {
  const founder = program.command("founder").description("Source-linked founder intake and private campaign review")
  founder.command("prepare <slug> <run>").action((slug: string, run: string) => {
    const d = dirs(slug, run)
    const ctx = founderContext(read(d.input, "intake.json"), slug)
    write(d.input, "context.json", ctx)
    write(d.input, "questions.json", ctx.questions)
    if (!ctx.complete) { console.log("HOLD: intake incomplete. Read questions.json and context.json"); return }
    if (!fs.existsSync(path.join(d.input, "plan-input.json"))) { console.log("Context prepared. Supply plan-input.json for topic approval."); return }
    const plan = campaignPlan(ctx, read(d.input, "plan-input.json"), run)
    write(d.output, "topic-plan.json", plan)
    const action = planAction(ctx, plan)
    const approvals = loadApprovals(slug)
    const prior = approvals.find(a => a.hash === actionHash(action))
    if (prior) { console.log(approvalCard(prior)); console.log("Current status: " + prior.status); return }
    const proposal = proposeAction(action)
    saveApprovals(slug, [...approvals, proposal])
    appendAudit(slug, { ts: proposal.proposedAt, type: "proposed", actor: "agent", actionId: proposal.id, actionHash: proposal.hash, detail: { purpose: "private_founder_drafting", run } })
    console.log(approvalCard(proposal))
  })
  founder.command("briefs <slug> <run> <approvalId>").action((slug: string, run: string, approvalId: string) => {
    const s = approved(slug, run, approvalId)
    for (const b of s.briefs) write(s.output, "brief-" + b.postId + ".json", b)
    console.log("Three separate private drafting briefs. No model call or publication.")
  })
  founder.command("review <slug> <run> <approvalId>").action((slug: string, run: string, approvalId: string) => {
    const s = approved(slug, run, approvalId)
    const packets = reviewPackets(s.briefs, read(s.output, "drafts.json"))
    write(s.output, "cold-review.json", packets.cold)
    write(s.output, "fact-review.json", packets.fact)
    console.log("Two separate review packets prepared. Run in fresh contexts.")
  })
  founder.command("finalize <slug> <run> <approvalId>").action((slug: string, run: string, approvalId: string) => {
    const s = approved(slug, run, approvalId)
    const result = finalizeDrafts(s.briefs, read(s.output, "drafts.json"), read(s.output, "reviews.json"))
    write(s.output, "delivery.json", result)
    console.log(result.status + " (not approved for publication)")
  })
}
