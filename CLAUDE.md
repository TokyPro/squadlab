# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Quick Start

**Option A — Script automatisé (recommandé)**

```powershell
# Windows
.\quickstart.ps1
```

```bash
# Linux / macOS / WSL
bash quickstart.sh
```

Le script vérifie les prérequis (Docker, Node, pnpm), crée le `.env`, génère les JWT secrets, démarre l'infra Docker, installe les dépendances, migre et seed la base, puis lance les serveurs.

---

**Option B — Étape par étape**

```powershell
# 1. Prérequis : Docker Desktop + Node.js 22 + pnpm
#    pnpm : npm install -g pnpm

# 2. Variables d'environnement
cp .env.example .env
# Remplir JWT_SECRET, JWT_REFRESH_SECRET, ANTHROPIC_API_KEY dans .env
# Générer les JWT : node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# 3. Infra (PostgreSQL + Redis)
docker compose -f docker-compose.dev.yml up -d

# 4. Dépendances + base de données
pnpm setup   # = pnpm install + db:migrate + db:seed

# 5. Lancement
pnpm dev     # API :4000  |  Web :5173
```

**Comptes de démonstration** (mot de passe : `squadlab2026`)

| Email | Rôle |
|---|---|
| `jean.dupont@squadlab.io` | Manager |
| `alice.martin@squadlab.io` | Tech Lead |
| `bob.chen@squadlab.io` | Membre |

## Commands

| Command | Description |
|---|---|
| `pnpm dev` | Start API (:4000) + web (:5173) in parallel |
| `pnpm setup` | Install + migrate + seed (first run) |
| `pnpm typecheck` | Run TypeScript check across all packages |
| `pnpm build` | Production build (shared → api → web) |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:seed` | Seed database with demo data |
| `pnpm db:studio` | Open Prisma Studio (visual DB browser) |
| `docker compose up` | Full production stack |
| `docker compose -f docker-compose.dev.yml up -d` | Dev infra only (postgres + redis) |

## Production Deploy

```powershell
# Build and start all containers
docker compose up --build -d
# web :80 (nginx)  |  api :4000
```

---


## Project Overview

**Squad Lab** is a French-language team management application for small engineering teams. It is a full-stack TypeScript monorepo (pnpm workspaces) with a React frontend, an Express API, PostgreSQL, Redis, and an integrated Claude AI assistant.

The original design reference is `squad-lab-prototype.html` (static single-file prototype, open directly in a browser).

## Architecture

The entire application lives in one file with three sections:

1. **`<style>`** — CSS design system using CSS custom properties (OKLCH color space). Light/dark themes are toggled via `[data-theme]` on `<html>`. Token names: `--bg`, `--surface`, `--fg`, `--muted`, `--border`, `--accent` (green), `--accent2` (blue), `--warn` (orange), `--danger` (red).

2. **`<body>`** — Static HTML for all views. Navigation is purely CSS: each view section is a `<div class="view" id="view-{name}">` that is hidden by default; the active one gets `class="active"` applied by JS.

3. **`<script>`** — Vanilla JS with no framework.
   - `nav(id)` — switches the active view, updates topbar title, persists to `localStorage('sl-view')`.
   - `toggleTheme()` — toggles `data-theme` attribute and persists to `localStorage('sl-theme')`.
   - `chatSend(channel, msg)` — drives both the floating AI widget and the full AI chat view. Responses are keyword-matched against the `aiResponses` object (no real API call).
   - `getAIResponse(msg)` — keyword router returning pre-written markdown strings.
   - `mdToHtml(s)` — minimal `**bold**` / `_italic_` / newline renderer.
   - A `localStorage` shim at the top of `<head>` handles restricted browser environments.

## Views / Sections

| `nav()` id | Description |
|---|---|
| `dashboard` | KPI cards, active alerts, mini Gantt, workload heatmap, projects table |
| `projets` | Project cards grid |
| `proj-detail` | Single project detail with phases, Gantt, risks, timeline |
| `equipe` | Team member cards with skill tags |
| `membre-detail` | Single member profile |
| `planning` | Full Gantt chart with weeks header |
| `rapports` | PDF report list (simulated generation) |
| `ia` | Full-page AI chat view |
| `aide` | Help & documentation cards |
| `settings` | Preferences form |

## CSS Conventions

- Design tokens are defined as `--variable` in `:root` and overridden in `[data-theme="dark"]`.
- Status pills: `.pg` green, `.pb` blue, `.po` orange/warn, `.pr` red/danger, `.pm` muted.
- Progress bars: `.bar` track + `.bar-fill` (default green), `.b` blue, `.o` orange, `.r` red.
- Layouts: `.kpi-grid` (4-col), `.grid-2`, `.grid-3`, `.grid-2-3` are reusable grid wrappers.
- All colors use the OKLCH color space — maintain consistency when adding new colors.

## Key Constraints

- **No bundler.** All changes go directly into `squad-lab-prototype.html`.
- **All data is hardcoded** — this is a UI prototype, not a live application. Member names, project stats, and AI responses are static strings.
- **AI responses are simulated** — `getAIResponse` does keyword matching; there is no real Claude API call.
- The file is in **French** — maintain French for all user-visible text.
