$ErrorActionPreference = "Stop"

$serverDirectory = Join-Path $PSScriptRoot "server"
$envFile = Join-Path $serverDirectory ".env"

if (-not (Test-Path $envFile)) {
  Write-Host "Khong tim thay server\.env." -ForegroundColor Red
  Write-Host "Hay sao chep server\.env.example thanh server\.env va dien DATABASE_URL, DIRECT_URL." -ForegroundColor Yellow
  exit 1
}

Push-Location $serverDirectory
try {
  Write-Host "Dang cai dat thu vien backend..." -ForegroundColor Cyan
  npm install

  Write-Host "Dang tao Prisma Client va cap nhat co so du lieu..." -ForegroundColor Cyan
  npm run db:update

  Write-Host "Cap nhat co so du lieu thanh cong. Hay khoi dong lai backend." -ForegroundColor Green
}
finally {
  Pop-Location
}
