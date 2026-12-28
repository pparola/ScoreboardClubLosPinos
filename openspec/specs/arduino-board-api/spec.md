# Arduino Electronic Board API Specification

## Purpose

Define the lightweight HTTP API (`GET /api/board/:boardId`), Admin board management enhancements, and ESP32/Arduino reference firmware for Club Los Pinos physical LED scoreboards.

## Requirements

### Requirement: Lightweight Board JSON & CSV Endpoint

The system MUST expose `GET /api/board/:boardId` via Firebase Cloud Functions (Node 22 Gen2) with Hosting rewrite `/api/board/**`. Responses MUST include `Cache-Control: no-store` and permissive read-only CORS headers (`Access-Control-Allow-Origin: *`).

#### Scenario: Live match returns flat JSON under 384 bytes
- GIVEN board `cancha-principal` is linked to an active live Rugby match with `clockRunning: true`
- WHEN an ESP32 requests `GET /api/board/cancha-principal`
- THEN the endpoint SHALL return HTTP `200`, `Content-Type: application/json`, a flat JSON object (< 384 bytes) containing `board`, `active: true`, `sport`, `category`, `status`, `period`, `homeName`, `awayName`, `homeScore`, `awayScore`, `clockSec` (computed at server request time), `clockDisplay` (`MM:SS`), `clockRunning`, card counts, `seq`, and `serverTs`

#### Scenario: Compact CSV mode for low-RAM microcontrollers
- GIVEN board `cancha-principal` is linked to a live match
- WHEN a client requests `GET /api/board/cancha-principal?format=csv`
- THEN the endpoint SHALL return HTTP `200`, `Content-Type: text/plain; charset=utf-8`, and a pipe-delimited string (< 80 bytes): `active|sport|period|homeName|homeScore|awayName|awayScore|clockDisplay|clockRunning|seq`

#### Scenario: Idle or unassigned board returns safe standby payload
- GIVEN board `cancha-hockey` has empty `activeMatchId`, points to a deleted match, or does not exist yet
- WHEN a client requests `GET /api/board/cancha-hockey`
- THEN the endpoint MUST return HTTP `200` with `active: false`, `status: "idle"`, `homeName: "LOS PINOS"`, scores `0`, and `clockDisplay: "00:00"` so the microcontroller never crashes

#### Scenario: Non-GET method handling
- GIVEN a client sends `OPTIONS` or `POST` to `/api/board/cancha-principal`
- WHEN the handler processes the request
- THEN `OPTIONS` SHALL return HTTP `204` with CORS headers and `POST` MUST return HTTP `405`

### Requirement: Admin Physical Board Management & Endpoint Tools

Administrators on `/admin` MUST be able to create additional fixed physical boards (`boards/{boardId}`), copy the live API URL (JSON or CSV) in 1 click, and test the endpoint response inline.

#### Scenario: Create a new physical board
- GIVEN an Admin on `/admin` enters board name `Cancha 2 Rugby`
- WHEN submitting the new board form
- THEN the system SHALL normalize the slug (`cancha-2-rugby`), persist `boards/cancha-2-rugby` in `idle` mode, and select it immediately in the Arduino panel

#### Scenario: Copy endpoint URL
- GIVEN an Admin viewing board `cancha-principal` in JSON or CSV mode
- WHEN clicking "Copiar URL API"
- THEN the system SHALL copy `https://lospinos-vivo.web.app/api/board/cancha-principal` (with `?format=csv` if CSV is active) and show inline confirmation

### Requirement: Reference ESP32 / Arduino Firmware & Guide

The repository MUST include a compilable reference sketch (`DOCS/ARDUINO_ESP32_SKETCH.ino`) using `ArduinoJson` with `seq`-based redraw gating, local offline clock ticking when WiFi drops, optional UART forwarding for Arduino Uno/Mega, and a setup guide (`DOCS/GUIA_TABLERO_ARDUINO.md`).

#### Scenario: Hardware developer configures a new board
- GIVEN a developer reads `DOCS/GUIA_TABLERO_ARDUINO.md` and `DOCS/ARDUINO_ESP32_SKETCH.ino`
- WHEN updating WiFi credentials and `BOARD_ID`
- THEN all JSON keys, polling interval, `seq` change detection, and `curl` verification steps MUST match the deployed `/api/board/:boardId` contract
