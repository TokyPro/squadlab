#!/usr/bin/env pwsh
# Squad Lab — Quickstart (Windows / PowerShell)
# Usage: .\quickstart.ps1

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Step($n, $msg) { Write-Host "`n[$n] $msg" -ForegroundColor Cyan }
function Write-Ok($msg)       { Write-Host "  OK  $msg" -ForegroundColor Green }
function Write-Warn($msg)     { Write-Host "  !!  $msg" -ForegroundColor Yellow }
function Write-Fail($msg)     { Write-Host "  ERR $msg" -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "  ╔═══════════════════════════════╗" -ForegroundColor Green
Write-Host "  ║    Squad Lab — Quickstart     ║" -ForegroundColor Green
Write-Host "  ╚═══════════════════════════════╝" -ForegroundColor Green

# ─── 1. Prerequisites ────────────────────────────────────────────────────────
Write-Step 1 "Vérification des prérequis"

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Fail "Docker n'est pas installé. Installez Docker Desktop: https://www.docker.com/products/docker-desktop"
}
Write-Ok "docker"

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Warn "pnpm non trouvé. Installation via npm..."
  npm install -g pnpm
}
Write-Ok "pnpm $(pnpm --version)"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Fail "Node.js n'est pas installé. Installez Node.js 22+: https://nodejs.org"
}
Write-Ok "node $(node --version)"

# ─── 2. Fichier .env ─────────────────────────────────────────────────────────
Write-Step 2 "Configuration de l'environnement (.env)"

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Ok ".env créé depuis .env.example"

  # Generate JWT secrets
  $jwtSecret = node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  $jwtRefresh = node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  (Get-Content ".env") `
    -replace 'your-super-secret-jwt-key-minimum-32-characters-here', $jwtSecret `
    -replace 'your-super-secret-refresh-key-minimum-32-characters-here', $jwtRefresh |
    Set-Content ".env"
  Write-Ok "JWT_SECRET et JWT_REFRESH_SECRET générés automatiquement"

  # ANTHROPIC_API_KEY
  Write-Host ""
  Write-Warn "ANTHROPIC_API_KEY requis pour l'assistant IA et les rapports."
  $apiKey = Read-Host "  Entrez votre clé Anthropic (sk-ant-...) ou Entrée pour ignorer"
  if ($apiKey -ne "") {
    (Get-Content ".env") -replace 'sk-ant-\.\.\.', $apiKey | Set-Content ".env"
    Write-Ok "ANTHROPIC_API_KEY configurée"
  } else {
    Write-Warn "Clé ignorée — l'IA sera non fonctionnelle. Éditez .env manuellement."
  }
} else {
  Write-Ok ".env déjà présent"
}

# ─── 3. Infra Docker (PostgreSQL + Redis) ────────────────────────────────────
Write-Step 3 "Démarrage de l'infra Docker (PostgreSQL + Redis)"

try {
  docker info | Out-Null
} catch {
  Write-Fail "Docker daemon non disponible. Démarrez Docker Desktop et relancez."
}

docker compose -f docker-compose.dev.yml up -d
Write-Ok "Conteneurs démarrés"

# Attendre que PostgreSQL soit prêt
Write-Host "  ...attente de PostgreSQL" -ForegroundColor DarkGray
$attempts = 0
do {
  $attempts++
  Start-Sleep -Seconds 2
  $ready = docker exec $(docker compose -f docker-compose.dev.yml ps -q postgres) `
    pg_isready -U squadlab -d squadlab 2>$null
} while ($LASTEXITCODE -ne 0 -and $attempts -lt 15)

if ($attempts -ge 15) {
  Write-Warn "PostgreSQL n'a pas répondu dans les 30s — la migration peut échouer."
} else {
  Write-Ok "PostgreSQL prêt ($($attempts * 2)s)"
}

# ─── 4. Dépendances ──────────────────────────────────────────────────────────
Write-Step 4 "Installation des dépendances (pnpm install)"
pnpm install
Write-Ok "Dépendances installées"

# ─── 5. Base de données ──────────────────────────────────────────────────────
Write-Step 5 "Migration + seed de la base de données"
pnpm db:migrate
Write-Ok "Migrations appliquées"
pnpm db:seed
Write-Ok "Données de démonstration chargées"

# ─── 6. Lancement ────────────────────────────────────────────────────────────
Write-Step 6 "Lancement de l'application"
Write-Host ""
Write-Host "  API  → http://localhost:4000" -ForegroundColor Green
Write-Host "  Web  → http://localhost:5173" -ForegroundColor Green
Write-Host ""
Write-Host "  Connexion:" -ForegroundColor DarkGray
Write-Host "    Manager   jean.dupont@squadlab.io   squadlab2026" -ForegroundColor DarkGray
Write-Host "    Tech Lead alice.martin@squadlab.io  squadlab2026" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Ctrl+C pour arrêter" -ForegroundColor DarkGray
Write-Host ""

pnpm dev
