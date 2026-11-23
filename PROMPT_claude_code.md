# Role

Act as a senior web game developer (TypeScript, Phaser 3) and game designer. Build a complete, playable **browser game**: a 2D top-down roguelike inspired by "The Way Home" (Steam), set **inside a moving Czech Railways (ČD) express train departing from Olomouc**.

Work in the phases below. After each phase: run `npm run build` and `npm test`, fix all errors, make a git commit, and give me a short summary before you continue. If something important is unclear or contradicts itself, **ask me before you implement it**. Do not guess.

---

# Fixed technical decisions

- **Stack:** Phaser 3 + TypeScript (`strict: true`) + Vite. Node 20+.
- **Tests:** Vitest for unit tests of the game logic, plus Playwright for one smoke test (the game loads, the menu appears, a run starts without console errors).
- **Architecture:** keep the **game logic separate from Phaser**. Put state, rules, generators and content in `src/core/` as pure TypeScript with no Phaser imports, so it is fully unit-testable. Put Phaser scenes, rendering and input in `src/scenes/` and `src/ui/`.
- **Randomness:** all procedural generation and event rolls use a **seeded RNG** (`src/core/rng.ts`), so runs can be reproduced and tests are deterministic. Show the seed in the pause menu.
- **Graphics:** no external assets. Generate everything in code: draw the textures with `Phaser.GameObjects.Graphics` and turn them into sprites with `generateTexture`. Use a simple, readable pixel-art or flat style in ČD colors (blue/white/grey interiors, red accents). Make the in-train LED display look like an orange/amber dot-matrix panel, using a monospace font or bitmap-style rendering.
- **Content as data:** keep dialogues, incidents, NPCs and perks in typed data files (`src/content/*.ts`), not hard-coded in scenes. They replace the ScriptableObjects from the original Unity design.
- **Persistence:** save settings (family mode, volume) and best run stats in `localStorage`. Wrap the access in try/catch.
- **Quality:** no placeholders, no `TODO`, no stubbed functions. Every system must actually work in the build. Keep a lint/format setup (ESLint + Prettier).
- **Scripts:** `npm run dev`, `npm run build`, `npm run preview`, `npm test`, `npm run test:e2e`, `npm run lint`.

# Language & tone

- In-game texts are **Czech, with English subtitles** shown underneath (dialogues, incidents, LED announcements). UI labels can be bilingual (e.g. `Chaos / Chaos ve vlaku`).
- Use regional flavor from Olomouc and Haná: Hanák dialect for some passengers, local references (tvarůžky, Svatý Kopeček, Sigma Olomouc, students of UP), Czech railway slang and absurd ČD excuses. Keep the satire affectionate. Make fun of situations and the railway, not ethnic groups or real named people.

# Mature content rules (18+)

- On first launch, show an **age gate** ("Je ti 18+? / Are you 18+?"). Include a **Family mode** toggle (in settings, also offered if the player says no). Tag every event and dialogue line as `mature: boolean`. Family mode filters out all mature content and the game must stay fully completable without it.
- Mature content is **suggestive adult comedy / dark satire only**: innuendo, awkward situations, implied scenarios. Nothing explicit, no graphic descriptions, no sexual visuals. All characters are adults.

---

# Phase 0: Design doc & project setup

1. Scaffold the Vite + Phaser + TS project with the scripts, lint and test setup above.
2. Write `DESIGN_DOC.md` covering:
   - **Core concept & roguelike loop:** a run = one journey; each segment between stations is a "wave" of incidents; you get a perk after each station; a new seed means a new train layout and new events.
   - **Player role:** the Train Manager / Head Conductor (*vlakvedoucí*) walking through the train.
   - **Resources:** *Train Chaos* (0–100 %, at 100 % you lose), *Sanity / Nervy* (100→0, at 0 you lose), *Stamina* (spent on sprinting and brawls, regenerates).
   - **Goals:** primary = reach the final station without losing. Secondary = win over one of three dateable NPCs before the final station ("find a wife/partner"). That unlocks the **true ending**.
   - **Route** (keep it configurable as data): Olomouc hl.n. → Zábřeh na Moravě → Česká Třebová → Pardubice hl.n. → Kolín → Praha hl.n. Each segment has a timer and a delay value that grows with Chaos.
   - **Level layout:** extra-wide carriages so movement, crowds and brawls feel open.
   - All mechanics from the phases below, win/loss conditions, and the controls.
3. Commit.

# Phase 1: Core game

1. **Train generator** (`src/core/trainGenerator.ts`): from a seed, generate a connected sequence of carriages: 2nd-class open-plan, wide compartment car, JLV dining car, toilet/vestibule zone. Every car is **at least 8–10 tiles wide**, with a clear walkable aisle and automatic doors between cars (they open when the player approaches). The output is a pure tile/zone data structure; the scene renders it. The layout must guarantee a walkable path from the first car to the last.
2. **Player** (`src/scenes/…`): smooth 8-directional movement (WASD / arrows), Shift = sprint (costs Stamina), `E` = interact with the nearest interactable (passengers, broken AC/heating units, locked doors/toilets), with an on-screen prompt. Camera follows the player inside the current car.
3. **Game state** (`src/core/gameState.ts`): journey timer per segment, station progression, incident spawning per segment (difficulty scales with station index), Chaos/Sanity/Stamina with strict clamping, and win/loss evaluation. Unresolved incidents raise Chaos over time; resolving them lowers it.
4. **HUD:** Chaos bar, Sanity, Stamina, next station + countdown + current delay (*zpoždění +X min*), and an LED-style notification ticker with ČD-style announcements ("Vážení cestující, vlak má zpoždění z důvodu…").
5. **Scenes:** Boot → Age gate → Main menu (New run, Settings, Best run) → Game → Station/Perk screen → End screen (win / loss / true ending, with stats and seed). Esc = pause.

# Phase 2: Dialogue, romance, secret events, brawl

1. **Branching dialogue** (`src/core/dialogue.ts` + data): talking to passengers opens a dialogue box with 2–3 choices, typically *Official ČD protocol*, *Sarcastic / dark humor* and *Empathetic / flirty*. Choices can be picked with the mouse or keys `1–3`. Each choice has explicit effects: passenger anger, Chaos, Sanity, affection toward a specific NPC, and optionally a follow-up node or a triggered brawl.
2. **Romance** (`src/core/romance.ts`): three dateable adult NPCs, each with their own personal train problem (a quest spanning several stations) and preferences for certain response styles:
   - a stressed JLV dining car attendant,
   - a stranded commuter who loves dark railway humor,
   - an off-duty railway dispatcher.
   Relationship stages (e.g. Stranger → Friendly → Interested → Together) advance through affection points and solving their problem. Reaching the final stage before the last station unlocks the true ending. Only one NPC can be "chosen". Define what happens if you pursue several.
3. **Secret events** (`src/core/secretEvents.ts`): hidden encounters triggered by unlocking suspiciously occupied toilets or compartments, or by random rolls. Examples: catching passengers in a compromising (implied, comedic) situation, an unexpected childbirth in coach 2, "waiting for a connecting train that is waiting for us", black-market smuggling of tvarůžky or slivovice. Write them as gritty adult comedy / dark satire, follow the mature content rules and tag them `mature`.
4. **Aisle brawl** (`src/core/brawl.ts` + scene overlay): if a confrontation escalates, start a short timed-hit minigame in the aisle: a moving marker over a hit zone, press `Space` in time, with 3–5 rounds. Stamina and perks affect the zone size and stun power. A win subdues the troublemaker (lowers Chaos). A loss costs Sanity and raises Chaos. A brawl must end before the next station.

# Phase 3: Perks, content, tests, README

1. **Perks** (`src/core/perks.ts`): after each station, offer 3 random perks (seeded) and let the player pick 1. At least these four, plus 4 more of your own:
   - *Káva z jídelního vozu*: +30 % movement speed
   - *Aplikace Můj vlak*: shows incoming complaints 20 s early
   - *Průvodcovské kleště*: +25 % brawl stun power
   - *Šarm v uniformě*: +25 % romance gain
   Perks must stack predictably and show in the HUD.
2. **Content database** (`src/content/`): at least **15 incidents** and dialogues, each with Czech text + English subtitle, effects, and a `mature` flag. Mix in Hanák dialect and Olomouc slang, diverse passenger personalities, absurd ČD excuses (AC broken in summer / heating freezing in winter, endless connection delays, childbirth in 2nd class), and secret toilet/compartment encounters. Add enough non-mature content that Family mode still feels full.
3. **Tests:**
   - Vitest: Chaos/Sanity/Stamina clamping (0–100), win/loss conditions, generator guarantees (car width ≥ 8 tiles, all cars connected, walkable path exists, same seed = same train), dialogue choice effects, romance stage progression, perk stacking, Family mode filtering out all `mature` content.
   - Playwright smoke test (described above).
   - `TESTING.md` with a **5-step manual test scenario** checklist (step, action, expected result).
4. **README.md** (this is our Definition of Done, follow it exactly):
   - game description & features (with a screenshot or GIF placeholder path that I will fill in),
   - controls (keyboard + mouse),
   - how to run it on another PC step by step: install Node, `npm install`, `npm run dev`, production build with `npm run build` + `npm run preview`, and how to deploy `dist/` to GitHub Pages (include a ready GitHub Actions workflow in `.github/workflows/deploy.yml` and set Vite `base` correctly),
   - how to run the tests,
   - technologies used (Phaser version, TypeScript, Vite, Vitest, Playwright, Git),
   - project structure overview.

# Final check

Before you say you are done, do all of this:
- a clean install (`rm -rf node_modules && npm install`), then build, unit tests, e2e test and lint all pass;
- play one full run in the browser yourself if you can (or describe exactly what you verified);
- list any known limitations honestly.
