#!/usr/bin/env node
// Thin launcher so `./bin/audit.mjs <command>` works without a build step.
//
// It runs the CLI through tsx's ESM loader with the current node binary rather than spawning the
// package-manager shim: that keeps argument quoting intact on Windows (where .CMD shims mangle
// arguments that contain spaces) and works the same way on macOS and Linux.
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const cli = path.join(root, "src", "cli.ts")

if (!fs.existsSync(path.join(root, "node_modules", "tsx"))) {
  console.error('tsx not found. Run "pnpm install --ignore-workspace" first.')
  process.exit(1)
}

const result = spawnSync(process.execPath, ["--import", "tsx/esm", cli, ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: root,
})
if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
process.exit(result.status ?? 1)
