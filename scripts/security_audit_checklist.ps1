$checklist = @(
  'No default credentials present',
  'MFA enforced for admin users',
  'Cookies: Secure, HttpOnly, SameSite set',
  'Session ID rotation on login/elevation',
  'CSRF protection enabled',
  'HTTPS enforced with redirect',
  'HSTS enabled',
  'TLS 1.2+ only, modern ciphers',
  'Security headers set',
  'Admin behind network controls (VPN/IP allowlist)'
)

Write-Host 'Admin Security Audit Checklist' -ForegroundColor Cyan
$i = 1
foreach ($item in $checklist) {
  Write-Host ("[$i] {0}" -f $item)
  $i++
}


