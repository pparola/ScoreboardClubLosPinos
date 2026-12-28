# Design: Fase 4 — API para Tablero Electrónico LED (Arduino / ESP32)

## Technical Approach

Crear un paquete `functions/` independiente en Node.js 22 (Firebase Functions Gen2 + `firebase-admin`) con una capa pura testeable `functions/lib/boardHandler.js` (desacoplada de HTTP/Firestore mediante inyección de un `loader(boardId)`). Esto permite testear el 100% de la API HTTP con Vitest sin emulador, mantener el contrato idéntico a `src/core/arduino.js` y desplegar en `us-central1` detrás del rewrite `/api/board/**` en `firebase.json`.

## Architecture Decisions

| Decision | Options Considered | Tradeoff | Chosen |
|---|---|---|---|
| **Runtime de Cloud Functions** | 1) Node 20 · 2) Node 22 Gen2 (`firebase-functions/v2/https`) | Node 20 está deprecado/retirado en Firebase; Node 22 Gen2 es el estándar activo y ya probado | **Node 22 Gen2 (`onRequest`)** |
| **Testabilidad del handler HTTP** | 1) Lógica acoplada a `firebase-admin` · 2) Factory `createBoardRequestHandler({ loadBoardAndMatch, now })` | Inyección de dependencias permite probar `200 JSON`, `200 CSV`, `idle`, `204 OPTIONS`, `405` y `clockSec` en Vitest en < 50 ms | **Factory puro + wrapper Gen2** |
| **Rewrite orden en `firebase.json`** | 1) `/api/board/**` después de `**` · 2) `/api/board/**` ANTES de `**` | Si va después de `**`, Hosting devuelve `index.html` en vez de JSON | **`/api/board/**` primero en `rewrites`** |
| **Tablero inexistente o sin partido** | 1) HTTP `404` · 2) HTTP `200` con `active: false, status: "idle"` | En microcontroladores ESP32 un `200` `idle` evita bucles de error y muestra estado de espera limpio en el display | **HTTP `200` `idle` estable** |

## Data Flow

```text
  ESP32 / ESP8266 (poll 1-2s)
         │ GET https://lospinos-vivo.web.app/api/board/cancha-principal[?format=csv]
         ▼
  Firebase Hosting rewrite (/api/board/**)
         │
         ▼
  Cloud Function Gen2: boardApi (Node 22)
         │ reads boards/{boardId} + matches/{activeMatchId}
         ▼
  buildBoardPayload(boardId, match, nowMs) ──▶ JSON (< 384B) or CSV (< 80B)
```

## File Changes

| File | Action | Description |
|---|---|---|
| `functions/package.json` | Create | Paquete ESM Node 22 (`firebase-admin`, `firebase-functions`) |
| `functions/lib/boardPayload.js` | Create | Serializador plano JSON/CSV y cálculo de `clockSec` sin dependencias externas |
| `functions/lib/boardHandler.js` | Create | `createBoardRequestHandler` con parseo de `boardId`, CORS, `no-store`, `?format=csv` y `405` |
| `functions/index.js` | Create | Entrypoint `onRequest` Gen2 (`boardApi`, `region: 'us-central1'`) conectado a Firestore |
| `firebase.json` | Modify | Agregar `functions` source + rewrite `/api/board/** -> boardApi` antes de `**` |
| `src/services/boardService.js` | Modify | Agregar `createPhysicalBoard(name)` con normalización slug |
| `src/stores/boardsStore.js` | Modify | Exponer acción `addBoard(name)` |
| `src/views/AdminView.vue` | Modify | Agregar botón `Copiar URL API`, alta rápida de nuevo tablero físico y botón `Probar API` |
| `DOCS/ARDUINO_ESP32_SKETCH.ino` | Create | Sketch ESP32/ESP8266 listo para compilar (`ArduinoJson`, `seq`, reloj offline, salida UART) |
| `DOCS/GUIA_TABLERO_ARDUINO.md` | Create | Guía técnica (arquitectura, JSON/CSV, prueba `curl`, nota plan Spark/Blaze y puente UART) |
| `tests/functions/boardApi.test.js` | Create | Suite Vitest completa del handler HTTP y slug de tableros |

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Unit (Functions) | `GET` JSON live (< 384B), `?format=csv` (< 80B), `idle`, reloj en marcha, `OPTIONS 204`, `POST 405`, `Cache-Control: no-store` | Vitest en `tests/functions/boardApi.test.js` con mocks de `req`/`res` |
| Unit (Frontend) | Normalización de slug `createPhysicalBoard` + paridad exacta con `src/core/arduino.js` | Vitest |
| Build | `npm run build` frontend + `node --check functions/index.js` | CLI verification |

## Migration / Rollout

No migration required. Despliegue de `functions` se realiza con `firebase deploy --only functions` (requiere plan Blaze en `riesgo-25071`) y `firebase deploy --only hosting` para activar el rewrite `/api/board/**`.

## Open Questions

Ninguna — contrato JSON/CSV, Node 22 Gen2 y diseño del panel Admin ya están definidos y confirmados.
