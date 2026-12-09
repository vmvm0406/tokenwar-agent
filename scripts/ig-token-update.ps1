# 인스타 토큰 갈아 끼우기 (운영자 2026-12-09 '토큰만 붙여 넣게').
# 운영자는 그래프 API 탐색기에서 '장기 사용자 토큰'을 복사해 이 창에 붙여 넣기만 한다 (화면에 안 보임).
# 이 스크립트가: 페이지 토큰(만료 없음) 받기 → GitHub Secrets IG_ACCESS_TOKEN 교체(vmvm0406 계정) → 토큰 점검 실행.
# 토큰 값은 화면·파일·로그 어디에도 쓰지 않는다.
$ErrorActionPreference = 'Stop'
$repo = 'vmvm0406/tokenwar-agent'
$api = 'https://graph.facebook.com/v27.0'

$sec = Read-Host '장기 사용자 토큰을 붙여 넣고 Enter (화면에 안 보입니다)' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try { $user = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
if (-not $user) { Write-Host '토큰이 비어 있습니다.'; exit 1 }

try {
  $pages = (Invoke-RestMethod -Uri "$api/me/accounts?fields=name,access_token,instagram_business_account{username}&access_token=$user").data
} catch { Write-Host '페이지 목록을 못 받았습니다. 토큰을 다시 복사해 주세요 (권한 pages_show_list 필요).'; exit 1 }
$pages = @($pages | Where-Object { $_.instagram_business_account })
if ($pages.Count -eq 0) { Write-Host '인스타 계정이 연결된 페이지가 없습니다. 토큰 만들 때 페이지와 인스타 계정을 선택했는지 확인해 주세요.'; exit 1 }
for ($i = 0; $i -lt $pages.Count; $i++) { Write-Host ("[{0}] {1}  (인스타 @{2})" -f ($i + 1), $pages[$i].name, $pages[$i].instagram_business_account.username) }
$pick = 0
if ($pages.Count -gt 1) { $pick = [int](Read-Host '쓸 번호') - 1 }
$page = $pages[$pick]

# 페이지 토큰이 장기인지 확인 (만료 없음 = expires_at 0)
try {
  $dbg = (Invoke-RestMethod -Uri "$api/debug_token?input_token=$($page.access_token)&access_token=$($page.access_token)").data
  if ($dbg.expires_at -ne 0) { Write-Host '주의: 이 페이지 토큰은 만료 시각이 있습니다. 탐색기에서 "액세스 토큰 확장"을 한 장기 토큰을 붙여 넣었는지 확인해 주세요.' }
} catch { }

$env:GH_TOKEN = (gh auth token -u vmvm0406)
$page.access_token | gh secret set IG_ACCESS_TOKEN --repo $repo
Write-Host ("GitHub Secrets IG_ACCESS_TOKEN 교체 완료 (페이지: {0}, 인스타 @{1})" -f $page.name, $page.instagram_business_account.username)
gh workflow run token-check.yml --repo $repo | Out-Null
Write-Host '토큰 점검을 돌렸습니다. Claude에게 "바꿨어"라고 알려 주세요.'
$user = $null; $page = $null; $pages = $null
