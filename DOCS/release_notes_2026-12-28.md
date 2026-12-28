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

---

## API Cloud Function para Tablero LED (Arduino/ESP32), Herramientas Admin y Sketch

- **Contexto**: Se implementa la Fase 4 del Scoreboard PWA para conectar tableros electrónicos físicos (Arduino/ESP32) mediante una Cloud Function ligera, herramientas de administración de tableros en `/admin`, sketch de referencia y guía operativa.
- **Cambios principales**:
  - **Cloud Function `boardApi` (Node 22 Gen2)**: nuevos módulos `functions/index.js`, `functions/lib/boardHandler.js`, `functions/lib/boardPayload.js` y `functions/package.json` exponiendo `GET /api/board/:boardId` en JSON plano (`< 384B`) y modo compacto `?format=csv` (`< 80B`), con reloj calculado en servidor, `Cache-Control: no-store`, CORS (`OPTIONS` 204, no-GET 405) y respuesta segura `idle` (HTTP 200) ante tableros libres o desconocidos.
  - **Hosting & Rewrites**: actualización de `firebase.json` declarando el codebase `functions` y el rewrite `/api/board/**` -> `boardApi` (`us-central1`) antes del fallback SPA.
  - **Panel Admin de Tableros Físicos**: `src/services/boardService.js` (`normalizeBoardSlug`, `createPhysicalBoard`), `src/stores/boardsStore.js` (`addBoard`) y `src/views/AdminView.vue` para crear tableros con slug limpio, copiar la URL del endpoint y probar la API en vivo desde la UI.
  - **Firmware de Referencia y Documentación**: `DOCS/ARDUINO_ESP32_SKETCH.ino`, `DOCS/GUIA_TABLERO_ARDUINO.md` y actualización de `DOCS/PLAN_SCOREBOARD_LOS_PINOS.md`.
  - **Tests y Specs**: nueva suite `tests/functions/boardApi.test.js`, spec consolidada en `openspec/specs/arduino-board-api/spec.md` y archivo de cambio Fase 4 en `openspec/changes/archive/2026-12-28-fase-4-api-tablero-arduino/`.
- **Estado de verificación**: Sin `verify-report.md` activo en alcance (cambio Fase 4 previamente verificado como `PASS` — `node --check`, `36/36` tests Vitest y `vite build` sin warnings — y archivado en `openspec/changes/archive/2026-12-28-fase-4-api-tablero-arduino/verify-report.md`). Commit autorizado explícitamente por el usuario.

---

## Kit de Difusión y Gráficas Marca Blanca (Scoreboard)

- **Contexto**: Se incorpora el kit de difusión marca blanca del proyecto Open Source (MIT) Scoreboard en Vivo + Modo TV + API LED para clubes deportivos en Instagram, Facebook y LinkedIn.
- **Cambios principales**:
  - Nuevo copy y guía de campaña en `DOCS/difusion/DIFUSION_SCOREBOARD.md`.
  - Gráficas finales listas para publicación: `DOCS/difusion/ig_fb_scoreboard_1x1.jpg` (1:1) y `DOCS/difusion/linkedin_scoreboard_16x9.jpg` (16:9).
- **Estado de verificación**: Sin `verify-report.md` activo en alcance (cambio solo de documentación y piezas gráficas). Commit autorizado explícitamente por el usuario.
