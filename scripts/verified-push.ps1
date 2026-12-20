$ErrorActionPreference = "Stop"

function Stop-Workflow {
    param([string]$Message)
    Write-Host "`nSTOPPED: $Message" -ForegroundColor Red
    exit 1
}

function Invoke-Check {
    param(
        [string]$Name,
        [string]$Executable,
        [string[]]$Arguments
    )

    Write-Host "`n========== $Name ==========" -ForegroundColor Cyan

    & $Executable @Arguments

    if ($LASTEXITCODE -ne 0) {
        Stop-Workflow "$Name failed with exit code $LASTEXITCODE. No commit or push."
    }

    Write-Host "$Name PASSED" -ForegroundColor Green
}

Set-Location (Split-Path -Parent $PSScriptRoot)

# 1. Verify repository and branch
if (-not (Test-Path ".git")) {
    Stop-Workflow "Git repository not found."
}

$branch = git branch --show-current
if ($LASTEXITCODE -ne 0 -or $branch -ne "master") {
    Stop-Workflow "Expected branch master. Current branch: $branch"
}

$remote = git remote get-url origin
if ($LASTEXITCODE -ne 0 -or $remote -ne "https://github.com/Rdev-exe/Expanse-Tracker.git") {
    Stop-Workflow "Unexpected or missing origin remote."
}

# 2. Do not disturb an existing staging area
$staged = git diff --cached --name-only
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "Could not inspect staged changes."
}
if ($staged) {
    Stop-Workflow "Already-staged changes detected. Review and commit them separately first."
}

# 3. Quality checks
Invoke-Check "TypeScript" "npx" @("tsc", "--noEmit")
Invoke-Check "ESLint" "npm" @("run", "lint")
Invoke-Check "Vitest" "npm" @("run", "test")
Invoke-Check "Production Build" "npm" @("run", "build")
Invoke-Check "Playwright E2E" "npx" @("playwright", "test", "--config=playwright.local.config.ts")

# 4. Ensure sensitive environment files are not tracked
$forbiddenPaths = @(
    ".env",
    "env",
    ".env.local",
    ".env.production",
    "supabase/.env"
)

foreach ($path in $forbiddenPaths) {
    $trackedFiles = @(git ls-files -- "$path")

    if ($LASTEXITCODE -ne 0) {
        Stop-Workflow "Could not inspect tracked environment files."
    }

    if ($trackedFiles -contains $path) {
        Stop-Workflow "Sensitive environment file is tracked: $path"
    }
}
# 5. Check GitHub synchronization BEFORE staging or committing
Write-Host "`n========== GITHUB PREFLIGHT ==========" -ForegroundColor Cyan

git fetch origin
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "GitHub fetch failed. No commit or push."
}

git merge-base --is-ancestor origin/master master
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "Local master does not contain origin/master. Resolve history safely first."
}

Write-Host "GitHub history check passed." -ForegroundColor Green
# 6. Stage changes
git add -A
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "Git staging failed."
}

# 7. Check staged paths for sensitive files
$stagedPaths = @(git diff --cached --name-only)
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "Could not inspect staged paths."
}

$blockedPathPattern = '(^|/)(\.env($|\.)|env$|.*\.(pem|key|p12|pfx)$|id_rsa$|credentials(\.|$)|secrets?(\.|$))'

foreach ($path in $stagedPaths) {
    if ($path -match $blockedPathPattern) {
        Stop-Workflow "Potentially sensitive file staged: $path. Review manually."
    }
}

# 8. Scan staged additions and modifications for common secrets
$stagedDiff = git diff --cached --no-ext-diff --unified=0
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "Could not inspect staged content."
}

$secretPatterns = @(
    'sb_secret_[A-Za-z0-9_-]{10,}',
    ('service' + '_role'),
    '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
    'AKIA[0-9A-Z]{16}',
    'gh[pousr]_[A-Za-z0-9]{20,}',
    'github_pat_[A-Za-z0-9_]{20,}',
    'sk-[A-Za-z0-9_-]{20,}',
    '(?i)(password|secret|access_token|refresh_token)\s*[:=]\s*["''][^"'']{8,}["'']'
)

foreach ($pattern in $secretPatterns) {
    if ($stagedDiff -match $pattern) {
        Stop-Workflow "Potential secret detected in staged changes. Inspect before proceeding."
    }
}


# 9. Ensure there is something to commit
git diff --cached --quiet
$diffExitCode = $LASTEXITCODE

if ($diffExitCode -eq 1) {
    $commitMessage = "chore: verified project update"
    git commit -m $commitMessage

    if ($LASTEXITCODE -ne 0) {
        Stop-Workflow "Commit failed. No push attempted."
    }

    Write-Host "Commit created successfully." -ForegroundColor Green
}
elseif ($diffExitCode -eq 0) {
    Write-Host "`nNo changes to commit." -ForegroundColor Yellow
}
else {
    Stop-Workflow "Could not determine whether staged changes exist."
}


# 10. Normal, non-force push
git push origin master
if ($LASTEXITCODE -ne 0) {
    Stop-Workflow "Push failed or was rejected. No force push will be attempted."
}

Write-Host "`nVERIFIED PUSH COMPLETED SUCCESSFULLY." -ForegroundColor Green
git --no-pager log -1 --oneline
git status --short
