# Proposal: Fase 2 — Login, Administración, Usuarios y Consola Operador

## Intent

Implementar las pantallas operativas y de gestión conectadas en tiempo real a Firebase (Auth + Firestore) para que el staff de Club Los Pinos pueda iniciar sesión, administrar la jornada deportiva y los usuarios/roles, emitir PINs temporales por partido y operar en vivo encuentros de Rugby y Hockey desde el celular.

## Scope

### In Scope
- **Autenticación y sesión (`/login`)**: acceso dual por Cuenta del Club (Email/Password + recuperación de clave) o por PIN Temporal de 6 dígitos (Firebase Anonymous Auth + validación server-side en `match_sessions`).
- **Panel de Administración (`/admin`)**: alta de partidos (individual y por lote contra un mismo rival), generación/copia/WhatsApp/revocación de PIN temporal, gestión de catálogo de rivales y asignación de partido activo por tablero físico (`boards/{boardId}`).
- **Administración de Usuarios (`/admin/usuarios`)**: padrón de staff (`users/{uid}`), alta/edición de rol (`admin`, `op_rugby`, `op_hockey`, `op_general`), alcance, suspensión/reactivación y protección contra quedar sin Admin activo.
- **Consola de Operador (`/operador` y `/operador/:id`)**: selector de partidos habilitados para operadores fijos, desbloqueo por PIN para invitados, reloj sincronizado (`Play/Pausa/-1m/+1m/Período`), botonera táctil gigante Rugby/Hockey, jugador optativo editable post-carga y **Deshacer**.
- **Guards de rutas y stores Pinia** (`auth`, `matches`, `users`, `boards`) reutilizando `src/core/`.

### Out of Scope
- Tablero Público (`/`), Detalle de Partido (`/partido/:id`) y Modo TV (`/tv`) → **Fase 3**.
- Cloud Function HTTP `/api/board/:boardId` y sketch ESP32 → **Fase 4**.
- Despliegue a Firebase Hosting / Rules → **Fase 5** (o cuando el usuario lo solicite).

## Approach

Crear servicios Firestore tipados en `src/services/` y stores Pinia en `src/stores/` que deleguen toda la lógica deportiva al motor puro de `src/core/`. Implementar vistas responsive mobile-first alineadas a `DOCS/wireframes.html` y leyes UX/UI (Fitts, prevención de errores, feedback inmediato).

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/services/` | New | Módulos Firebase Auth, Matches/Events, PINs/Sessions, Users y Boards |
| `src/stores/` | New | Stores Pinia reactivos (`auth`, `matches`, `users`, `boards`) |
| `src/views/` | New | `LoginView`, `AdminView`, `AdminUsersView`, `OperatorView` |
| `src/components/` | New | Componentes reutilizables de encabezado, botonera, reloj y modales |
| `src/router/index.js` | Modified | Rutas reales + navigation guards por rol y sesión PIN |
| `tests/` | New | Tests de servicios/stores y flujos críticos de permisos y operación |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Bloqueo por alta de cuenta en Firebase Auth desde cliente cierra sesión del Admin | High | Usar una instancia secundaria de Firebase Auth (`secondaryApp`) al crear usuarios o registrar el perfil en `users/{uid}` + link de activación sin cerrar la sesión del Admin |
| Escrituras concurrentes en marcador por doble toque | Med | Deshabilitar botón brevemente durante write + transacciones/batch atómicos (`writeBatch`) entre `match` y `events` |
| PIN temporal filtrado al cliente | Low | Leer `match_pins` exclusivamente en vista Admin; jamás incluir `pin` en `matches` |

## Rollback Plan

Revertir los archivos de Fase 2 en Git (`git checkout -- src/router/index.js` y eliminar `src/services/`, `src/stores/`, `src/views/` nuevos) restaurando el estado verificado de Fase 0 + Fase 1 sin impacto en datos de producción.

## Dependencies

- Fase 0 y Fase 1 completadas (`src/core/*`, `firestore.rules`, `src/firebase/client.js`).
- En Firebase Console (`riesgo-25071`) deben estar habilitados **Email/Password** y **Anonymous Auth** para pruebas reales en vivo.

## Success Criteria

- [ ] Admin inicia sesión en `/login`, crea partidos (Rugby M15+ / Hockey), genera/revoca PINs y asigna tableros físicos.
- [ ] Admin gestiona roles/estado en `/admin/usuarios` sin poder dejar el sistema sin un Admin activo.
- [ ] Operador fijo (por rol) o invitado (por PIN temporal) opera Rugby y Hockey en `/operador/:id` con jugador optativo, ajuste de reloj y Deshacer atómico.
- [ ] `npm run test` y `npm run build` pasan sin errores.
