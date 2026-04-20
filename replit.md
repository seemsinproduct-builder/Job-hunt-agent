# Workspace

## Overview

pnpm workspace monorepo using TypeScript. This is a **Job Hunt Agent** — a full-stack AI-powered LinkedIn job scraper and ATS resume scorer.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Validation**: Zod (`zod/v4`)
- **API codegen**: Orval (from OpenAPI spec)
- **AI**: Anthropic Claude (via Replit AI Integrations proxy), model `claude-sonnet-4-6`
- **Build**: esbuild (CJS bundle)

## Artifacts

### Job Hunt Agent (web frontend) — `artifacts/job-hunt-agent`
- React + Vite + Tailwind CSS
- Dark navy/purple SaaS theme with grid overlay
- Port: **8081** (proxy: external port 80, path `/`)
- Features:
  - PDF resume dropzone (pdfjs-dist, client-side parsing — text never leaves browser)
  - Job search form (Apify token, roles, location)
  - ATS score results table (sortable, filterable, color-coded badges)
  - Resume optimize side panel
  - YouTube thumbnail route at `/thumbnail`

### API Server — `artifacts/api-server`
- Express 5 server on port **8080** (external 8080, path `/api`)
- Routes:
  - `POST /api/search-jobs` — LinkedIn scraping via Apify with fallback data
  - `POST /api/score-ats` — Claude ATS scoring
  - `POST /api/optimize-resume` — Claude resume optimization
  - `POST /api/fetch-jd` — Job description fetcher
  - `GET /api/healthz` — Health check
- Anthropic integration: `@workspace/integrations-anthropic-ai`

### Mockup Sandbox — `artifacts/mockup-sandbox`
- Canvas design preview server
- Port: **8082** (path `/__mockup`)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Port Configuration

| Service | Local Port | External | Path |
|---------|-----------|----------|------|
| API Server | 8080 | 8080 | /api |
| Job Hunt Agent | 8081 | 80 | / |
| Mockup Sandbox | 8082 | - | /__mockup |

## Important Notes

- The job-hunt-agent MUST run on port 8081 (the only port mapped to external 80 in .replit)
- The mockup-sandbox was moved to port 8082 to free port 8081 for the job-hunt-agent
- Apify token is stored in localStorage on the client side
- Resume PDF parsed client-side, text never uploaded to server
- Fallback job data returned if Apify API fails (5 sample jobs)
- Thumbnail page at `/thumbnail` renders a 1280x720 YouTube thumbnail
