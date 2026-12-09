<#
.SYNOPSIS
  Builds the Microsoft Store MSIX package (x64) from the already built cozy-lights.exe (spec 008, design §6).
.DESCRIPTION
  Needs a Windows host with the Windows SDK (makeappx.exe; signtool.exe for test packages).
  With packaging/store-identity.local.json (or -IdentityFile) the package carries the Partner Center
  identity and is left UNSIGNED: the Store signs it on submission. Without it, a TEST package is built
  and signed with a local self-signed certificate; it can be sideloaded but NOT submitted to the Store.
.EXAMPLE
  npm run tauri -- build --no-bundle
  pwsh -File packaging\build-msix.ps1
#>
param(
    [string]$Exe = (Join-Path $PSScriptRoot '..\src-tauri\target\release\cozy-lights.exe'),
    [string]$IdentityFile = (Join-Path $PSScriptRoot 'store-identity.local.json'),
    [string]$OutDir = (Join-Path $PSScriptRoot '..\artifacts')
)
$ErrorActionPreference = 'Stop'

$root = Resolve-Path (Join-Path $PSScriptRoot '..')

function Find-SdkTool([string]$name) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'
    $found = Get-ChildItem $kits -Recurse -Filter $name -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match '\\x64\\' } | Sort-Object FullName -Descending | Select-Object -First 1
    if (-not $found) { throw "$name not found. Install the Windows SDK (https://developer.microsoft.com/windows/downloads/windows-sdk/)." }
    return $found.FullName
}

if (-not (Test-Path $Exe)) { throw "$Exe not found. Build it first: npm run tauri -- build --no-bundle" }
$makeappx = Find-SdkTool 'makeappx.exe'

# Version: X.Y.Z from tauri.conf.json -> X.Y.Z.0 (the Store reserves the fourth part, R1.2).
$version = (Get-Content (Join-Path $root 'src-tauri\tauri.conf.json') -Raw | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Unexpected version '$version' in tauri.conf.json: expected X.Y.Z." }
$msixVersion = "$version.0"

# Identity: Partner Center values, or a test identity (R1.3, R1.4).
$isTest = -not (Test-Path $IdentityFile)
if ($isTest) {
    $identity = [pscustomobject]@{ identityName = 'CozyLights.Test'; publisher = 'CN=CozyLightsTest'; publisherDisplayName = 'Cozy Lights (test)' }
    Write-Warning 'No store identity file found: building a TEST package. It cannot be submitted to the Store.'
} else {
    $identity = Get-Content $IdentityFile -Raw | ConvertFrom-Json
    foreach ($key in 'identityName', 'publisher', 'publisherDisplayName') {
        if (-not $identity.$key -or $identity.$key -match '^<|=<') { throw "$IdentityFile has no real value for '$key'." }
    }
}

New-Item -ItemType Directory $OutDir -Force | Out-Null
$stage = Join-Path $OutDir 'stage-msix'
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory $stage | Out-Null

# The same executable as the portable build (R4.4) + logos + manifest.
Copy-Item $Exe (Join-Path $stage 'cozy-lights.exe')
Copy-Item (Join-Path $PSScriptRoot 'msix\Assets') (Join-Path $stage 'Assets') -Recurse

$manifest = Get-Content (Join-Path $PSScriptRoot 'msix\AppxManifest.template.xml') -Raw
$manifest = $manifest.Replace('@IDENTITY_NAME@', [Security.SecurityElement]::Escape($identity.identityName))
$manifest = $manifest.Replace('@PUBLISHER@', [Security.SecurityElement]::Escape($identity.publisher))
$manifest = $manifest.Replace('@PUBLISHER_DISPLAY_NAME@', [Security.SecurityElement]::Escape($identity.publisherDisplayName))
$manifest = $manifest.Replace('@VERSION@', $msixVersion)
Set-Content (Join-Path $stage 'AppxManifest.xml') $manifest -Encoding UTF8

$package = Join-Path $OutDir ("CozyLights-$version-windows-x64" + $(if ($isTest) { '-test' } else { '' }) + '.msix')
Remove-Item $package -ErrorAction SilentlyContinue
& $makeappx pack /d $stage /p $package /o | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'makeappx failed.' }
Remove-Item $stage -Recurse -Force

if ($isTest) {
    $signtool = Find-SdkTool 'signtool.exe'
    $cert = New-SelfSignedCertificate -Type Custom -Subject $identity.publisher -KeyUsage DigitalSignature `
        -FriendlyName 'Cozy Lights test' -CertStoreLocation 'Cert:\CurrentUser\My' `
        -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
    $cer = Join-Path $OutDir 'CozyLights-test.cer'
    Export-Certificate -Cert $cert -FilePath $cer | Out-Null
    & $signtool sign /fd SHA256 /sha1 $cert.Thumbprint $package | Out-Host
    if ($LASTEXITCODE -ne 0) { throw 'signtool failed.' }
    Write-Host "TEST package (not submittable): $package"
    Write-Host "To sideload: as administrator, import $cer into Local Machine > Trusted People, then open the .msix."
} else {
    Write-Host "Store package (unsigned; the Store signs it): $package"
}
