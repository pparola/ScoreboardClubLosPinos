# Auth & Users Specification

## Purpose

Define dual authentication (`/login`), role-based access control, and staff user management (`/admin/usuarios`) for Club Los Pinos Scoreboard.

## Requirements

### Requirement: Dual Login Entry

The system MUST provide a single `/login` view with two tabs: **Cuenta del Club** (Email/Password) and **PIN Temporal** (6-digit match code), plus a visible link back to the public board (`/`). The system MUST show inline loading, error, and recovery feedback without clearing valid fields.

#### Scenario: Staff login redirects by role
- GIVEN a registered active user with role `admin` or `op_rugby`
- WHEN the user submits valid email and password on `/login`
- THEN the system SHALL authenticate via Firebase Auth
- AND redirect `admin` to `/admin` and `op_rugby` to `/operador`

#### Scenario: Suspended staff user is blocked
- GIVEN a user whose `users/{uid}` document has `active: false`
- WHEN the user signs in with email and password
- THEN the system MUST sign out immediately
- AND display a clear error message stating the account is suspended

#### Scenario: Temporary PIN login without account
- GIVEN an active, non-expired 6-digit PIN in `match_pins/{matchId}`
- WHEN a guest selects the match and enters the matching PIN on `/login`
- THEN the system SHALL sign in anonymously, create `match_sessions/{matchId}_{uid}`
- AND redirect directly to `/operador/{matchId}`

#### Scenario: Password recovery
- GIVEN a user enters an email on `/login`
- WHEN the user clicks "Olvidé mi clave"
- THEN the system MUST trigger Firebase password reset email and display confirmation feedback

### Requirement: Staff User Management

Administrators MUST be able to view, search, filter by role, create, change role, suspend/reactivate, and send password reset links for staff accounts in `/admin/usuarios`. Creating a new user MUST NOT sign out the current Administrator.

#### Scenario: Admin creates a fixed operator
- GIVEN an authenticated Administrator on `/admin/usuarios`
- WHEN the Admin submits name, email, role (`op_rugby`), and scope
- THEN the system SHALL create the Firebase Auth user without ending the Admin session, write `users/{uid}`, and send a password-setup email

#### Scenario: Last active Admin protection
- GIVEN only one active `admin` exists in `users`
- WHEN the Admin attempts to suspend, demote, or delete that account
- THEN the system MUST block the action and display an actionable warning message

### Requirement: Route Guards

Non-admin users MUST NOT access `/admin` or `/admin/usuarios`. Public spectators SHALL NEVER be forced to log in to view `/`, `/partido/:id`, or `/tv`.

#### Scenario: Fixed operator attempts to open Admin route
- GIVEN an authenticated user with role `op_rugby`
- WHEN navigating to `/admin` or `/admin/usuarios`
- THEN the router MUST redirect to `/operador`
