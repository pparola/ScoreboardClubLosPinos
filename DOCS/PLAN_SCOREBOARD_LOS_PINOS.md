# Plan de Proyecto: Scoreboard en Vivo — Club Los Pinos (Rugby & Hockey)

> **Estado:** Plan definido y aprobado en alcance funcional. Listo para ejecutar **Fase 0**.

Aplicación web **PWA en tiempo real** (Vue 3 + Vite + Firebase) para seguir y operar en vivo los resultados de todos los partidos del **Club Los Pinos** (Rugby y Hockey, de **Local** o **Visitante**), optimizada para celulares en cancha, hinchas/familias y pantallas en el club.

---

## 1. Decisiones Confirmadas

| Eje                            | Definición aprobada                                                                                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stack Frontend**       | **Vue 3 + Vite + Pinia + Vue Router + PWA + Vitest** (alineado a `carnetClubLosPinos`).                                                                                                         |
| **Backend / Realtime**   | **Firebase Firestore** (`onSnapshot`, usando `VITE_FIREBASE_DATABASE_ID` del `.env`), **Firebase Auth** y **Firebase Hosting** (`dist/` → `https://lospinos-vivo.web.app`, proyecto `riesgo-25071`). |
| **Operación en cancha** | **Usuarios fijos por rol** (`Admin`, `Operador Rugby`, `Operador Hockey`, `Operador General` con login Email/Password) **+ PIN temporal por partido** (6 dígitos con vencimiento y revocación inmediata) para delegar la carga rápida a un manager/padre sin crear cuenta. |
| **Jugador / Dorsal**     | **Optativo:** carga en 1 toque sin bloqueos; campo opcional para ingresar/editar autor del tanto o tarjeta si se conoce.                                                                          |
| **Categorías Rugby**    | **Sin infantiles (M15 en adelante):** `M15`, `M16`, `M17`, `M19`, `Preintermedia B`, `Preintermedia A`, `Intermedia`, `Primera`, `Veteranos`.                                   |
| **Categorías Hockey**   | **Todas:** `Décima`, `Novena`, `Octava`, `Séptima`, `Sexta`, `Quinta`, `Intermedia`, `Primera`, `Cuarta`, `Mamis`.                                                          |
| **Local / Visitante**    | Todos los partidos registran `clubSide: "home"                                                                                                                                                          |

---

## 2. Vistas y Flujos Principales

| Vista                               | Ruta                              | Audiencia                                    | Funcionalidad clave                                                                                                                                                                                                                                                  |
| ----------------------------------- | --------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tablero Público**          | `/`                             | Socios, familias e hinchas (sin login)       | Secciones **En Vivo**, **Jornada de Hoy** y **Finalizados**, con filtros por deporte (`Todos`/`Rugby`/`Hockey`), categoría y `Local`/`Visitante`.                                                                                       |
| **Detalle de Partido**        | `/partido/:id`                  | Público general                             | Marcador en tiempo real, reloj/período sincronizado, timeline minuto a minuto (tantos, tarjetas, parciales) y botón **Compartir resultado por WhatsApp**.                                                                                                    |
| **Modo TV / Quincho**         | `/tv` y `/tv/:id`             | Pantalla en el club / streaming              | Vista fullscreen de alto contraste sin menús, fija en un partido principal o rotando automáticamente los encuentros en vivo.                                                                                                                                       |
| **Login / Acceso** | `/login` | Staff e invitados con PIN | Ingreso dual: **Cuenta del Club** (Email/Password para Admins y Operadores Fijos) o **PIN Temporal de 6 dígitos** por partido (sin crear cuenta). |
| **Consola Operador**          | `/operador` y `/operador/:id` | Admin, Operador Fijo o invitado con **PIN temporal**  | Acceso directo por cuenta o PIN de 6 dígitos. Botonera táctil gigante adaptada al deporte, reloj `Play/Pausa/-1m/+1m/Período`, desglose de tantos/tarjetas, campo jugador **optativo** (editable post-carga) y **Deshacer último evento**. |
| **Administración / Fixture** | `/admin`                        | Administradores (login Email/Password)       | Carga rápida de la jornada (partido individual o lote de categorías vs. mismo rival), generación/copia/WhatsApp del **PIN temporal**, revocación de PIN, **asignación de partido al Tablero Electrónico (Arduino)** y catálogo de clubes rivales. |
| **Administrar Usuarios** | `/admin/usuarios` | Solo Administradores | Alta/invitación de cuentas (`Admin`, `Op. Rugby`, `Op. Hockey`, `Op. General`), alcance por deporte/categorías, cambio de rol, suspensión/reactivación y envío de restablecimiento de clave (con protección para no dejar el sistema sin Admin activo). |
| **API Tablero Electrónico**  | `/api/board/:boardId`           | Hardware **Arduino / ESP32 / ESP8266** | Endpoint liviano que entrega JSON plano (< 250 bytes) o texto CSV con marcador, reloj calculado (`MM:SS`), período y tarjetas del partido asignado a esa cancha.                                                                                                  |

---

## 3. Reglas Deportivas

### Rugby (`M15` en adelante)

- **Períodos:** `1T` → `ET` (Entretiempo) → `2T` → `FIN` (duración sugerida editable: `40 min` Plantel Superior, `35 min` M17–M19, `30 min` M15–M16, `30 min` Veteranos).
- **Anotaciones (1 toque + jugador optativo):**
  - `Try (+5)`, `Conversión (+2)`, `Penal (+3)`, `Drop (+3)`, `Try Penal (+7)`.
- **Disciplina:** `Tarjeta Amarilla (10')` y `Tarjeta Roja`.

### Hockey (todas las categorías)

- **Períodos:** `Q1` → `Q2` → `ET` → `Q3` → `Q4` → (`SO` Shoot-out opcional) → `FIN` (duración estándar editable: `15 min` por cuarto; `10–12 min` en menores si aplica).
- **Anotaciones (1 toque + jugadora/jugador optativo):**
  - `Gol de Jugada (+1)`, `Gol de Córner Corto (+1)`, `Gol de Penal (+1)`.
- **Disciplina:** `Tarjeta Verde (2')`, `Tarjeta Amarilla (5'/10')` y `Tarjeta Roja`.

---

## 4. Arquitectura de Datos y Seguridad (`Firestore`)

### Reloj sincronizado sin costo extra de escrituras

En lugar de actualizar Firestore cada segundo, el partido guarda:

- `clockRunning: boolean`
- `clockStartedAt: Timestamp | null`
- `clockAccumulatedSec: number`

Cada cliente (celulares y TV) calcula localmente el cronómetro en vivo a partir de esos 3 valores (`0` escrituras mientras corre el reloj).

### Seguridad del PIN Temporal (sin exponerlo al público)

1. **`matches/{matchId}`** (`allow read: if true`): datos públicos del partido; **jamás contiene el PIN**.
2. **`match_pins/{matchId}`** (`allow read, write: if isAdmin()`): almacena `{ pin: "123456", active: true, expiresAt: Timestamp }` — **inaccesible para lectura pública**.
3. **`match_sessions/{matchId}_{uid}`** (`allow read: if isAdmin() || request.auth.uid == uid`):
   - Cuando un planillero invitado ingresa el PIN en `/operador/:id`, la app autentica silenciosamente con **Firebase Anonymous Auth** (`signInAnonymously()`) y crea su documento en `match_sessions/{matchId}_{uid}`.
   - **Firestore Rules valida en servidor** que `match_pins/{matchId}` exista, esté `active == true`, no haya expirado (`request.time < expiresAt`) y coincida exactamente con el PIN ingresado.
4. Las escrituras de marcador/reloj/eventos en `matches/{matchId}` y `matches/{matchId}/events/{eventId}` permiten acceso a `isAdmin()` **o** a un `uid` con sesión activa en `match_sessions/{matchId}_{uid}` siempre que `match_pins/{matchId}.active == true` y vigente (si el admin revoca el PIN, el acceso se corta al instante).

### Colecciones Firestore

```text
matches/{matchId}
  ├── sport: "rugby" | "hockey"
  ├── category: string              // M15..Primera/Veteranos | Décima..Primera/Cuarta/Mamis
  ├── clubSide: "home" | "away"     // Local o Visitante para Club Los Pinos
  ├── homeTeam: string
  ├── awayTeam: string
  ├── rivalColor?: string
  ├── venue: string
  ├── tournament?: string
  ├── scheduledAt: Timestamp
  ├── status: "scheduled" | "live" | "break" | "finished"
  ├── period: string                // 1T, ET, 2T | Q1, Q2, ET, Q3, Q4, SO
  ├── periodDurationMin: number
  ├── clockRunning: boolean
  ├── clockStartedAt: Timestamp | null
  ├── clockAccumulatedSec: number
  ├── homeScore: number
  ├── awayScore: number
  ├── breakdown: { ... }            // Tries/Conv/Pen/Drop o parciales por cuarto + tarjetas
  └── updatedAt: Timestamp

matches/{matchId}/events/{eventId}
  ├── type: string                  // try, conversion, penalty, drop-goal, penalty-try, goal, corner-goal, penalty-stroke, green-card, yellow-card, red-card, period-start, period-end, full-time
  ├── side: "home" | "away" | "match"
  ├── points: number
  ├── minute: string
  ├── period: string
  ├── playerName?: string           // Optativo
  └── timestamp: Timestamp

match_pins/{matchId}                // Solo Admin: { pin, active, expiresAt, createdBy }
match_sessions/{matchId}_{uid}      // Sesiones validadas por PIN temporal (Anonymous Auth)
boards/{boardId}                    // Tableros físicos (ej. "cancha-principal", "hockey-1") -> { name, activeMatchId, mode, updatedAt }
rivals/{rivalId}                    // Catálogo de clubes rivales (nombre, siglas, color)
users/{uid}                         // Usuarios del staff: { name, email, role: "admin"|"op_rugby"|"op_hockey"|"op_general", scope, active, updatedAt }
admins/{uid}                        // Administradores del sistema (respaldo rápido para reglas)
```

---

## 4.5 Integración con Tablero Electrónico (Arduino / ESP32 / ESP8266)

Para que el hardware físico nunca requiera reprogramarse en cada partido, el sistema incorpora el concepto de **Tablero/Cancha fija (`boards/{boardId}`)** administrable desde `/admin`:

1. **Asignación desde `/admin`:** el administrador vincula el partido en curso a un tablero físico (ej. `cancha-principal` o `cancha-hockey`) con un clic, o lo pasa a modo `idle` (muestra hora/escudo cuando no hay partido).
2. **Endpoint liviano para microcontroladores:**
   - `GET /api/board/{boardId}` *(Cloud Function HTTP con rewrite en `firebase.json`; opcional `?format=csv` para Arduinos con RAM muy reducida)*
   - **Alternativa sin Cloud Functions / tiempo real push:** espejo JSON plano en Firebase Realtime Database (`/boards/{boardId}.json`), consumible por HTTP GET o **Server-Sent Events (`SSE`)** desde ESP32/ESP8266 con latencia < 200 ms.
3. **Contrato JSON plano (< 250 bytes, optimizado para `ArduinoJson`):**
   ```json
   {
     "board": "cancha-principal",
     "active": true,
     "sport": "rugby",
     "category": "Primera",
     "status": "live",
     "period": "1T",
     "homeName": "LOS PINOS",
     "awayName": "RIVAL",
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

   - `clockDisplay` permite imprimir directo en displays LED / 7 segmentos.
   - `clockSec` + `clockRunning` permite que el Arduino continúe contando localmente ante microcortes de WiFi y resincronice en el siguiente poll.
   - `seq` evita refrescos innecesarios en los LEDs si no hubo cambios.
   - **Nota de hardware:** ESP32/ESP8266 consumen HTTPS directamente (`WiFiClientSecure`); si el tablero usa un Arduino AVR clásico (Uno/Nano/Mega), un ESP8266/ESP32 actúa como puente WiFi → Serial (`UART`) hacia el Arduino.

---

## 5. Roadmap de Implementación

### Fase 0 — Base del Proyecto e Infraestructura

- [x] Inicializar Git + `.gitignore` (excluyendo `.env`, `node_modules/`, `dist/`).
- [x] Crear scaffold **Vue 3 + Vite + Pinia + Vue Router + PWA + Vitest**.
- [x] Configurar cliente Firebase desde `.env` (respetando `VITE_FIREBASE_DATABASE_ID`) y `firebase.json` con rewrite SPA (`** -> /index.html`, sitio `lospinos-vivo.web.app`).
- [x] Actualizar `firestore.rules` con soporte multi-deporte (`rugby`/`hockey`), reloj sincronizado, `users`, `rivals`, `boards`, `match_pins` y `match_sessions`.

### Fase 1 — Motor Deportivo y Tests Unitarios (Core Puro)

- [x] Catálogo oficial de categorías (Rugby M15+ y Hockey completo), períodos y tipos de anotación/tarjetas.
- [x] Cálculo puro de reloj sincronizado, puntuación acumulada, desglose por período/tipo y **Deshacer último evento**.
- [x] Generador de PIN temporal (6 dígitos), serializador Arduino JSON/CSV y formateador de resumen para compartir por **WhatsApp** (tanto resultado como invitación con link + PIN para operador).
- [x] Suite completa de tests unitarios con **Vitest** (`17/17` PASS).

### Fase 2 — Panel Admin (`/admin`), Usuarios (`/admin/usuarios`) y Consola Operador (`/operador`)

- [x] Login dual (`/login`: Cuenta del Club Email/Password + PIN Temporal 6 dígitos con Anonymous Auth) + instructivo de 2 pasos para primer Admin ([PRIMER_ADMIN_FIREBASE.md](./PRIMER_ADMIN_FIREBASE.md)).
- [x] Creación rápida de partidos (Local/Visitante, deporte, categoría, rival, hora, cancha), carga en lote de jornada, catálogo de rivales y asignación de tablero físico LED Arduino.
- [x] Generación (vigencia 6 hs), copia, envío por WhatsApp y revocación del **PIN temporal** por partido + gestión de staff en `/admin/usuarios`.
- [x] Consola `/operador` y `/operador/:id` con acceso por rol o PIN: botonera táctil gigante según deporte, campo jugador **optativo** editable post-carga, reloj en vivo (`-1m/-10s/+10s/+1m`), cambio de período y **Deshacer** atómico.

### Fase 3 — Tablero Público (`/`), Detalle (`/partido/:id`) y Modo TV (`/tv`)

- [x] Home público en vivo con `onSnapshot`, pulso `EN VIVO`, filtros por deporte/categoría/localía y vista destacada de Club Los Pinos.
- [x] Detalle de partido con timeline minuto a minuto, parciales y compartir resultado por WhatsApp.
- [x] Modo TV fullscreen (`/tv` y `/tv/:id`) de alto contraste con rotación automática opcional (15 s pausable) y zócalo de otros partidos.

### Fase 4 — API para Tablero Electrónico (Arduino / ESP32)

- [x] Colección `boards/{boardId}` y selector en `/admin` para crear tableros físicos, asignar/quitar el partido activo, copiar la URL y probar la API.
- [x] Endpoint `GET /api/board/:boardId` (JSON plano `< 384B` + `?format=csv` `< 80B`, `Cache-Control: no-store`, CORS y modo `idle` seguro) vía Cloud Function Gen2 Node 22 (`functions/`) + rewrite en `firebase.json`.
- [x] Sketch de ejemplo documentado en [ARDUINO_ESP32_SKETCH.ino](./ARDUINO_ESP32_SKETCH.ino) + [GUIA_TABLERO_ARDUINO.md](./GUIA_TABLERO_ARDUINO.md) + suite Vitest (`36/36` PASS).

### Fase 5 — Verificación y Despliegue

- [x] `npm run test` (`36/36` PASS) + `npm run build` sin errores ni warnings.
- [x] Desplegar `firestore:rules`, Cloud Function `boardApi` (Node 22 Gen2) y Hosting (`https://lospinos-vivo.web.app`) con verificación real `HTTP 200` de `/`, `/login`, `/api/board/cancha-principal` (JSON) y `?format=csv`.
- [ ] Prueba final en cancha con 2 dispositivos simultáneos (operador con PIN + espectador) y lectura desde ESP32/Arduino.
