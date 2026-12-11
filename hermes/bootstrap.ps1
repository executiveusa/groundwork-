<#
.SYNOPSIS
    Installs a dedicated Hermes agent for the Groundwork repository.

.DESCRIPTION
    Creates an isolated Hermes home, installs the Hermes runtime into it,
    clones this repository as the agent's working checkout, and seeds the
    agent's config.yaml, SOUL.md and .env from the templates in this folder.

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
Step "Seeding the agent home"
Copy-Item -LiteralPath (Join-Path $here "config.yaml") -Destination (Join-Path $HermesHome "config.yaml") -Force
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

# 5. Verify --------------------------------------------------------------------
$bin = Join-Path $HermesHome "bin"
if (Test-Path $bin) {
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    if ($userPath -notlike "*$bin*") {
        [Environment]::SetEnvironmentVariable("Path", "$bin;$userPath", "User")
        Ok "added $bin to your user PATH (new shells pick it up)"
    }
}

Write-Host ""
Write-Host "Groundwork Hermes agent ready." -ForegroundColor Green
Write-Host "  home:     $HermesHome"
Write-Host "  checkout: $workspace"
Write-Host "  next:     hermes-groundwork doctor"
Write-Host "            hermes-groundwork chat"
