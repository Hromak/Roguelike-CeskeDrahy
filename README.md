# Vlakvedoucí: Olomouc → Praha

A 2D top-down roguelike for the browser, inspired by _The Way Home_, set **inside a moving Czech Railways (ČD) express** leaving Olomouc. You are the head conductor (_vlakvedoucí_) walking through the train, calming passengers, fixing broken air conditioning, winning hearts and brawling in the aisle. Keep **Chaos** under 100 % and your **Sanity** above 0 until Praha hl.n.

![Screenshot placeholder](docs/screenshot.png)

<!-- Put a screenshot or GIF at docs/screenshot.png -->

## Features

- A run is one journey: Olomouc hl.n. → Zábřeh na Moravě → Česká Třebová → Pardubice hl.n. → Kolín → Praha hl.n. Each leg is a wave of incidents; after every station you pick 1 of 3 perks.
- **Seeded procedural train** (2nd-class open-plan, wide compartment car, JLV dining car, toilet/vestibule car), always walkable from first to last car. Same seed = same train and events.
- **Branching dialogue** with three response styles (official ČD protocol, sarcastic, empathetic/flirty).
- **Romance**: three adult NPCs (dining car attendant, stranded commuter, off-duty dispatcher) with personal quests across the stations. Win one over for the **true ending**.
- **Secret events** behind occupied toilets/compartments and random "suspicious spots" (adult comedy and dark satire, implied only).
- **Aisle brawl** timed-hit minigame.
- 8 perks that stack, 17 incidents, ČD-style LED ticker with absurd excuses, Haná dialect and Olomouc flavour.
- Czech texts with English subtitles. 18+ age gate and a **Family mode** that removes all mature content (the game stays fully completable).
- No external assets: all graphics and sounds are generated in code.

## Controls

| Input                      | Action                                                      |
| -------------------------- | ----------------------------------------------------------- |
| `W A S D` / arrow keys     | Move                                                        |
| `Shift`                    | Sprint (costs Stamina)                                      |
| `E`                        | Interact (passengers, NPCs, units, doors, suspicious spots) |
| `1` `2` `3` or mouse click | Choose a dialogue answer / perk                             |
| `Space` (or click)         | Hit in the brawl                                            |
| `Enter` / `↑` `↓` / mouse  | Menus                                                       |
| `Esc`                      | Pause (shows the run seed)                                  |

Tip: open the game with `?seed=12345` to replay a specific run.

## Run it on another PC (step by step)

1. Install **Node.js 20 or newer** from <https://nodejs.org> (check with `node -v`). Install **Git** if you want to clone the repository.
2. Get the project: `git clone <repository-url>` and `cd` into the folder (or unzip it).
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server and open the printed address (usually <http://localhost:5173>):

   ```bash
   npm run dev
   ```

5. Production build and local preview:

   ```bash
   npm run build
   npm run preview
   ```

   The finished static site is in `dist/` and can be hosted anywhere.

### Deploy to GitHub Pages

1. Push the project to a GitHub repository whose default branch is `main`.
2. In the repository go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The workflow `.github/workflows/deploy.yml` runs on every push to `main`: it lints, tests, builds with `BASE_PATH=/<repository-name>/` and publishes `dist/`. Vite's `base` is read from that variable in `vite.config.ts` (default `/` for local use).
4. The game appears at `https://<user>.github.io/<repository-name>/`.

To build locally for a sub-path, set the variable first, e.g. in PowerShell `$env:BASE_PATH='/my-repo/'; npm run build`.

## Tests

```bash
npm test            # Vitest unit tests (game logic in src/core)
npm run test:e2e    # Playwright smoke test (builds, serves and plays the first seconds)
npm run lint        # ESLint + Prettier
```

The first time you run the e2e test install the browser: `npx playwright install chromium`. A manual 5-step checklist is in [TESTING.md](TESTING.md).

## Technologies

- [Phaser](https://phaser.io) 3.90 (rendering, input, scenes)
- TypeScript 6 (`strict`)
- [Vite](https://vitejs.dev) 8 (dev server and build)
- [Vitest](https://vitest.dev) (unit tests) and [Playwright](https://playwright.dev) (smoke test)
- ESLint + Prettier
- Git

## Project structure

```
DESIGN_DOC.md          design document (loop, mechanics, rules)
TESTING.md             automated + manual test plan
src/
  main.ts              Phaser game config
  core/                pure TypeScript game logic, no Phaser imports (unit tested)
    rng.ts             seeded RNG
    trainGenerator.ts  procedural train layout
    gameState.ts       resources, timer, incidents, win/loss
    dialogue.ts        branching dialogue + Family mode filtering
    romance.ts         relationship stages and rules
    secretEvents.ts    secret event selection
    brawl.ts           brawl minigame logic
    perks.ts           perks and stacking
    settings.ts        localStorage persistence
    movement.ts        tile collision
  content/             data: route, incidents, dialogues, NPCs, secrets, announcements
  scenes/              Phaser scenes (menus, game, HUD, dialogue, brawl, overlays)
  ui/                  textures generated in code, widgets, synthesized audio
tests/                 Vitest tests
e2e/                   Playwright smoke test
.github/workflows/     GitHub Pages deployment
```

## Known limitations

- Graphics are simple generated pixel art; there is no music, only short synthesized sound effects.
- Tuned for keyboard + mouse on a desktop browser; there is no touch control scheme.
- Gameplay balance was checked with automated simulations, not with long human playtests.
