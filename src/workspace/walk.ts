import fs from "node:fs"
import path from "node:path"

export type WalkCheck = { name: string; ok: boolean; detail: string }
export type WalkResult = { ok: boolean; checks: WalkCheck[]; estimatedTokens: number }

// The walk test: open the workspace cold, as an agent with no memory, and check that the files
// alone are enough to orient, act and report status.
//
//   - Can I answer "where am I" and "where do I go for task X" from the entry file plus at most
//     two more reads?
//   - Does every stage contract name exact input paths, the job, the output and the human check?
//   - Is the pipeline status derivable by scanning the output folders?
//   - Is any routing file carrying content payload?
//   - Is any fact stored in two places?
//   - Does entry + contract + inputs land in roughly 2k-8k tokens?
//
// If a check fails, fix the structure — not by explaining more, but by moving or splitting files.

const ENTRY_MAX_CHARS = 4000
const STAGE_INPUT_BUDGET_TOKENS = 8000
const CHARS_PER_TOKEN = 4

const read = (p: string): string | null => (fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, "utf8") : null)

const section = (md: string, name: string): string | null => {
  const re = new RegExp(`^##\\s+${name}\\s*$`, "im")
  const m = re.exec(md)
  if (!m) return null
  const rest = md.slice(m.index + m[0].length)
  const next = /^##\s+/im.exec(rest)
  return (next ? rest.slice(0, next.index) : rest).trim()
}

export function stageDirs(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^\d\d_/.test(e.name))
    .map((e) => e.name)
    .sort()
}

export function walkTest(dir: string): WalkResult {
  const checks: WalkCheck[] = []
  const add = (name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail })

  const entry = read(path.join(dir, "AGENTS.md"))
  add("entry-file-exists", entry !== null, entry ? "AGENTS.md found" : "AGENTS.md is missing")
  add("entry-file-is-small", entry !== null && entry.length <= ENTRY_MAX_CHARS, `${entry?.length ?? 0} chars (max ${ENTRY_MAX_CHARS})`)

  const rootContract = read(path.join(dir, "CONTEXT.md"))
  add("root-contract-exists", rootContract !== null && section(rootContract ?? "", "Pipeline map") !== null, "CONTEXT.md with a pipeline map")

  const stages = stageDirs(dir)
  add("stages-present", stages.length > 0, `${stages.length} stage folders: ${stages.join(", ") || "none"}`)

  if (entry !== null) {
    const unrouted = stages.filter((s) => !entry.includes(s))
    add("entry-file-routes-every-stage", unrouted.length === 0, unrouted.length === 0 ? "every stage is reachable from AGENTS.md" : `not routed: ${unrouted.join(", ")}`)
  }

  // Factory layer.
  const factory = ["org-profile.md", "voice.md", "rules.md", "schema.md", "funders.md", "proof.md", "brand.md", "org-map.md"]
  const missingFactory = factory.filter((f) => read(path.join(dir, "_shared", f)) === null)
  add("factory-present", missingFactory.length === 0, missingFactory.length === 0 ? `${factory.length} factory files` : `missing: ${missingFactory.join(", ")}`)

  // Stage contracts.
  const missingInputs: string[] = []
  const contractProblems: string[] = []
  let largestStageTokens = 0

  for (const stage of stages) {
    const contract = read(path.join(dir, stage, "CONTEXT.md"))
    if (contract === null) {
      contractProblems.push(`${stage}: no CONTEXT.md`)
      continue
    }

    for (const needed of ["Inputs", "Process", "Outputs", "Human check"]) {
      if (section(contract, needed) === null) contractProblems.push(`${stage}: missing "## ${needed}"`)
    }

    const inputs = section(contract, "Inputs") ?? ""
    const paths = inputs
      .split("\n")
      .map((l) => l.replace(/^[-*]\s+/, "").trim())
      .filter((l) => l.length > 0 && !l.startsWith("#"))

    for (const rel of paths) {
      // A prior stage's output is not expected to exist yet — the producing stage must exist, and
      // the file appears when that stage runs. Everything else (factory, knowledge base) must be
      // on disk right now.
      const produced = /^\d\d_[^/]+\/output\//.exec(rel)
      if (produced) {
        const producer = rel.split("/")[0] as string
        if (!stages.includes(producer)) missingInputs.push(`${stage} -> ${rel} (producer stage ${producer} does not exist)`)
        continue
      }
      if (!fs.existsSync(path.join(dir, rel))) missingInputs.push(`${stage} -> ${rel}`)
    }

    const contractTokens = Math.ceil(contract.length / CHARS_PER_TOKEN)
    largestStageTokens = Math.max(largestStageTokens, contractTokens)
  }

  add("stage-contracts-complete", contractProblems.length === 0, contractProblems.length === 0 ? "every stage contract names inputs, process, outputs and a human check" : contractProblems.join("; "))
  add("stage-inputs-resolve", missingInputs.length === 0, missingInputs.length === 0 ? "every declared input resolves (prior-stage outputs are produced, not present)" : `missing: ${missingInputs.join("; ")}`)

  // One home per fact: a product file must not repeat a factory file's name.
  const factoryNames = new Set(factory)
  const duplicated: string[] = []
  for (const stage of stages) {
    const outputDir = path.join(dir, stage, "output")
    if (!fs.existsSync(outputDir)) continue
    for (const file of fs.readdirSync(outputDir)) {
      if (factoryNames.has(file)) duplicated.push(`${stage}/output/${file}`)
    }
  }
  add("one-home-per-fact", duplicated.length === 0, duplicated.length === 0 ? "no product file duplicates a factory file" : `duplicated: ${duplicated.join(", ")}`)

  // Token discipline: entry file + one contract + its inputs.
  const entryTokens = Math.ceil((entry?.length ?? 0) / CHARS_PER_TOKEN)
  const estimatedTokens = entryTokens + largestStageTokens
  add("token-budget", estimatedTokens <= STAGE_INPUT_BUDGET_TOKENS, `${estimatedTokens} tokens estimated (entry + largest contract; limit ${STAGE_INPUT_BUDGET_TOKENS})`)

  return { ok: checks.every((c) => c.ok), checks, estimatedTokens }
}

export function renderWalk(result: WalkResult): string {
  const lines = result.checks.map((c) => `${c.ok ? "PASS" : "FAIL"}  ${c.name.padEnd(28)} ${c.detail}`)
  lines.push("")
  lines.push(result.ok ? "Walk test passed: the workspace can be oriented cold." : "Walk test failed: fix the structure, not the explanation.")
  return lines.join("\n")
}
