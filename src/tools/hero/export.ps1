param([string] $Client = 'D:\project\T8game_client')
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$work = Join-Path $root '.work\hero'
$out = Join-Path $root 'hero\right'
New-Item -ItemType Directory -Path $work, $out -Force | Out-Null
$actor = Join-Path $Client 'Assets\ActorModel\Player\p_001_chushi_nan\p_001_chushi_nan'
dotnet build "$PSScriptRoot\Cast.csproj" --artifacts-path "$work" -c Release "-p:Client=$Client" -p:NuGetAudit=false
if ($LASTEXITCODE) { throw 'Failed to compile the Spine rasterizer' }
dotnet "$work\bin\Cast\release\Cast.dll" $actor $out
if ($LASTEXITCODE) { throw 'Failed to render the cast animation' }
foreach ($extension in '.atlas.txt', '.png', '.skel.bytes') {
    Copy-Item -LiteralPath ($actor + $extension) -Destination (Join-Path $root 'hero\spine')
}
