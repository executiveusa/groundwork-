import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"

import { createWorkspace } from "../src/workspace/generate.js"
import { renderWalk, walkTest } from "../src/workspace/walk.js"

const temp = (): string => fs.mkdtempSync(path.join(os.tmpdir(), "groundwork-ws-"))

const dirs: string[] = []
afterEach(() => {
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true })
  dirs.length = 0
})

const make = () => {
  const dir = path.join(temp(), "workspace")
  dirs.push(dir)
  createWorkspace({ slug: "demo", name: "Demo Youth Works", url: "https://demo.example", orgType: "nonprofit", stage: "early", state: "WA" }, { dir })
  return dir
}

describe("workspace generation", () => {
  it("creates the ICM structure", () => {
    const dir = make()
    for (const p of ["AGENTS.md", "CONTEXT.md", "_shared/org-profile.md", "_shared/rules.md", "_shared/voice.md", "_ledger/corrections.md"]) {
      expect(fs.existsSync(path.join(dir, p))).toBe(true)
    }
    expect(fs.existsSync(path.join(dir, "00_establish/CONTEXT.md"))).toBe(true)
    expect(fs.existsSync(path.join(dir, "03_operate/output"))).toBe(true)
  })

  it("copies the knowledge base into the factory layer", () => {
    const dir = make()
    expect(fs.existsSync(path.join(dir, "_shared/kb/checklist.yaml"))).toBe(true)
    expect(fs.existsSync(path.join(dir, "_shared/kb/legal-basics.yaml"))).toBe(true)
  })

  it("refuses to overwrite without force", () => {
    const dir = make()
    expect(() => createWorkspace({ slug: "demo", name: "D", url: "https://d.example" }, { dir })).toThrow(/already exists/)
  })
})

describe("walk test", () => {
  it("passes on a freshly generated workspace", () => {
    const result = walkTest(make())
    expect(result.checks.filter((c) => !c.ok)).toEqual([])
    expect(result.ok).toBe(true)
    expect(result.estimatedTokens).toBeLessThan(8000)
  })

  it("fails when a stage contract loses its human check", () => {
    const dir = make()
    const contract = path.join(dir, "01_prove/CONTEXT.md")
    fs.writeFileSync(contract, fs.readFileSync(contract, "utf8").replace("## Human check", "## Notes"))
    const result = walkTest(dir)
    expect(result.ok).toBe(false)
    expect(result.checks.find((c) => c.name === "stage-contracts-complete")?.ok).toBe(false)
  })

  it("fails when a declared input does not exist", () => {
    const dir = make()
    fs.rmSync(path.join(dir, "_shared/proof.md"))
    const result = walkTest(dir)
    expect(result.ok).toBe(false)
    expect(result.checks.find((c) => c.name === "stage-inputs-resolve")?.ok).toBe(false)
  })

  it("fails when a routing file grows into a content dump", () => {
    const dir = make()
    fs.writeFileSync(path.join(dir, "AGENTS.md"), "# x\n\n" + "word ".repeat(2000))
    const result = walkTest(dir)
    expect(result.checks.find((c) => c.name === "entry-file-is-small")?.ok).toBe(false)
  })

  it("fails when a stage is not reachable from the entry file", () => {
    const dir = make()
    fs.writeFileSync(path.join(dir, "AGENTS.md"), "# demo\n\nNothing routed here.")
    const result = walkTest(dir)
    expect(result.checks.find((c) => c.name === "entry-file-routes-every-stage")?.ok).toBe(false)
  })

  it("fails when a product file duplicates a factory file", () => {
    const dir = make()
    fs.writeFileSync(path.join(dir, "02_grow/output/rules.md"), "copy")
    const result = walkTest(dir)
    expect(result.checks.find((c) => c.name === "one-home-per-fact")?.ok).toBe(false)
  })

  it("renders a readable report", () => {
    const text = renderWalk(walkTest(make()))
    expect(text).toContain("Walk test passed")
  })
})
