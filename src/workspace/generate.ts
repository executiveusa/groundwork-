import fs from "node:fs"
import path from "node:path"

import { KB_DIR, ROOT, clientDir } from "../paths.js"
import { type OrgInput, workspaceFiles } from "./template.js"

// Instantiate a workspace for one organization.
//
// Method: instantiate by copying. A new unit of work is a copy of a template folder, never a
// blank page. The instance lives beside the client data it holds (clients/<slug>/workspace/), and
// clients/ is git-ignored, so nothing here is ever committed.
//
// The knowledge base is copied into the workspace's factory layer so the workspace is
// self-contained: every path a stage reads resolves inside the workspace, and a stage never has
// to reach outside it for context.

export const workspaceDir = (slug: string) => path.join(clientDir(slug), "workspace")

const KB_COPIES: [string, string][] = [
  [path.join(KB_DIR, "checklist.yaml"), "kb/checklist.yaml"],
  [path.join(KB_DIR, "presence-directory.yaml"), "kb/presence-directory.yaml"],
  [path.join(KB_DIR, "legal-basics.yaml"), "kb/legal-basics.yaml"],
  [path.join(KB_DIR, "nwk-lessons.md"), "kb/nwk-lessons.md"],
  [path.join(ROOT, "research", "collins-design-rules.md"), "kb/collins-design-rules.md"],
]

export function createWorkspace(org: OrgInput, opts: { dir?: string; force?: boolean } = {}): { dir: string; files: string[] } {
  const dir = opts.dir ?? workspaceDir(org.slug)
  if (fs.existsSync(dir) && !opts.force) {
    throw new Error(`Workspace already exists at ${dir}. Pass force to overwrite it.`)
  }

  const files = workspaceFiles(org)
  const written: string[] = []

  for (const f of files) {
    const target = path.join(dir, f.path)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, f.content)
    written.push(f.path)
  }

  for (const [from, rel] of KB_COPIES) {
    if (!fs.existsSync(from)) continue
    const target = path.join(dir, "_shared", rel)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(from, target)
    written.push(path.join("_shared", rel))
  }

  return { dir, files: written }
}

export function workspaceExists(slug: string): boolean {
  return fs.existsSync(path.join(workspaceDir(slug), "AGENTS.md"))
}
