# Tasks: Fase 2 — Login, Administración, Usuarios y Consola Operador

## Phase 1: Services & Firebase Layer

- [x] 1.1 Update `src/firebase/client.js` to export `firebaseConfig` cleanly for secondary Auth instance creation.
- [x] 1.2 Create `src/services/authService.js` (email/password login, password reset, profile lookup across `admins` + `users`, anonymous PIN unlock via `match_sessions`, and secondary-app user creation).
- [x] 1.3 Create `src/services/matchService.js` (single & batch match creation, `onSnapshot` subscriptions, clock writes, atomic `writeBatch` event apply, post-score `playerName` edit, and atomic Undo).
- [x] 1.4 Create `src/services/pinService.js` (Admin CRUD for `match_pins/{matchId}`: generate 6-digit PIN with 6h expiry, regenerate, revoke/reactivate).
- [x] 1.5 Create `src/services/userService.js` and `src/services/boardService.js` (staff users CRUD with last-admin guard helpers, physical `boards/{boardId}` assignment, and `rivals` catalog).

## Phase 2: Pinia Stores & Navigation Guards

- [x] 2.1 Create `src/stores/authStore.js` (auth state listener, active user profile, role helpers, PIN session tracking, Spanish Firebase error mapper).
- [x] 2.2 Create `src/stores/matchesStore.js`, `src/stores/usersStore.js`, and `src/stores/boardsStore.js` delegating domain logic to `src/core/`.
- [x] 2.3 Update `src/router/index.js` with real views for `/login`, `/admin`, `/admin/usuarios`, `/operador/:id?` and role-based route guards.

## Phase 3: Reusable UI Components & Views

- [x] 3.1 Create `src/components/AppTopBar.vue` and `src/components/ClockTicker.vue` (1s local synced clock display, `0` writes/sec).
- [x] 3.2 Create `src/components/OperatorPad.vue` (Rugby & Hockey large Fitts-law scoring buttons, team toggle, optional player input, brief write lock, Undo button, and editable 3-event mini history).
- [x] 3.3 Create `src/views/LoginView.vue` (dual Cuenta Club / PIN Temporal tabs, role redirect, inline errors/recovery, public board back-link).
- [x] 3.4 Create `src/views/AdminView.vue` (single & batch matchday form, match list with PIN/WhatsApp/revoke actions, rival quick-add, physical Arduino board selector + live LED/JSON/CSV preview).
- [x] 3.5 Create `src/views/AdminUsersView.vue` (KPIs, search & role filters, role selector, suspend/reactivate, password reset, delete with last-admin protection, new user form, permissions matrix).
- [x] 3.6 Create `src/views/OperatorView.vue` (sport-filtered match picker for fixed staff, inline PIN gate for guests, live scoreboard + clock `-1m/-10s/+10s/+1m` + period chips + `OperatorPad`).

## Phase 4: Testing & Verification

- [x] 4.1 Add Vitest unit tests in `tests/stores/accessAndGuards.test.js` covering last-active-admin protection, sport filtering by operator role, PIN error handling, and route guard logic.
- [x] 4.2 Run `npm run test` and `npm run build` and verify all Phase 2 spec scenarios pass with zero errors.
