# Proposal: Fase 4 — API para Tablero Electrónico LED (Arduino / ESP32)

## Intent

Exponer el estado en vivo de cada cancha física (`boards/{boardId}`) a través de una API HTTP ultracompacta para que un tablero electrónico basado en **ESP32 / ESP8266 / Arduino** muestre automáticamente marcador, reloj sincronizado, período y tarjetas sin reprogramar el hardware en cada partido.

## Scope

### In Scope
- **Backend HTTP (`functions/` — Node 22 Gen2):** función `boardApi` expuesta vía rewrite en `firebase.json` en `GET /api/board/:boardId` (JSON plano `< 384 bytes`) y `GET /api/board/:boardId?format=csv` (`< 80 bytes`, separado por `|`), calculando `clockSec` y `clockDisplay` en el servidor con `Cache-Control: no-store`.
- **Fallback / Modo Espera (`idle`):** respuesta válida `active: false` cuando el tablero no tiene partido asignado o el partido finalizó, evitando errores de parseo en el microcontrolador.
- **Mejora en `/admin` (`AdminView.vue`):** mostrar URL final copiable (`https://lospinos-vivo.web.app/api/board/:boardId`), botón para crear/administrar nuevos IDs de tableros físicos y botón de prueba en vivo contra el endpoint.
- **Firmware de referencia y guía (`DOCS/`):** sketch documentado `DOCS/ARDUINO_ESP32_SKETCH.ino` (ESP32/ESP8266 con `ArduinoJson`, detección de cambios por `seq`, reloj autónomo ante microcortes WiFi y salida UART opcional para Arduino Uno/Mega) + `DOCS/GUIA_TABLERO_ARDUINO.md`.
- **Tests unitarios:** cobertura Vitest del handler HTTP (JSON live, CSV, idle, `seq`, reloj en marcha y CORS).

### Out of Scope
- Controladores de hardware específicos de tiras LED / matrices HUB75 / 7 segmentos (el sketch entrega callbacks claros `renderScoreboard(...)` listos para conectar cualquier driver LED).
- Despliegue automático a producción (se ejecutará en Fase 5 o cuando el usuario apruebe).

## Approach

Crear `functions/` en Node.js 22 (mismo estándar verificado que `CredencialVirtualWeb`) con lógica pura compartida para construir el payload desde Firestore (`boards/{boardId}` + `matches/{activeMatchId}`), cablear el rewrite `/api/board/**` en `firebase.json`, mejorar la tarjeta Arduino en `AdminView.vue` y entregar el sketch listo para placas ESP32/ESP8266.

## Affected Areas

| Area | Impact | Description |
|---|---|---|
| `functions/` | New | Cloud Function Gen2 (`boardApi`) en Node 22 + handler testeable puro |
| `firebase.json` | Modified | Agregar bloque `functions` y rewrite `/api/board/**` → `boardApi` (antes de `**`) |
| `src/views/AdminView.vue` | Modified | URL copiable del endpoint, alta de tablero físico y botón probar API |
| `DOCS/ARDUINO_ESP32_SKETCH.ino` | New | Sketch completo ESP32/ESP8266 (`ArduinoJson` + reloj local + puente UART) |
| `DOCS/GUIA_TABLERO_ARDUINO.md` | New | Guía de cableado lógico, formatos JSON/CSV y prueba con `curl` |
| `tests/functions/boardApi.test.js` | New | Tests unitarios del handler HTTP (`json`, `csv`, `idle`, `clockRunning`, CORS) |

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Proyecto `riesgo-25071` en plan Spark (Cloud Functions requiere Blaze) | Med | Confirmar plan en Design; como alternativa sin Blaze se puede habilitar espejo JSON plano en Realtime Database (`/boards/{boardId}.json`) |
| Microcortes de WiFi en cancha | Med | Incluir `clockSec`, `clockRunning` y `seq` para que el ESP32 siga contando localmente y solo refresque LEDs cuando cambie `seq` |

## Rollback Plan

Eliminar `functions/`, revertir el rewrite `/api/board/**` en `firebase.json` y restaurar `AdminView.vue` vía Git sin afectar Firestore ni Hosting.

## Dependencies

- Fase 3 archivada (`boards/{boardId}` y `src/core/arduino.js` ya implementados).
- Para desplegar Cloud Functions Gen2 se requiere plan **Blaze** en `riesgo-25071` (con capa gratuita de 2M invocaciones/mes).

## Success Criteria

- [ ] `GET /api/board/:boardId` devuelve JSON plano `< 384B` con reloj exacto y `?format=csv` devuelve texto `< 80B`.
- [ ] Un tablero sin partido asignado devuelve payload `idle` (`active: false`) con HTTP `200`.
- [ ] `AdminView.vue` permite copiar la URL del tablero y dar de alta tableros físicos adicionales.
- [ ] `DOCS/ARDUINO_ESP32_SKETCH.ino` y `DOCS/GUIA_TABLERO_ARDUINO.md` documentan el consumo completo desde ESP32/Arduino.
- [ ] `npm run test` y `npm run build` pasan sin errores.
