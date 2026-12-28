# Tasks: Fase 3 — Tablero Público, Detalle de Partido y Modo TV

## Phase 1: Pure Public Feed Engine

- [x] 1.1 Create `src/core/publicFeed.js` with `filterPublicMatches`, `groupMatchesByStatus`, `getAvailableCategories`, `pickTvMatches`, and `getNextTvMatchId`.
- [x] 1.2 Add unit tests in `tests/core/publicFeed.test.js` covering live-first grouping, sport/venue/category filters, empty states, TV rotation across multiple live matches, and idle fallback.

## Phase 2: Public UI Components & Views

- [x] 2.1 Create `src/components/MatchCard.vue` with sport/category badges, Local/Visitante highlight, pulsing EN VIVO badge, `ClockTicker`, score pill, and click navigation to `/partido/:id`.
- [x] 2.2 Create `src/views/PublicBoardView.vue` (`/`) with live counter badge, sport/venue/category filter chips, grouped sections, reset-filters empty state, and shortcut to `/tv`.
- [x] 2.3 Create `src/views/MatchDetailView.vue` (`/partido/:id`) with live scoreboard, `ClockTicker`, Rugby/Hockey breakdown & cards, optional-player timeline, WhatsApp 1-tap share button, and "Partido no encontrado" recovery view.
- [x] 2.4 Create `src/views/TvModeView.vue` (`/tv` and `/tv/:id`) with 16:9 dark pine high-contrast scoreboard, 15s auto-rotation with pause/pin/selector controls, standby fallback, and bottom ticker of remaining matches.

## Phase 3: Router & Bundle Optimization

- [x] 3.1 Update `src/router/index.js` to wire `PublicBoardView`, `MatchDetailView`, and `TvModeView` using lazy imports (`() => import(...)`) and remove unused `PlaceholderView.vue`.
- [x] 3.2 Update `vite.config.js` with `manualChunks` (`firebase`, `vue-vendor`) to split large bundles cleanly.

## Phase 4: Verification

- [x] 4.1 Run `npm run test` and `npm run build`, verify every scenario in `specs/public-board-tv/spec.md`, and write `openspec/changes/fase-3-tablero-publico-detalle-tv/verify-report.md`.
