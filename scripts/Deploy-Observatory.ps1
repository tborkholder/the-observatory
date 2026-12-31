#requires -Version 7.4
[CmdletBinding(PositionalBinding=$false)]
param(
    [ValidateSet('Plan','Verify','Rehearse')][string] $Mode = 'Plan',
    [Parameter(Mandatory)][string] $Record,
    [Parameter(Mandatory)][string] $Archive,
    [Parameter(Mandatory)][string] $CandidateCheckout,
    [switch] $Offline
)
$ErrorActionPreference = 'Stop'
$entry = Join-Path $PSScriptRoot 'operator.mjs'
$network = if ($Offline) { 'offline' } else { 'github' }
& node $entry $Mode.ToLowerInvariant() $Record $Archive $CandidateCheckout $network
if ($LASTEXITCODE -ne 0) { throw "Observatory $Mode failed (exit $LASTEXITCODE). Stop and review evidence." }
