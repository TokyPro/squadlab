#!/usr/bin/env bash
# Squad Lab — Quickstart (Linux / macOS / WSL)
# Usage: bash quickstart.sh

set -euo pipefail

CYAN='\033[0;36m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; GRAY='\033[0;90m'; NC='\033[0m'

step() { echo -e "\n${CYAN}[$1] $2${NC}"; }
ok()   { echo -e "  ${GREEN}OK${NC}  $1"; }
warn() { echo -e "  ${YELLOW}!!${NC}  $1"; }
fail() { echo -e "  ${RED}ERR${NC} $1"; exit 1; }

echo ""
echo -e "${GREEN}  ╔═══════════════════════════════╗"
echo -e "  ║    Squad Lab — Quickstart     ║"
echo -e "  ╚═══════════════════════════════╝${NC}"

# ─── 1. Prerequisites ────────────────────────────────────────────────────────
step 1 "Vérification des prérequis"

command -v docker  >/dev/null 2>&1 || fail "Docker non trouvé. Installez Docker: https://docs.docker.com/get-docker/"
ok "docker $(docker --version | grep -oP '\d+\.\d+\.\d+')"

command -v node >/dev/null 2>&1 || fail "Node.js non trouvé. Installez Node.js 22+: https://nodejs.org"
ok "node $(node --version)"

if ! command -v pnpm >/dev/null 2>&1; then
  warn "pnpm non trouvé. Installation via npm..."
  npm install -g pnpm
fi
ok "pnpm $(pnpm --version)"

# ─── 2. Fichier .env ─────────────────────────────────────────────────────────
step 2 "Configuration de l'environnement (.env)"

if [ ! -f ".env" ]; then
  cp .env.example .env
  ok ".env créé depuis .env.example"

  # Generate JWT secrets
  JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
  JWT_REFRESH=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
  sed -i "s|your-super-secret-jwt-key-minimum-32-characters-here|${JWT_SECRET}|" .env
  sed -i "s|your-super-secret-refresh-key-minimum-32-characters-here|${JWT_REFRESH}|" .env
  ok "JWT_SECRET et JWT_REFRESH_SECRET générés automatiquement"

  # ANTHROPIC_API_KEY
  echo ""
  warn "ANTHROPIC_API_KEY requis pour l'assistant IA et les rapports."
  read -rp "  Entrez votre clé Anthropic (sk-ant-...) ou Entrée pour ignorer: " API_KEY
  if [ -n "$API_KEY" ]; then
    sed -i "s|sk-ant-\.\.\.|${API_KEY}|" .env
    ok "ANTHROPIC_API_KEY configurée"
  else
    warn "Clé ignorée — l'IA sera non fonctionnelle. Éditez .env manuellement."
  fi
else
  ok ".env déjà présent"
fi

# ─── 3. Infra Docker (PostgreSQL + Redis) ────────────────────────────────────
step 3 "Démarrage de l'infra Docker (PostgreSQL + Redis)"

docker info >/dev/null 2>&1 || fail "Docker daemon non disponible. Démarrez Docker et relancez."

docker compose -f docker-compose.dev.yml up -d
ok "Conteneurs démarrés"

# Attendre que PostgreSQL soit prêt
echo -e "  ${GRAY}...attente de PostgreSQL${NC}"
PG_CONTAINER=$(docker compose -f docker-compose.dev.yml ps -q postgres)
ATTEMPTS=0
until docker exec "$PG_CONTAINER" pg_isready -U squadlab -d squadlab >/dev/null 2>&1; do
  ATTEMPTS=$((ATTEMPTS + 1))
  [ $ATTEMPTS -ge 15 ] && { warn "PostgreSQL n'a pas répondu dans les 30s — la migration peut échouer."; break; }
  sleep 2
done
[ $ATTEMPTS -lt 15 ] && ok "PostgreSQL prêt ($((ATTEMPTS * 2))s)"

# ─── 4. Dépendances ──────────────────────────────────────────────────────────
step 4 "Installation des dépendances (pnpm install)"
pnpm install
ok "Dépendances installées"

# ─── 5. Base de données ──────────────────────────────────────────────────────
step 5 "Migration + seed de la base de données"
pnpm db:migrate
ok "Migrations appliquées"
pnpm db:seed
ok "Données de démonstration chargées"

# ─── 6. Lancement ────────────────────────────────────────────────────────────
step 6 "Lancement de l'application"
echo ""
echo -e "  ${GREEN}API  → http://localhost:4000${NC}"
echo -e "  ${GREEN}Web  → http://localhost:5173${NC}"
echo ""
echo -e "  ${GRAY}Connexion:${NC}"
echo -e "  ${GRAY}  Manager   jean.dupont@squadlab.io   squadlab2026${NC}"
echo -e "  ${GRAY}  Tech Lead alice.martin@squadlab.io  squadlab2026${NC}"
echo ""
echo -e "  ${GRAY}Ctrl+C pour arrêter${NC}"
echo ""

pnpm dev
