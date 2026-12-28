# Design: Fase 2 — Login, Administración, Usuarios y Consola Operador

## Technical Approach

Implementar una capa limpia `src/services/` (Firebase Auth + Firestore) + `src/stores/` (Pinia reactivo) encima del motor puro existente `src/core/`. Las vistas siguen estrictamente el diseño visual verde pino de `DOCS/wireframes.html` y aplican `ux-ui-laws` (botones táctiles grandes, validación explícita con bloqueo, estado de carga/error visible y cero decoración genérica).

## Architecture Decisions

| Decision | Options Considered | Tradeoff | Chosen |
|---|---|---|---|
| **Alta de usuarios sin cerrar sesión del Admin** | 1) Cloud Function Admin SDK ahora · 2) Instancia secundaria de Firebase App (`initializeApp(cfg, 'user-creator')`) + `sendPasswordResetEmail` | Opción 2 evita requerir plan Blaze/Functions en Fase 2 y no cierra la sesión del Admin; si el correo ya existe muestra aviso claro | **Instancia secundaria Auth + `sendPasswordResetEmail`** |
| **Escritura atómica de eventos y Undo** | 1) Dos writes separados · 2) `writeBatch(db)` | `writeBatch` garantiza consistencia entre `matches/{id}` y `matches/{id}/events/{eventId}` y respeta `firestore.rules` | **`writeBatch` atómico** |
| **Acceso PIN en `/operador/:id`** | 1) Leer PIN en cliente · 2) `signInAnonymously()` + `setDoc(match_sessions/{id}_{uid})` validado por `firestore.rules` | Opción 2 impide filtrar `match_pins` al público; un error `permission-denied` indica PIN inválido/revocado/vencido | **Validación server-side vía `match_sessions`** |
| **Feedback de errores/éxito** | 1) `window.alert()` · 2) Banners inline + estados `loading/disabled` por botón | Banners inline preservan el formulario para corregir sin perder datos (`ux-ui-laws`) | **Feedback inline + loading por acción** |

## Data Flow

```text
  Vue View (Login / Admin / Users / Operator)
       │ actions (validated)              ▲ reactive state (onSnapshot)
       ▼                                  │
  Pinia Store (auth / matches / users / boards)
       │ pure calc                        │ Firestore batch / query
       ▼                                  ▼
  src/core/* (catalog, clock,       src/services/* (Firebase Auth,
   scoring, pin, whatsapp, arduino)  Firestore collections & rules)
```

## File Changes

| File | Action | Description |
|---|---|---|
| `src/firebase/client.js` | Modify | Exportar `firebaseConfig` para instancia secundaria de creación de usuarios |
| `src/services/authService.js` | Create | Login Email/Pass, reset clave, resolución de perfil (`admins`/`users`), login PIN anónimo (`match_sessions`) y creación de usuario sin desloguear al Admin |
| `src/services/matchService.js` | Create | CRUD partidos (individual + lote), suscripción `onSnapshot`, `writeBatch` para eventos, reloj, post-edición de jugador y Undo atómico |
| `src/services/pinService.js` | Create | Lectura/escritura Admin de `match_pins/{matchId}` (generar, regenerar, revocar) |
| `src/services/userService.js` | Create | Suscripción `users`, cambio de rol, activar/suspender, eliminar (con regla último Admin activo) |
| `src/services/boardService.js` | Create | Gestión de `boards/{boardId}` (`cancha-principal`, `cancha-hockey`) y `rivals` |
| `src/stores/authStore.js` | Create | Estado de sesión (`user`, `profile`, `role`, `isAdmin`, `pinSessions`, `initialized`) |
| `src/stores/matchesStore.js` | Create | Lista reactiva de partidos + detalle/eventos activos + acciones de operador |
| `src/stores/usersStore.js` | Create | Padrón reactivo de usuarios + filtros + validaciones de último Admin |
| `src/stores/boardsStore.js` | Create | Tableros físicos + catálogo de rivales |
| `src/components/AppTopBar.vue` | Create | Navegación contextual limpia según rol (sin chrome sobrecargado) |
| `src/components/ClockTicker.vue` | Create | Reloj sincronizado 1s en UI usando `computeClockSeconds` (`0` writes/s) |
| `src/components/OperatorPad.vue` | Create | Botonera táctil gigante (Rugby / Hockey), selector de equipo, input jugador optativo y mini historial editable |
| `src/views/LoginView.vue` | Create | Ingreso dual Cuenta Club + PIN Temporal |
| `src/views/AdminView.vue` | Create | Fixture (simple + lote), gestión de PINs + WhatsApp, rivales y tablero LED Arduino con preview JSON/CSV |
| `src/views/AdminUsersView.vue` | Create | KPIs, búsqueda/filtros, tabla de roles/estado, alta de usuarios y matriz de permisos |
| `src/views/OperatorView.vue` | Create | Selector de partidos habilitados, gate PIN y consola Rugby/Hockey completa |
| `src/router/index.js` | Modify | Cablear vistas reales + guards (`requiresAdmin`, `operatorAccess`) |

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Unit (Core) | Motor deportivo existente (17 tests) | Mantener 100% verde en Vitest |
| Unit (Stores/Guards) | Protección último Admin activo, filtrado de partidos por rol (`op_rugby`/`op_hockey`), mapeo de errores Firebase Auth/PIN y transición de guards de ruta | Vitest con mocks livianos de servicios |
| Build | Compilación Vue 3 + Tailwind v4 + PWA | `npm run build` sin warnings críticos |

## Migration / Rollout

No migration required. Antes de pruebas en vivo contra `riesgo-25071`, habilitar **Email/Password** y **Anonymous** en Firebase Authentication y desplegar `firestore.rules`.

## Open Questions

1. **Bootstrap del primer Admin en `riesgo-25071`:** ¿Ya tenés creado tu usuario admin en Firebase Auth + documento `admins/{uid}` en Firestore, o querés que agreguemos un instructivo corto en `DOCS/` para habilitar el primer usuario administrador en 2 pasos? *(Recomendado: dejar instructivo corto; no bloquea el desarrollo).*
2. **Vigencia por defecto del PIN temporal:** Proponemos **6 horas** desde su generación (cubre una jornada entera y se puede revocar al instante desde `/admin`). ¿Te parece bien o preferís otro plazo (ej. 4 h o 12 h)?
