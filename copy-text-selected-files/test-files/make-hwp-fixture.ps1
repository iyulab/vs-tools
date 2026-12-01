param([string]$Out)
$ErrorActionPreference = 'Stop'
$before = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^Hwp' } | ForEach-Object Id)
$hwp = New-Object -ComObject HWPFrame.HwpObject
$mine = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^Hwp' -and $before -notcontains $_.Id } | ForEach-Object Id)
"hwp pids: $($mine -join ',')"
try {
  try { $null = $hwp.RegisterModule('FilePathCheckDLL', 'FilePathCheckerModule'); "module registered" } catch { "no security module: $($_.Exception.Message)" }
  try { $hwp.XHwpWindows.Item(0).Visible = $false } catch {}
  function Put($text) {
    $pset = $hwp.HParameterSet.HInsertText
    $hwp.HAction.GetDefault('InsertText', $pset.HSet)
    $pset.Text = $text
    $null = $hwp.HAction.Execute('InsertText', $pset.HSet)
  }
  Put '바이너리 HWP 추출 검증용 표본'
  $hwp.HAction.Run('BreakPara')
  Put '첫 번째 문단. 한글과 ASCII 가 한 줄에 섞여 있다 - mixed script line 1234.'
  $hwp.HAction.Run('BreakPara')
  Put '두 번째 문단. 숫자 표기: 3.14159, 1,000,000, 2026-12-02.'
  $hwp.HAction.Run('BreakPara')
  Put '마지막 문단 - legacy hwp tail marker.'
  $ok = $hwp.SaveAs($Out, 'HWP', '')
  "saved: $ok"
} finally {
  try { $hwp.Quit() } catch {}
  $mine | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }
}
