# Run from the project root after building the five portal variants.
param([string]$Directory = ('build/submissions-' + (Get-Date -Format 'yyyyMMdd-HHmmss')))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$targets = 'portal','poki','crazygames','crazygames-full','gamepix'
node scripts/verify-builds.mjs @targets
if ($LASTEXITCODE -ne 0) { throw 'Asset verification failed' }
$out = New-Item -ItemType Directory -Path $Directory
foreach ($target in $targets) {
  $root = (Resolve-Path -LiteralPath "build/$target").Path
  $archive = Join-Path $out.FullName "timberpeak-$target.zip"
  $hashes = @{}
  $zip = [IO.Compression.ZipFile]::Open($archive, 'Create')
  try {
    $notice = (Resolve-Path -LiteralPath 'public/game-notices.txt').Path
    $hashes['game-notices.txt'] = (Get-FileHash -LiteralPath $notice -Algorithm SHA256).Hash
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$notice,'game-notices.txt')
    foreach ($file in Get-ChildItem -LiteralPath $root -Recurse -File) {
      $name = $file.FullName.Substring($root.Length + 1).Replace('\','/')
      if ($name -cnotmatch '^(index\.html|assets/[^/]+\.(js|css))$') { throw "Unexpected portal file $name" }
      $hashes[$name] = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$name)
    }
  } finally { $zip.Dispose() }
  $check = [IO.Compression.ZipFile]::OpenRead($archive)
  try {
    if (!$check.GetEntry('index.html') -or $check.Entries.Count -ne $hashes.Count) { throw "Bad archive $archive" }
    foreach ($entry in $check.Entries) {
      $stream = $entry.Open()
      try {
        $hash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
        if ($hashes[$entry.FullName] -ne $hash) { throw "Bad entry $($entry.FullName)" }
        $hashes.Remove($entry.FullName)
      } finally { $stream.Dispose() }
    }
    if ($hashes.Count) { throw "Incomplete archive $archive" }
  } finally { $check.Dispose() }
  Write-Output "Verified $archive"
}
