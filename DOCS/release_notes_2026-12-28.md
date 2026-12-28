# Release Notes 2026-12-28

## Tablero Público, Detalle de Partido, Modo TV y Fix de Firestore por Defecto

- **Contexto**: Se completa la Fase 3 del Scoreboard PWA (Tablero Público en vivo, Detalle minuto a minuto y Modo TV/Quincho) junto con optimización de bundle, lazy loading de rutas y endurecimiento de la inicialización/manejo de errores de Firestore.
- **Cambios principales**:
  - **Tablero Público (`/`)**: nueva vista `PublicBoardView.vue`, tarjeta `MatchCard.vue` y helpers puros `src/core/publicFeed.js` con agrupación en vivo primero, destaque de Club Los Pinos y filtros por deporte, condición visitante y categoría.
  - **Detalle de Partido (`/partido/:id`)**: nueva vista `MatchDetailView.vue` con timeline minuto a minuto, parciales, estado de recuperación ante ID inexistente y botón para compartir por WhatsApp.
  - **Modo TV (`/tv` y `/tv/:id`)**: nueva vista `TvModeView.vue` fullscreen de alto contraste con rotación automática pausable entre partidos en vivo y fallback cuando no hay partidos activos.
  - **Firestore & Auth**: `src/firebase/client.js` trata `default`, `(default)` o vacío en `VITE_FIREBASE_DATABASE_ID` como la DB por defecto; `src/services/authService.js` devuelve errores explícitos (`app/firestore-denied`, `app/firestore-error`) ante fallas de permisos o conexión al leer perfiles staff.
  - **Performance & Routing**: `src/router/index.js` usa lazy imports en todas las rutas y elimina `PlaceholderView.vue`; `vite.config.js` configura `manualChunks` (`firebase-firestore`, `firebase-core`, `vue-vendor`).
  - **Tests y Specs**: nuevos tests en `tests/core/publicFeed.test.js`, spec consolidada en `openspec/specs/public-board-tv/spec.md`, archivo de cambio Fase 3 y actualización de `DOCS/PLAN_SCOREBOARD_LOS_PINOS.md`.
- **Estado de verificación**: Sin `verify-report.md` activo en alcance (cambio Fase 3 previamente verificado como `PASS` — 30/30 tests y `vite build` sin warnings — y archivado en `openspec/changes/archive/2026-12-28-fase-3-tablero-publico-detalle-tv/verify-report.md`). Commit autorizado explícitamente por el usuario.
