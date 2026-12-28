# Tasks: Fase 4 — API para Tablero Electrónico LED (Arduino / ESP32)

## Phase 1: Cloud Function `boardApi` (Node 22 Gen2)

- [x] 1.1 Create `functions/package.json` (ESM, Node 22 engine, `firebase-admin`, `firebase-functions`).
- [x] 1.2 Create `functions/lib/boardPayload.js` (synced clock calculation + flat JSON `< 384B` and pipe CSV `< 80B` serializer matching `src/core/arduino.js`).
- [x] 1.3 Create `functions/lib/boardHandler.js` (`createBoardRequestHandler` handling CORS, `OPTIONS 204`, `405`, `Cache-Control: no-store`, `:boardId` extraction, live/idle resolution, and `?format=csv`).
- [x] 1.4 Create `functions/index.js` exporting Gen2 `boardApi` connected to Firestore (`boards/{boardId}` + `matches/{activeMatchId}`).
- [x] 1.5 Update `firebase.json` to register `functions` source and place `/api/board/**` rewrite ahead of the SPA `**` rewrite.

## Phase 2: Admin UI Board Enhancements

- [x] 2.1 Add `normalizeBoardSlug` and `createPhysicalBoard` to `src/services/boardService.js` and expose `addBoard` in `src/stores/boardsStore.js`.
- [x] 2.2 Update `src/views/AdminView.vue` with quick new-board creation form, 1-click "Copiar URL API" (`https://lospinos-vivo.web.app/api/board/{id}`), and "Probar API" button.

## Phase 3: Hardware Firmware & Documentation

- [x] 3.1 Create `DOCS/ARDUINO_ESP32_SKETCH.ino` (ESP32/ESP8266 WiFi + `HTTPClient` + `ArduinoJson`, `seq` redraw check, offline local clock continuation, optional UART output for Arduino Uno/Mega).
- [x] 3.2 Create `DOCS/GUIA_TABLERO_ARDUINO.md` documenting wiring patterns, JSON/CSV contracts, `curl` tests, and Spark vs Blaze deployment notes.

## Phase 4: Testing & Verification

- [x] 4.1 Create `tests/functions/boardApi.test.js` covering JSON live, CSV, idle/unknown board, server clock calculation, CORS/`OPTIONS`/`405`, and board slug normalization.
- [x] 4.2 Install `functions/` dependencies (or validate syntax), run `npm run test` and `npm run build`, and write `openspec/changes/fase-4-api-tablero-arduino/verify-report.md`.
