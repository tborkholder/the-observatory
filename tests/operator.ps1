#requires -Version 7.4
# Run as a separate pwsh process, from a clean tooling checkout. Synthetic inputs only.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$entry = Join-Path $root 'scripts/Deploy-Observatory.ps1'
$base = [IO.Directory]::CreateTempSubdirectory('Observatory tests! ').FullName
$env:TEMP = $env:TMP = $env:TMPDIR = $base
$checkout = Join-Path $base 'candidate checkout!'
$archive = Join-Path $base 'test package!.zip'
$record = Join-Path $base 'test record!.json'
$env:GITHUB_ACTIONS = 'false'
$env:GITHUB_RUN_ID = '101'
$env:REVIEW_PR = ''
$PSNativeCommandUseErrorActionPreference = $true
git clone --quiet --no-local --no-checkout $root $checkout
git -C $checkout checkout --quiet --detach HEAD
$commit = git -C $checkout rev-parse HEAD
node (Join-Path $checkout 'scripts/build.mjs')
$summary = node (Join-Path $checkout 'scripts/review.mjs') pack
$folder = ($summary | Where-Object { $_.StartsWith('Review folder: ') }).Substring(15)
[IO.Compression.ZipFile]::CreateFromDirectory($folder, $archive)
$data = Get-Content -LiteralPath (Join-Path $root 'docs/operations/example-main.json') -Raw | ConvertFrom-Json
$data.commit = $commit
$data.name = "observatory-$commit"
$data.manifestSha256 = (Get-FileHash -LiteralPath (Join-Path $folder 'manifest.json')).Hash.ToLowerInvariant()
function Save-Record {
    $data.archiveSha256 = (Get-FileHash -LiteralPath $archive).Hash.ToLowerInvariant()
    $data | ConvertTo-Json | Set-Content -LiteralPath $record
}
Save-Record
$PSNativeCommandUseErrorActionPreference = $false
function Test-Invocation([string] $Name, [bool] $Pass, [string[]] $Options, [string] $FailedStep) {
    $output = & pwsh -NoProfile -NonInteractive -File $entry -Record $record -Archive $archive -CandidateCheckout $checkout @Options 2>&1
    if (($LASTEXITCODE -eq 0) -ne $Pass) { throw "Unexpected exit for $Name" }
    if ($FailedStep) {
        $line = $output | Where-Object { "$_".StartsWith('Private evidence: ') }
        $result = Get-Content -LiteralPath $line.Substring(18) -Raw | ConvertFrom-Json
        if ($result.actions.$FailedStep -ne 'failed' -or $result.actions.lab -ne 'not run') { throw "Wrong failure for $Name" }
    }
    Write-Output "Passed $Name"
}
function Get-Inventory {
    (Get-ChildItem -LiteralPath $base -Recurse -Force | ForEach-Object {
        if ($_.PSIsContainer) { $_.FullName }
        else { "$($_.FullName) $($_.LastWriteTimeUtc.Ticks) $((Get-FileHash -LiteralPath $_.FullName).Hash)" }
    }) -join "`n"
}
$before = Get-Inventory
Test-Invocation 'default plan' $true @()
if ((Get-Inventory) -cne $before) { throw 'Plan changed scratch or candidate' }
Test-Invocation 'live mode refused' $false @('-Mode','Apply')
Test-Invocation 'host refused' $false @('-Host','example.invalid')
Test-Invocation 'destination refused' $false @('-Root',$base)
$verify = @('-Mode','Verify','-Offline')
Test-Invocation 'spaces and exclamation marks' $true $verify
Test-Invocation 'repeat' $true $verify
$data.commit = 'f' * 40
$data.name = 'observatory-' + $data.commit
Save-Record
Test-Invocation 'wrong clean checkout' $false $verify 'checkout'
$data.commit = $commit
$data.name = "observatory-$commit"
Save-Record
$originalArchive = $archive
$archive = Join-Path $base 'unsafe.zip'
Copy-Item -LiteralPath $originalArchive -Destination $archive
$zip = [IO.Compression.ZipFile]::Open($archive, 'Update')
try { [void] $zip.CreateEntry('../escape') } finally { $zip.Dispose() }
Save-Record
Test-Invocation 'ZIP traversal' $false $verify 'extraction'
$archive = $originalArchive
$data.run = '104'
$data.evidence = $data.evidence.Replace('/101/', '/104/')
Save-Record
Test-Invocation 'different run' $false $verify 'manifestAndBytes'
$data.run = '101'
$data.evidence = $data.evidence.Replace('/104/', '/101/')
$hash = $data.manifestSha256
$data.manifestSha256 = '0' * 64
Save-Record
Test-Invocation 'manifest child failure' $false $verify 'extraction'
$data.manifestSha256 = $hash
Save-Record
$zip = [IO.Compression.ZipFile]::Open($archive, 'Update')
try { [void] $zip.CreateEntry('dist/index.html') } finally { $zip.Dispose() }
Test-Invocation 'wrong archive' $false $verify 'archive'
Save-Record
Test-Invocation 'duplicate ZIP child failure' $false $verify 'extraction'
Set-Content -LiteralPath (Join-Path $checkout 'unexpected.txt') -Value 'dirty'
Test-Invocation 'dirty checkout' $false $verify 'checkout'
Write-Output 'Discard the disposable test directory after inspection.'
