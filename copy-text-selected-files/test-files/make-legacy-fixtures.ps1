param([string]$OutDir)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $OutDir | Out-Null

function Get-NewPids($name, $before) {
  Get-Process -Name $name -ErrorAction SilentlyContinue | Where-Object { $before -notcontains $_.Id } | ForEach-Object Id
}

# ---- .doc (Word 97-2003) ----
$before = @(Get-Process -Name WINWORD -ErrorAction SilentlyContinue | ForEach-Object Id)
$word = New-Object -ComObject Word.Application
$word.Visible = $false; $word.DisplayAlerts = 0
$wpids = Get-NewPids 'WINWORD' $before
try {
  $doc = $word.Documents.Add()
  $sel = $word.Selection
  $sel.Style = $doc.Styles.Item(-2)            # Heading 1
  $sel.TypeText('레거시 문서 추출 검증용 표본'); $sel.TypeParagraph()
  $sel.Style = $doc.Styles.Item(-1)            # Normal
  $sel.TypeText('첫 번째 문단. 한글과 ASCII 가 한 줄에 섞여 있다 - mixed script line 1234.'); $sel.TypeParagraph()
  $sel.TypeText('두 번째 문단. 숫자 표기: 3.14159, 1,000,000, 2026-12-02.'); $sel.TypeParagraph()
  $null = $doc.Tables.Add($sel.Range, 2, 2)
  $t = $doc.Tables.Item(1)
  $t.Cell(1,1).Range.Text = 'Item';  $t.Cell(1,2).Range.Text = 'Quantity'
  $t.Cell(2,1).Range.Text = 'Widget'; $t.Cell(2,2).Range.Text = '42'
  $sel.EndKey(6) | Out-Null                    # wdStory
  $sel.TypeParagraph()
  $sel.TypeText('마지막 문단 - legacy doc tail marker.')
  $doc.SaveAs([ref](Join-Path $OutDir 'rich.doc'), [ref]0)   # wdFormatDocument97
  $doc.Close([ref]0)
} finally { $word.Quit(); $wpids | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } }

# ---- .xls (Excel 97-2003) ----
$before = @(Get-Process -Name EXCEL -ErrorAction SilentlyContinue | ForEach-Object Id)
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$xpids = Get-NewPids 'EXCEL' $before
try {
  $wb = $xl.Workbooks.Add()
  $ws = $wb.Worksheets.Item(1); $ws.Name = 'Inventory'
  $ws.Cells.Item(1,1).Value2 = '품목'; $ws.Cells.Item(1,2).Value2 = 'Price'; $ws.Cells.Item(1,3).Value2 = 'Qty'; $ws.Cells.Item(1,4).Value2 = 'Total'
  $ws.Cells.Item(2,1).Value2 = '사과 apple'; $ws.Cells.Item(2,2).Value2 = 1200; $ws.Cells.Item(2,3).Value2 = 3; $ws.Cells.Item(2,4).Formula = '=B2*C2'
  $ws.Cells.Item(3,1).Value2 = 'legacy xls tail marker'; $ws.Cells.Item(3,2).Value2 = 7.5; $ws.Cells.Item(3,3).Value2 = 4; $ws.Cells.Item(3,4).Formula = '=B3*C3'
  $ws2 = $wb.Worksheets.Add([System.Reflection.Missing]::Value, $ws); $ws2.Name = 'Second'
  $ws2.Cells.Item(1,1).Value2 = '두 번째 시트 second sheet marker'
  $wb.SaveAs((Join-Path $OutDir 'rich.xls'), 56)   # xlExcel8
  $wb.Close($false)
} finally { $xl.Quit(); $xpids | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } }

# ---- .ppt (PowerPoint 97-2003) ----
$before = @(Get-Process -Name POWERPNT -ErrorAction SilentlyContinue | ForEach-Object Id)
$pp = New-Object -ComObject PowerPoint.Application
$ppids = Get-NewPids 'POWERPNT' $before
try {
  $pres = $pp.Presentations.Add(0)               # msoFalse: no window
  $s1 = $pres.Slides.Add(1, 2)                   # ppLayoutText
  $s1.Shapes.Item(1).TextFrame.TextRange.Text = '레거시 발표 표본'
  $s1.Shapes.Item(2).TextFrame.TextRange.Text = "첫 번째 슬라이드 본문 mixed 1234`r두 번째 줄 3.14159"
  $s2 = $pres.Slides.Add(2, 2)
  $s2.Shapes.Item(1).TextFrame.TextRange.Text = 'Second slide'
  $s2.Shapes.Item(2).TextFrame.TextRange.Text = 'legacy ppt tail marker'
  $s2.NotesPage.Shapes.Placeholders.Item(2).TextFrame.TextRange.Text = 'speaker notes marker'
  $pres.SaveAs((Join-Path $OutDir 'rich.ppt'), 1)  # ppSaveAsPresentation (97-2003)
  $pres.Close()
} finally { $pp.Quit(); $ppids | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } }

Get-ChildItem $OutDir | Select-Object Name, Length
