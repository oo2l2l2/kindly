# Run from an extracted Kindly folder. No administrator rights needed.
$ErrorActionPreference = 'Stop'
$version = '0.1.0'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js 18 or later first.' }
if ([int]((node -p 'process.versions.node').Split('.')[0]) -lt 18) { throw 'Node.js 18 or later is required.' }
$root = if ($env:KINDLY_HOME) { $env:KINDLY_HOME } else { Join-Path $HOME '.kindly' }
$dest = Join-Path $root "versions\$version"
$bin = Join-Path $root 'bin'
$shim = Join-Path $bin 'kindly.cmd'
if (Test-Path $shim) { throw "Keeping the existing $shim. Choose another KINDLY_HOME." }
if (Test-Path $dest) { throw "Keeping the existing $dest. Choose another KINDLY_HOME." }
New-Item -ItemType Directory -Force -Path $bin,$dest | Out-Null
foreach ($item in 'bin','docs','examples','src','tools','studio','tests','package.json','Kindly.html','README.md','install.sh','install.ps1') {
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $dest -Recurse
}
$cli = Join-Path $dest 'bin\kindly.js'
& node $cli test (Join-Path $dest 'examples\functions.kindly')
if ($LASTEXITCODE -ne 0) { throw 'Install check failed.' }
Set-Content -LiteralPath $shim -Value ('@node "%~dp0..\versions\' + $version + '\bin\kindly.js" %*') -Encoding Ascii
Write-Host "Installed Kindly $version. Add $bin to your user Path."
