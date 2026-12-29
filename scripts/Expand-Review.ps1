# Run only from the reviewed commit. The digest comes from the successful CI run.
param(
    [Parameter(Mandatory)][string] $Archive,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string] $ManifestHash
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$review = Join-Path $PSScriptRoot 'review.mjs'
$names = @(node $review list)
if ($LASTEXITCODE -ne 0 -or !$names.Count) { throw 'Cannot determine reviewed files' }
$expected = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach ($name in $names) { [void] $expected.Add($name) }
$zip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Archive).ProviderPath)
try {
    # Check every central directory entry before writing. No paths from the ZIP
    # are used to choose destinations. Only regular files are ever created.
    $total = 0
    foreach ($entry in $zip.Entries) {
        $mode = ($entry.ExternalAttributes -shr 16) -band 0xf000
        $total += $entry.Length
        if (!$expected.Remove($entry.FullName) -or $mode -notin 0,0x8000 -or
            ($entry.ExternalAttributes -band 0x410) -or $total -gt 32MB) {
            throw 'Unexpected, duplicate, linked or oversized ZIP entry'
        }
    }
    if ($expected.Count) { throw 'Missing ZIP entries' }
    $folder = Join-Path ([IO.Path]::GetTempPath()) ('observatory-' + [guid]::NewGuid())
    [void] (New-Item -ItemType Directory -Path $folder)
    foreach ($name in $names) {
        $target = Join-Path $folder $name
        [void] [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
        $entry = $zip.GetEntry($name)
        $stream = $entry.Open()
        try {
            $output = [IO.File]::Open($target, [IO.FileMode]::CreateNew)
            try {
                $buffer = [byte[]]::new(65536)
                while (($n = $stream.Read($buffer, 0, $buffer.Length)) -gt 0) {
                    if ($output.Length + $n -gt $entry.Length) { throw 'Invalid ZIP size' }
                    $output.Write($buffer, 0, $n)
                }
                if ($output.Length -ne $entry.Length) { throw 'Incomplete ZIP entry' }
            } finally { $output.Dispose() }
        } finally { $stream.Dispose() }
    }
} finally { $zip.Dispose() }
node $review verify $folder $ManifestHash | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'Verification failed. Do not use the extracted files.' }
$folder
