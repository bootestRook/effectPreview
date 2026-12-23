param(
    [string] $Client = 'D:\project\T8game_client',
    [switch] $Right,
    [ValidateSet('idle1','skill1','skill1.3','skill2.2')]
    [string[]] $Render = @('skill1.3')
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$work = Join-Path $root '.work\hero'
$out = Join-Path $root 'hero'
if ($Right) { $out = Join-Path $out 'right' }
New-Item -ItemType Directory -Path $work, $out -Force | Out-Null
$actor = Join-Path $Client 'Assets\ActorModel\Player\p_001_chushi_nan\p_001_chushi_nan'
dotnet build "$PSScriptRoot\Cast.csproj" --artifacts-path "$work" -c Release "-p:Client=$Client" -p:NuGetAudit=false
if ($LASTEXITCODE) { throw 'Failed to compile the Spine rasterizer' }
if ($Right) {
    dotnet "$work\bin\Cast\release\Cast.dll" $actor $out --right
} else {
    dotnet "$work\bin\Cast\release\Cast.dll" $actor $out @Render
}
if ($LASTEXITCODE) { throw 'Failed to render the cast animation' }
