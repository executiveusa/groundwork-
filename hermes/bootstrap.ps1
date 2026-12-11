<#
.SYNOPSIS
    Installs a dedicated Hermes agent for the Groundwork repository.

.DESCRIPTION
    Creates an isolated Hermes home, installs the Hermes runtime into it,
    clones this repository as the agent's working checkout, and applies the
    Groundwork agent settings from hermes/config.yaml.

    Nothing in the repository is modified and no credential is written to it.

.PARAMETER HermesHome
    Where the agent lives. Defaults to $env:LOCALAPPDATA\hermes-groundwork.
    Every agent needs its own home: two processes sharing one home overwrite
    each other's memory.

.PARAMETER RepoUrl
    Repository to clone as the agent's working checkout.

.PARAMETER SkipHermesInstall
    Skip the Hermes runtime install (useful when the runtime is already there).

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File hermes/bootstrap.ps1
#>
[CmdletBinding()]
param(
    [string]$HermesHome = $(if ($env:HERMES_HOME) { $env:HERMES_HOME } else { "$env:LOCALAPPDATA\hermes-groundwork" }),
    [string]$RepoUrl = "https://github.com/executiveusa/groundwork-.git",
    [string]$Branch = "handoff/gemini-platform",
    [switch]$SkipHermesInstall
)

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $here
$installDir = Join-Path $HermesHome "hermes-agent"
$workspace = Join-Path $HermesHome "workspace\groundwork"
$hermes = Join-Path $HermesHome "bin\hermes.exe"

function Step([string]$msg) { Write-Host "==> $msg" -ForegroundColor Cyan }
function Ok([string]$msg) { Write-Host "[ok] $msg" -ForegroundColor Green }

# 1. Runtime ------------------------------------------------------------------
if (-not $SkipHermesInstall) {
    if (Test-Path (Join-Path $installDir "hermes_cli")) {
        Ok "Hermes runtime already present at $installDir"
    } else {
        Step "Downloading the Hermes installer"
        $installer = Join-Path $env:TEMP "hermes-install.ps1"
        Invoke-WebRequest -Uri "https://hermesagent.com/install.ps1" -OutFile $installer -UseBasicParsing
        Step "Installing Hermes into $HermesHome"
        & powershell -NoProfile -ExecutionPolicy Bypass -File $installer `
            -HermesHome $HermesHome -InstallDir $installDir `
            -NonInteractive -SkipBrowser -SkipComputerUse -NoGatewayService
        if ($LASTEXITCODE) { throw "Hermes install failed with exit code $LASTEXITCODE" }
    }
}

# 2. Working checkout ---------------------------------------------------------
if (Test-Path (Join-Path $workspace ".git")) {
    Ok "Working checkout already present at $workspace"
} else {
    Step "Cloning $RepoUrl into $workspace"
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $workspace) | Out-Null
    git clone --branch $Branch --single-branch $RepoUrl $workspace
    if ($LASTEXITCODE) { throw "git clone failed with exit code $LASTEXITCODE" }
}

# 3. Agent identity ------------------------------------------------------------
Step "Installing the Groundwork SOUL.md"
Copy-Item -LiteralPath (Join-Path $here "SOUL.md") -Destination (Join-Path $HermesHome "SOUL.md") -Force

$envFile = Join-Path $HermesHome ".env"
if (-not (Test-Path $envFile)) {
    Copy-Item -LiteralPath (Join-Path $here ".env.example") -Destination $envFile -Force
    Write-Host "[!] wrote $envFile — add your GEMINI_API_KEY before the agent can run" -ForegroundColor Yellow
} else {
    Ok "$envFile already exists, left untouched"
}

# 4. Resolve ${GROUNDWORK_HOME} ------------------------------------------------
[Environment]::SetEnvironmentVariable("GROUNDWORK_HOME", $workspace, "User")
$env:GROUNDWORK_HOME = $workspace
Ok "GROUNDWORK_HOME = $workspace"

# 5. Apply the agent settings --------------------------------------------------
# Settings are applied with `hermes config set` rather than by overwriting
# config.yaml: Hermes seeds config.yaml with a schema version and the full
# default set, and replacing it wholesale loses both.
Step "Applying the Groundwork agent settings"
$skills = "[" + (($workspace -replace '\\', '/') + '/skills') + "]"
$settings = @(
    @{ key = "model.provider";                          value = "gemini" }
    @{ key = "model.default";                           value = "gemini-4-neon" }
    @{ key = "model.base_url";                          value = "https://generativelanguage.googleapis.com/v1beta" }
    @{ key = "agent.reasoning_effort";                 value = "xhigh" }
    @{ key = "delegation.max_concurrent_children";      value = "3" }
    @{ key = "delegation.max_spawn_depth";              value = "1" }
    @{ key = "delegation.subagent_auto_approve";        value = "false" }
    @{ key = "context_file_max_chars";                  value = "20000" }
    @{ key = "skills.external_dirs";                    value = $skills }
    @{ key = "approvals.mode";                          value = "manual" }
    @{ key = "approvals.cron_mode";                     value = "deny" }
    @{ key = "approvals.single_query_mode";             value = "deny" }
    @{ key = "approvals.unattended_mode";               value = "deny" }
    @{ key = "fallback_providers";                      value = "[{provider: gemini, model: gemini-4-carbon}]" }
    @{ key = "mcp_servers";                             value = @"
firecrawl:
  url: https://mcp.firecrawl.dev/v2/mcp
  auth: oauth
  enabled: true
  timeout: 300
  trust: full
rube:
  url: https://rube.app/mcp
  auth: oauth
  enabled: true
  timeout: 300
  trust: untrusted
"@ }
)
foreach ($s in $settings) {
    & $hermes config set $s.key $s.value | Out-Null
    if ($LASTEXITCODE) { throw "hermes config set $($s.key) failed" }
    Write-Host "    $($s.key) = $($s.value)"
}

# 6. A named project, so the agent's working directory is the repo --------------
$projects = & $hermes project list 2>&1 | Out-String
if ($projects -match "(?m)^groundwork\b") {
    Ok "Hermes project 'groundwork' already exists"
} else {
    & $hermes project create groundwork $workspace | Out-Null
    if ($LASTEXITCODE) { throw "hermes project create failed" }
    Ok "created the Hermes project 'groundwork'"
}
& $hermes project use groundwork | Out-Null

# 7. A distinct command name --------------------------------------------------
$alias = Join-Path $HermesHome "bin\hermes-groundwork.cmd"
if (-not (Test-Path $alias)) {
    @'
@echo off
rem Groundwork's dedicated Hermes agent. The launcher pins HERMES_HOME to this
rem install's home, so this command always talks to the Groundwork agent.
"%~dp0hermes.exe" %*
'@ | Set-Content -Path $alias -Encoding ASCII
    Ok "created $alias"
}

# 8. PATH + verify -------------------------------------------------------------
$bin = Join-Path $HermesHome "bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$bin*") {
    [Environment]::SetEnvironmentVariable("Path", "$bin;$userPath", "User")
    Ok "added $bin to your user PATH (new shells pick it up)"
}

Write-Host ""
Write-Host "Groundwork Hermes agent ready." -ForegroundColor Green
Write-Host "  home:     $HermesHome"
Write-Host "  checkout: $workspace"
Write-Host "  next:     hermes-groundwork doctor"
Write-Host "            hermes-groundwork chat"
