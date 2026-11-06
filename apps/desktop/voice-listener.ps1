$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$recognizerInfo = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() |
    Where-Object { $_.Culture.Name -eq 'en-US' } |
    Select-Object -First 1
if (-not $recognizerInfo) { throw 'The Windows English (United States) speech recognizer is not installed.' }

$recognizer = [System.Speech.Recognition.SpeechRecognitionEngine]::new($recognizerInfo)
$recognizer.SetInputToDefaultAudioDevice()
$recognizer.InitialSilenceTimeout = [TimeSpan]::FromSeconds(8)
$recognizer.BabbleTimeout = [TimeSpan]::FromSeconds(3)
$synthesizer = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$synthesizer.Volume = 85
$synthesizer.Rate = 0

$wakeBuilder = [System.Speech.Recognition.GrammarBuilder]::new()
$wakeBuilder.Culture = [Globalization.CultureInfo]::GetCultureInfo('en-US')
$wakeChoices = [System.Speech.Recognition.Choices]::new()
$wakeChoices.Add([string[]]@('hey assistant', 'hey nova'))
$wakeBuilder.Append($wakeChoices)
$wakeGrammar = [System.Speech.Recognition.Grammar]::new($wakeBuilder)
$dictationGrammar = [System.Speech.Recognition.DictationGrammar]::new()

function Write-JsonLine {
    param([object]$Value)
    [Console]::Out.WriteLine(($Value | ConvertTo-Json -Compress -Depth 8))
    [Console]::Out.Flush()
}

function Write-DocxFile {
    param([string]$Path, [string]$Text)
    $stream = [System.IO.File]::Open(
        $Path,
        [System.IO.FileMode]::CreateNew,
        [System.IO.FileAccess]::ReadWrite,
        [System.IO.FileShare]::None
    )
    $zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
    try {
        $parts = @{
            '[Content_Types].xml' = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
            '_rels/.rels' = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
        }
        $paragraphs = foreach ($line in ($Text -split '\r?\n')) {
            if ([string]::IsNullOrEmpty($line)) { '<w:p/>' }
            else { '<w:p><w:r><w:t xml:space="preserve">' + [System.Security.SecurityElement]::Escape($line) + '</w:t></w:r></w:p>' }
        }
        $body = ($paragraphs -join '')
        $parts['word/document.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + $body + '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>'
        foreach ($entryName in $parts.Keys) {
            $entry = $zip.CreateEntry($entryName)
            $entryStream = $entry.Open()
            try {
                $writer = [System.IO.StreamWriter]::new($entryStream, [System.Text.UTF8Encoding]::new($false))
                try { $writer.Write($parts[$entryName]) } finally { $writer.Dispose() }
            } finally { $entryStream.Dispose() }
        }
    } finally {
        $zip.Dispose()
    }
}

try {
    while ($true) {
        $recognizer.UnloadAllGrammars()
        $recognizer.LoadGrammar($wakeGrammar)
        $wake = $recognizer.Recognize([TimeSpan]::FromSeconds(30))
        if (-not $wake -or $wake.Confidence -lt 0.42) { continue }

        $recognizer.UnloadAllGrammars()
        $recognizer.LoadGrammar($dictationGrammar)
        $synthesizer.Speak('I am listening.')
        $heard = $recognizer.Recognize([TimeSpan]::FromSeconds(12))
        if (-not $heard -or $heard.Confidence -lt 0.35 -or [string]::IsNullOrWhiteSpace($heard.Text)) {
            $synthesizer.Speak('I did not catch that. Say Hey Assistant when you are ready to try again.')
            continue
        }

        Write-JsonLine @{ type = 'request'; text = $heard.Text }
        while ($true) {
            $line = [Console]::In.ReadLine()
            if ($null -eq $line) { return }
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            try { $reply = $line | ConvertFrom-Json -ErrorAction Stop } catch { continue }
            if ($reply.type -eq 'exit') {
                if (-not [string]::IsNullOrWhiteSpace([string]$reply.text)) { $synthesizer.Speak([string]$reply.text) }
                Write-JsonLine @{ type = 'exit' }
                return
            }
            if ($reply.type -eq 'pause') {
                if (-not [string]::IsNullOrWhiteSpace([string]$reply.text)) { $synthesizer.Speak([string]$reply.text) }
                Write-JsonLine @{ type = 'paused' }
                return
            }
            if ($reply.type -eq 'speak') {
                if (-not [string]::IsNullOrWhiteSpace([string]$reply.text)) {
                    $text = [string]$reply.text
                    if ($text.Length -gt 700) { $text = $text.Substring(0, 697) + '...' }
                    $synthesizer.Speak($text)
                }
                break
            }
            if ($reply.type -eq 'read-docx') {
                try {
                    $fullPath = [System.IO.Path]::GetFullPath([string]$reply.path)
                    if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) { throw 'The document no longer exists.' }
                    $archive = [System.IO.Compression.ZipFile]::OpenRead($fullPath)
                    try {
                        $entry = $archive.GetEntry('word/document.xml')
                        if (-not $entry) { throw 'This Word document does not contain readable text.' }
                        $reader = [System.IO.StreamReader]::new($entry.Open())
                        try { $xml = [xml]$reader.ReadToEnd() } finally { $reader.Dispose() }
                        $ns = [System.Xml.XmlNamespaceManager]::new($xml.NameTable)
                        $ns.AddNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main')
                        $paragraphs = foreach ($paragraph in $xml.SelectNodes('//w:p', $ns)) {
                            $parts = foreach ($node in $paragraph.SelectNodes('.//w:t', $ns)) { $node.InnerText }
                            ($parts -join '')
                        }
                        $documentText = $paragraphs -join [Environment]::NewLine
                        if ($documentText.Length -gt 18000) { $documentText = $documentText.Substring(0, 18000) }
                    } finally { $archive.Dispose() }
                    Write-JsonLine @{ type = 'document'; text = $documentText }
                } catch {
                    Write-JsonLine @{ type = 'document-error'; text = $_.Exception.Message }
                }
            }
            if ($reply.type -eq 'write-docx') {
                try {
                    $fullPath = [System.IO.Path]::GetFullPath([string]$reply.path)
                    if (Test-Path -LiteralPath $fullPath) { throw 'A file already exists at that location.' }
                    $text = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([string]$reply.content))
                    Write-DocxFile -Path $fullPath -Text $text
                    Write-JsonLine @{ type = 'docx-written' }
                } catch {
                    Write-JsonLine @{ type = 'docx-error'; text = $_.Exception.Message }
                }
            }
        }
    }
} finally {
    try { $recognizer.Dispose() } catch { }
    try { $synthesizer.Dispose() } catch { }
}
