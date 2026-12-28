# Operator Console Specification

## Purpose

Define the mobile-first field operator consoles for Rugby and Hockey (`/operador` and `/operador/:id`) with synced clock, 1-tap scoring, optional player attribution, and atomic Undo.

## Requirements

### Requirement: Dual Operator Access & Match Selection

Authenticated Admins and active fixed operators (`op_rugby`, `op_hockey`, `op_general`) MUST see and switch between matches matching their permitted sport(s) on `/operador`. Guests arriving at `/operador/:id` without staff permissions MUST see an inline 6-digit PIN gate.

#### Scenario: Rugby operator sees only Rugby matches
- GIVEN an authenticated `op_rugby` user visiting `/operador`
- WHEN the match list loads
- THEN the system SHALL list Rugby matches and hide Hockey matches from operation

#### Scenario: Guest unlocks specific match with PIN
- GIVEN an unauthenticated user opening `/operador/rugby-1`
- WHEN entering the valid 6-digit PIN for `rugby-1`
- THEN the system SHALL create `match_sessions/rugby-1_{uid}` and unlock the console

#### Scenario: Invalid or revoked PIN
- GIVEN a guest entering a wrong or revoked PIN on `/operador/rugby-1`
- WHEN submitting
- THEN the system MUST keep the console locked and display an actionable error message

### Requirement: Synced Clock & Period Control

Operators MUST control match time via `Iniciar/Pausar`, quick adjustments (`-1m`, `-10s`, `+10s`, `+1m`), and sport-specific period transitions (`1T/ET/2T/FIN` for Rugby; `Q1/Q2/ET/Q3/Q4/SO/FIN` for Hockey) without writing to Firestore every second.

#### Scenario: Pause and adjust clock
- GIVEN a live Rugby match running at `23:10`
- WHEN the operator clicks `-1m`
- THEN the system SHALL update `clockAccumulatedSec` and `clockStartedAt` in a single Firestore write so all listeners display `22:10`

### Requirement: 1-Tap Scoring, Optional Player & Atomic Undo

Scoring buttons MUST use large touch targets (Fitts's Law), high contrast, and disable briefly during write to prevent double taps. Player/jersey input MUST remain optional and editable after scoring. Undo MUST atomically revert the latest event's score, breakdown, and cards.

#### Scenario: 1-tap Rugby Try without player name
- GIVEN an unlocked Rugby operator console with `Club Los Pinos` selected and player input blank
- WHEN tapping `+5 TRY`
- THEN the system SHALL atomically increment score (`+5`), `breakdown.tries`, `seq`, and append the event to `matches/{id}/events`

#### Scenario: Post-score player edit
- GIVEN a recently logged event without player name in the console mini-history
- WHEN the operator edits the player name to `M. López`
- THEN the system SHALL update `events/{eventId}.playerName` without altering score or clock

#### Scenario: Atomic Undo reverses points and cards
- GIVEN the latest event was `+2 Conversión` or `Tarjeta Amarilla`
- WHEN the operator taps "Deshacer último evento"
- THEN the system SHALL atomically delete the event and decrement the corresponding score, breakdown, or card counter (never below 0)
