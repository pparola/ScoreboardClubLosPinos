# Admin Fixture & Boards Specification

## Purpose

Define match creation, temporary PIN lifecycle, rival catalog, and physical Arduino LED board assignment in `/admin`.

## Requirements

### Requirement: Single and Batch Match Creation

Administrators MUST be able to create individual matches and batch matchdays (multiple categories of one sport against the same rival and venue/side) enforcing Club Los Pinos categories: Rugby `M15`–`Veteranos` (no infantiles) and Hockey `Décima`–`Mamis`.

#### Scenario: Create single away Hockey match
- GIVEN an Admin on `/admin` selecting `hockey`, `Primera`, `away` (Visitante), and rival `Lomas B`
- WHEN submitting the form
- THEN the system SHALL create the match with `homeTeam: "Lomas B"`, `awayTeam: "Club Los Pinos"`, `clubSide: "away"`, and initial period `Q1`

#### Scenario: Batch creation for Rugby matchday
- GIVEN an Admin choosing Rugby, rival `San Marcos`, `home`, and selecting categories `M19`, `Intermedia`, `Primera`
- WHEN submitting batch creation
- THEN the system SHALL create 3 matches and 3 corresponding active 6-digit PINs in `match_pins/{matchId}`

#### Scenario: Invalid form submission is blocked
- GIVEN empty rival name or no category selected
- WHEN clicking create
- THEN the system MUST block submission and show inline validation hints

### Requirement: Temporary PIN Lifecycle

Administrators MUST be able to view, copy, share via WhatsApp (`https://lospinos-vivo.web.app/operador/{id}` + PIN), regenerate, and revoke `match_pins/{matchId}`. The PIN MUST NEVER be stored in `matches/{matchId}`.

#### Scenario: Revoke active PIN
- GIVEN an active PIN for match `M1`
- WHEN the Admin clicks "Revocar PIN"
- THEN the system SHALL update `match_pins/M1.active = false`
- AND any guest operator session for `M1` MUST immediately lose write access

#### Scenario: Share PIN via WhatsApp
- GIVEN a match with an active PIN
- WHEN the Admin clicks "WhatsApp PIN"
- THEN the system SHALL open a preformatted `wa.me` link containing sport, category, `/operador/{id}`, and the 6-digit PIN

### Requirement: Physical Electronic Board Assignment

Administrators MUST be able to select a fixed physical board (`boards/{boardId}`, e.g., `cancha-principal`, `cancha-hockey`), assign an active match or set it to `idle`, and preview the live Arduino JSON (`< 384B`) and `?format=csv` output.

#### Scenario: Assign live match to physical board
- GIVEN an Admin on `/admin`
- WHEN selecting `cancha-principal` and assigning match `M1`
- THEN the system SHALL persist `boards/cancha-principal.activeMatchId = "M1"`
- AND immediately update the live LED + JSON/CSV preview
