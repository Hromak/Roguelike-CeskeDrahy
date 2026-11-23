# DESIGN DOC – Vlakvedoucí: Olomouc → Praha

## 1. Core concept & roguelike loop

2D top-down roguelike inside a moving ČD express (EC/IC) leaving Olomouc hl.n.

- **Run = one journey.** Route = 5 segments (stations are data in `src/content/route.ts`).
- **Each segment = a wave.** Incidents spawn in the cars at a rate that grows with station index and Chaos.
- **After each station** the player picks 1 of 3 seeded perks (Station/Perk screen).
- **New seed = new train + new events.** Seed is shown in the pause menu and the end screen; a seed can be typed in the main menu.
- A run takes ~10–12 minutes (segment timer 120 s of game time, scaled by Chaos delay).

## 2. Player role

Train Manager / Head Conductor (_vlakvedoucí_), walking the whole train. Talks to passengers, fixes AC/heating, unlocks toilets, brawls in the aisle.

## 3. Resources (all clamped 0–100)

| Resource                     | Start | Lose at | Notes                                                                                                             |
| ---------------------------- | ----- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| Train Chaos / Chaos ve vlaku | 10    | 100     | Unresolved incidents add Chaos over time; resolving lowers it.                                                    |
| Sanity / Nervy               | 100   | 0       | Drained by bad dialogue outcomes, lost brawls, secret events.                                                     |
| Stamina / Výdrž              | 100   | –       | Spent on sprint (Shift) and brawl rounds, regenerates when not sprinting. At 0 sprint stops until 20 is regained. |

## 4. Goals & endings

- **Primary:** reach Praha hl.n. without Chaos = 100 or Sanity = 0 → **Normal ending**.
- **Secondary:** win over one of three dateable NPCs before the final station (reach stage _Together_) → **True ending** (only if the run is also won).
- Loss endings: _Chaos_ (train stopped/evacuated), _Sanity_ (conductor takes "sick leave").

## 5. Route (data-driven)

Olomouc hl.n. → Zábřeh na Moravě → Česká Třebová → Pardubice hl.n. → Kolín → Praha hl.n.

Each segment has `baseSeconds` and `baseDelay` (min). Delay shown to the player = `baseDelay + floor(chaos / 10)` min, i.e. delay grows with Chaos. The announced delay is cosmetic score/flavor plus it extends the segment timer by 1 s per delay minute (late trains take longer, more incidents).

## 6. Level layout

Cars are generated from the seed (`trainGenerator.ts`): 2nd-class open-plan, wide compartment car, JLV dining car, toilet/vestibule zone. Every car is **≥ 8 tiles wide in the cross direction (10–12 used)**, with a clear walkable aisle in the middle and automatic doors between cars. Train is shown horizontally: cars are joined left to right, camera follows the player inside the current car (camera bounds = current car). Tile size 32 px.

Tile kinds: floor, wall, seat, table, counter, door (auto), toilet door (interactable), window decoration (wall).

## 7. Mechanics

- **Movement:** 8-directional, WASD/arrows, Shift sprints (×1.6, drains Stamina).
- **Interact (E):** nearest interactable in range: passenger (dialogue), AC/heating unit (repair, costs Stamina), toilet/compartment door (secret event or locked), brawl trigger.
- **Incidents:** a spawned incident is a passenger with a problem (or a broken unit). Resolving it via dialogue/repair lowers Chaos; leaving it raises Chaos per second (`chaosPerSec`, grows as time passes).
- **Dialogue:** 2–3 choices (Official ČD protocol / Sarcastic / Empathetic-flirty), effects on anger, Chaos, Sanity, NPC affection, follow-up node, brawl.
- **Romance:** three adult NPCs, stages Stranger → Friendly → Interested → Together; personal quest across stations.
  - _Pursuing several:_ only one can end up _Together_. Once an NPC is _Interested_, flirting (any affection gain) with another NPC costs the leader −10 affection ("Viděla jsem tě…"). Anyone at _Together_ locks the choice: other NPCs stop at _Friendly_ max. Affection gained with non-leaders is halved while a leader exists.
- **Secret events:** hidden toilet/compartment encounters and random rolls; adult comedy / dark satire, flagged `mature`.
- **Brawl:** timed-hit minigame overlay, 3–5 rounds, Space to hit; Stamina and perks change zone size/stun. Win: Chaos down. Loss: Sanity down, Chaos up. The run timer is paused while a brawl is on screen and every round times out after 3 s, so a brawl always ends before the next station.
- **Perks:** 3 seeded offers per station, 1 pick; modifiers stack additively per stat, shown in HUD.
- **HUD:** Chaos/Sanity/Stamina bars, next station + countdown + _zpoždění +X min_, perks icons, LED ticker with ČD-style announcements.

## 8. Content rules

Czech text + English subtitle everywhere. Haná dialect, Olomouc references. Satire of situations and railway only. Every incident/dialogue node/secret event has `mature: boolean`. **Family mode** (settings; offered when the age gate is answered "no") filters all mature content; game fully completable without it. Mature = innuendo/implied comedy only, all characters adults, nothing explicit.

## 9. Win/loss conditions

- Loss: Chaos ≥ 100 or Sanity ≤ 0 (checked every update).
- Win: the last segment's timer reaches 0 with the run still alive.
- True ending: win and an NPC at stage _Together_.

## 10. Controls

| Input         | Action             |
| ------------- | ------------------ |
| WASD / Arrows | Move               |
| Shift         | Sprint             |
| E             | Interact           |
| 1–3 / mouse   | Dialogue choice    |
| Space         | Brawl hit          |
| Esc           | Pause (shows seed) |

## 11. Architecture

- `src/core/` pure TS, no Phaser: `rng`, `trainGenerator`, `gameState`, `dialogue`, `romance`, `secretEvents`, `brawl`, `perks`, `settings`.
- `src/content/` typed data: route, incidents, dialogues, npcs, secrets, perks.
- `src/scenes/` + `src/ui/` Phaser rendering and input; textures generated in code.
- Persistence in `localStorage` (try/catch): settings + best run.
