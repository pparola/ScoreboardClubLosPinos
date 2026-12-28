# Proposal: Fase 3 — Tablero Público, Detalle de Partido y Modo TV

## Intent

Implementar las tres vistas públicas en tiempo real (sin login) que reemplazan los placeholders actuales para que socios, familias, hinchas y las pantallas del quincho/club sigan en vivo todos los partidos de Rugby y Hockey de Club Los Pinos (Local y Visitante).

## Scope

### In Scope
- **Tablero Público (`/`)**: vista mobile-first con suscripción `onSnapshot`, contador de partidos **EN VIVO**, secciones agrupadas (**En Vivo ahora**, **Próximos hoy**, **Finalizados**), filtros por deporte (`Todos` / `Rugby` / `Hockey`), condición (`Todos` / `Local` / `Visitante`) y categoría, resaltando siempre a Club Los Pinos en verde pino en el lado correcto.
- **Detalle de Partido (`/partido/:id`)**: marcador grande en vivo con reloj sincronizado (`ClockTicker`, 0 writes/s), desglose por deporte (Rugby: Tries/Conv/Pen/Drop + Amarillas/Rojas; Hockey: parciales `Q1`–`Q4` + Verde/Amarilla/Roja), timeline minuto a minuto (mostrando jugador si fue cargado) y botón **Compartir resultado por WhatsApp** (`formatMatchShareText` + `buildWhatsAppShareUrl`).
- **Modo TV / Quincho (`/tv` y `/tv/:id`)**: pantalla 16:9 fullscreen de alto contraste sin menús de navegación, fija en un partido (`/tv/:id`) o rotando automáticamente los partidos en vivo (con toggle pausa/fijar), reloj grande y zócalo inferior con el resto de la jornada.
- **Code-splitting de rutas en `src/router/index.js`**: lazy loading (`() => import(...)`) de vistas para reducir el tamaño del bundle inicial (resolviendo el warning > 500 kB de Fase 2).

### Out of Scope
- Endpoint HTTP Cloud Function `/api/board/:boardId` y sketch ESP32/ESP8266 → **Fase 4**.
- Despliegue a Firebase Hosting / Firestore Rules → **Fase 5** (cuando el usuario lo indique).

## Approach

Reutilizar `matchesStore` (`onSnapshot`), `ClockTicker`, `AppTopBar` y el motor puro `src/core/` (`clock.js`, `whatsapp.js`, `catalog.js`). Extraer helpers puros de filtrado, ordenamiento y rotación TV en `src/core/publicFeed.js` para probar 100% de la lógica pública con Vitest.

## Affected Areas

| Area | Impact | Description |
|---|---|---|
| `src/core/publicFeed.js` | New | Agrupación En Vivo / Próximos / Finalizados, filtros deporte/localía/categoría y rotación TV |
| `src/components/MatchCard.vue` | New | Tarjeta reutilizable de partido (badges deporte, Local/Visitante, pulso EN VIVO, `ClockTicker`) |
| `src/views/PublicBoardView.vue` | New | Home público `/` con filtros y estado vacío claro |
| `src/views/MatchDetailView.vue` | New | Detalle `/partido/:id` con desglose, timeline y WhatsApp 1 toque |
| `src/views/TvModeView.vue` | New | Vista fullscreen `/tv` y `/tv/:id` con zócalo de otros partidos y rotación opcional |
| `src/router/index.js` | Modified | Conectar vistas reales y aplicar lazy-loading de rutas |
| `tests/core/publicFeed.test.js` | New | Suite unitaria cubriendo filtros, orden, detalle y rotación TV |

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Pantalla TV quede vacía cuando no hay partidos en vivo | Med | Mostrar último partido finalizado o modo espera institucional "Club Los Pinos · Próxima Jornada" con ticker |
| Lecturas repetidas al alternar `/` y `/partido/:id` | Low | Reutilizar suscripción compartida de `matchesStore` |

## Rollback Plan

Revertir `src/router/index.js` a `PlaceholderView` para `/`, `/partido/:id` y `/tv/:id?` y eliminar las 3 vistas + `MatchCard.vue` + `publicFeed.js`.

## Dependencies

- Fase 2 archivada (`matchesStore`, `ClockTicker`, `AppTopBar`, `src/core/whatsapp.js`).

## Success Criteria

- [ ] `/` muestra partidos en vivo, próximos y finalizados sin exigir login, filtrables por deporte, condición y categoría.
- [ ] `/partido/:id` muestra marcador, reloj sincronizado, desglose, timeline (con jugador optativo) y link WhatsApp correcto.
- [ ] `/tv` y `/tv/:id` muestran pantalla 16:9 de alto contraste con zócalo inferior y rotación automática/manual.
- [ ] `npm run test` y `npm run build` pasan sin errores ni warnings de chunk > 500 kB innecesarios.
