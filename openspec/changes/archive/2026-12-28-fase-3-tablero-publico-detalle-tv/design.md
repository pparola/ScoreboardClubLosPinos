# Design: Fase 3 — Tablero Público, Detalle de Partido y Modo TV

## Technical Approach

Implementar `src/core/publicFeed.js` (funciones puras de filtrado, agrupación, ordenamiento y selección/rotación de TV) para que el 100% de la lógica pública quede probada en Vitest. Construir `MatchCard.vue` y las 3 vistas (`PublicBoardView.vue`, `MatchDetailView.vue`, `TvModeView.vue`) reutilizando `matchesStore`, `ClockTicker`, `AppTopBar` y `src/core/whatsapp.js`, y pasar las rutas en `src/router/index.js` a lazy imports (`() => import(...)`) con `manualChunks` opcional para eliminar el warning de bundle > 500 kB.

## Architecture Decisions

| Decision | Options Considered | Tradeoff | Chosen |
|---|---|---|---|
| **Agrupación y filtros públicos** | 1) Queries múltiples en Firestore · 2) Una sola suscripción `matchesStore.startMatchesFeed()` + filtrado puro en `src/core/publicFeed.js` | Opción 2 evita índices compuestos extra, responde instantáneamente al cambiar filtros y es 100% testeable | **Suscripción única + `src/core/publicFeed.js`** |
| **Rotación automática Modo TV** | 1) Fijo siempre · 2) Rotación cada 15 s entre partidos `live`/`break` con botón `⏸ Pausar / Fijar` y soporte `/tv/:id` | Permite dejar la TV del quincho sola todo el sábado o clavarla en Primera con un clic | **Rotación 15 s con pausa/fijar + `/tv/:id`** |
| **Reducción de tamaño del chunk principal** | 1) Imports estáticos · 2) Lazy route imports + `manualChunks` separando `firebase` en `vite.config.js` | Reduce carga inicial del tablero público móvil y elimina el warning > 500 kB | **Lazy routes + chunk `firebase` separado** |

## Data Flow

```text
  Firestore (matches + events onSnapshot)
          │
          ▼
    matchesStore ──▶ src/core/publicFeed.js (group / filter / TV rotation)
          │
          ├──▶ PublicBoardView (/) ──▶ MatchCard ──▶ /partido/:id
          ├──▶ MatchDetailView (/partido/:id) ──▶ WhatsApp share
          └──▶ TvModeView (/tv, /tv/:id) ──▶ Fullscreen + bottom ticker
```

## File Changes

| File | Action | Description |
|---|---|---|
| `src/core/publicFeed.js` | Create | `filterPublicMatches`, `groupMatchesByStatus`, `getAvailableCategories`, `pickTvMatches`, `getNextTvMatchId` |
| `src/components/MatchCard.vue` | Create | Card responsive con badges deporte/localía, pulso EN VIVO, `ClockTicker`, marcador y footer sede |
| `src/views/PublicBoardView.vue` | Create | Tablero público `/` con chips de deporte, localía, categoría, acceso a Modo TV y reset de filtros |
| `src/views/MatchDetailView.vue` | Create | Detalle `/partido/:id` con marcador grande, desglose Rugby/Hockey, timeline y botón WhatsApp |
| `src/views/TvModeView.vue` | Create | Pantalla fullscreen `/tv` y `/tv/:id` de alto contraste, rotación 15 s pausable y zócalo inferior |
| `src/router/index.js` | Modify | Conectar las 3 vistas reales con lazy imports `() => import(...)` |
| `vite.config.js` | Modify | Agregar `build.rollupOptions.output.manualChunks` para separar `firebase` y `vue-vendor` |
| `tests/core/publicFeed.test.js` | Create | Tests unitarios cubriendo todos los escenarios de `public-board-tv/spec.md` |

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Unit (Core) | Agrupación En Vivo/Próximos/Finalizados, filtros deporte/localía/categoría, estado vacío, timeline jugador optativo, rotación TV y fallback idle | Vitest en `tests/core/publicFeed.test.js` + `tests/core/whatsapp.test.js` |
| Build | Bundle dividido + PWA SW sin errores | `npm run build` |

## Migration / Rollout

No migration required.

## Open Questions

Ninguna — todas las definiciones técnicas y de negocio están resueltas y validadas en `DOCS/wireframes.html` y `DOCS/PLAN_SCOREBOARD_LOS_PINOS.md`.
