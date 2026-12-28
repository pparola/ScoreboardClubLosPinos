# Guía de Integración — Tablero Electrónico LED (Arduino / ESP32 / ESP8266)

Esta guía explica cómo conectar un tablero físico de cancha a la API en vivo de **Scoreboard Club Los Pinos** sin necesidad de reprogramar el microcontrolador antes de cada partido.

---

## 1. Arquitectura de Tablero Fijo (`boards/{boardId}`)

Cada tablero físico tiene un **ID permanente** (por ejemplo `cancha-principal` o `cancha-hockey`).

- El microcontrolador consulta siempre la misma URL:
  - **JSON compacto (< 384 bytes):** `GET https://lospinos-vivo.web.app/api/board/cancha-principal`
  - **CSV compacto (< 80 bytes):** `GET https://lospinos-vivo.web.app/api/board/cancha-principal?format=csv`
- Desde **`/admin`**, un Administrador elige en 1 clic qué partido está jugando en esa cancha (o pasa el tablero a **Modo espera / `idle`** cuando termina la jornada).

---

## 2. Contrato de Respuesta

### Formato JSON (`GET /api/board/cancha-principal`)

```json
{
  "board": "cancha-principal",
  "active": true,
  "sport": "rugby",
  "category": "Primera",
  "status": "live",
  "period": "1T",
  "homeName": "LOS PINOS",
  "awayName": "SAN MARCOS",
  "homeScore": 14,
  "awayScore": 7,
  "clockSec": 1385,
  "clockDisplay": "23:05",
  "clockRunning": true,
  "homeYellow": 1,
  "awayYellow": 0,
  "homeRed": 0,
  "awayRed": 0,
  "seq": 18,
  "serverTs": 1798468800
}
```

- Cuando no hay partido asignado (`idle`), devuelve igualmente **HTTP `200`** con `"active": false`, `"status": "idle"` y puntajes en `0` para que el firmware nunca falle al parsear.
- Headers garantizados: `Cache-Control: no-store, no-cache, must-revalidate` y `Access-Control-Allow-Origin: *`.

### Formato CSV (`GET /api/board/cancha-principal?format=csv`)

Ideal para microcontroladores con RAM muy limitada o puente serial directo:

```text
1|rugby|1T|LOS PINOS|14|SAN MARCOS|7|23:05|1|18
```

Orden de columnas:
`active | sport | period | homeName | homeScore | awayName | awayScore | clockDisplay | clockRunning | seq`

---

## 3. Hardware Recomendado

| Opción | Placa | Ventaja |
|---|---|---|
| **Directo HTTPS (Recomendado)** | **ESP32** o **ESP8266 (NodeMCU / Wemos D1)** | Se conecta directo por WiFi + HTTPS a `/api/board/:boardId` usando [ARDUINO_ESP32_SKETCH.ino](./ARDUINO_ESP32_SKETCH.ino). |
| **Puente WiFi → Arduino clásico** | **ESP32/ESP8266** + **Arduino Uno / Nano / Mega** | El ESP consulta HTTPS y reenvía la línea `LED|...` por `Serial` (`TX → RX`, 115200 baudios) al Arduino que maneja los módulos LED P10 / 7 segmentos. |

---

## 4. Prueba Rápida con `curl` / PowerShell

Una vez desplegadas las Functions y Hosting:

```powershell
# JSON en vivo
Invoke-RestMethod "https://lospinos-vivo.web.app/api/board/cancha-principal"

# CSV compacto
Invoke-WebRequest "https://lospinos-vivo.web.app/api/board/cancha-principal?format=csv" | Select-Object -ExpandProperty Content
```

---

## 5. Despliegue en Firebase (Nota Spark vs Blaze)

- La función `boardApi` en `functions/` corre en **Node.js 22 (Cloud Functions Gen2)** y se despliega con:
  ```bash
  cd functions && npm install
  firebase deploy --only functions
  firebase deploy --only hosting
  ```
- Cloud Functions Gen2 requiere tener activo el plan **Blaze (pay-as-you-go)** en Firebase (incluye **2.000.000 de invocaciones gratuitas por mes**, más que suficiente para un club).
- Si un club necesita operar en plan **Spark 100% gratuito sin tarjeta**, puede habilitar **Firebase Realtime Database** y reflejar el JSON plano en `/boards/{boardId}.json` para que el ESP32 lo lea directamente sin Cloud Functions.
