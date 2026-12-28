# Public Board, Match Detail & TV Mode Specification

## Purpose

Define the public, zero-login real-time spectator surfaces for Club Los Pinos Scoreboard: Public Board (`/`), Match Detail (`/partido/:id`), and TV / Quincho Mode (`/tv` and `/tv/:id`).

## Requirements

### Requirement: Public Board Feed & Filtering

The system MUST display all matches on `/` without requiring authentication, grouped in priority order: **En Vivo ahora** (`live`/`break`), **Próximos hoy** (`scheduled`), and **Finalizados** (`finished`). Spectators MUST be able to filter by sport (`all` | `rugby` | `hockey`), Club Los Pinos venue side (`all` | `home` | `away`), and category.

#### Scenario: Live matches appear first with Club Los Pinos highlighted
- GIVEN live, scheduled, and finished matches in Firestore
- WHEN a spectator opens `/`
- THEN the system SHALL render **En Vivo ahora** above **Próximos hoy** and **Finalizados**, show a live match count badge, and highlight `Club Los Pinos` on the left when `clubSide == "home"` or on the right when `clubSide == "away"`

#### Scenario: Filter by sport and away condition
- GIVEN Rugby and Hockey matches both home and away
- WHEN the spectator selects `Hockey` and `Solo Visitante`
- THEN the system SHALL display only Hockey matches with `clubSide == "away"`
- AND if zero matches match the active filters, display a clear empty-state message with a reset-filters action

### Requirement: Match Detail, Breakdown & WhatsApp Sharing

The system MUST render `/partido/:id` with real-time score, synced clock (`ClockTicker`, 0 writes/s), sport-specific breakdown (Rugby: tries/conversions/penalties/drops + yellow/red cards; Hockey: Q1–Q4 partials + green/yellow/red cards), reverse-chronological event timeline, and 1-tap WhatsApp share.

#### Scenario: Timeline handles optional player name cleanly
- GIVEN a Rugby match with one event that has `playerName: "M. López"` and another with `playerName: ""`
- WHEN a spectator opens `/partido/:id`
- THEN both events SHALL render cleanly with minute, label, points badge, and team name, displaying the player name only when present

#### Scenario: Share result via WhatsApp
- GIVEN a spectator on `/partido/:id`
- WHEN clicking "Compartir resultado por WhatsApp"
- THEN the link SHALL point to `https://wa.me/?text=...` containing sport, category, home/away label, score, status/clock, and `https://lospinos-vivo.web.app/partido/:id`

#### Scenario: Unknown match ID shows recovery state
- GIVEN a non-existent `:id` in `/partido/inexistente`
- WHEN the page loads
- THEN the system MUST display a clear "Partido no encontrado" state with a button back to `/`

### Requirement: TV / Quincho Fullscreen Broadcast Mode

The system MUST provide `/tv` (auto-selecting live matches with optional timed rotation and pause/pin control) and `/tv/:id` (pinned to a specific match) in a high-contrast 16:9 dark pine layout with a bottom ticker showing other matches of the day.

#### Scenario: Auto-rotation across multiple live matches
- GIVEN 2 live matches and no `:id` parameter on `/tv`
- WHEN the rotation interval elapses and rotation is not paused
- THEN the system SHALL cycle cleanly to the next live match and show the other matches in the bottom ticker

#### Scenario: Idle fallback when no live matches exist
- GIVEN zero live matches on `/tv`
- WHEN the page loads
- THEN the system SHALL display the latest finished/scheduled match or an institutional Club Los Pinos standby screen without errors
