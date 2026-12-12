# Apex Circuit 27

![Concept art: Japanese sports cars sweep along a sunlit Los Angeles coast road above the surf.](docs/concept-art.svg)

Arcade circuit racing with 27 cars, five tiers and two tracks. Mass, power and drivetrain all matter.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://apex-circuit-27.vercel.app

## Project Structure

```
game/
  index.html        entry point
  js/data.js        car roster (real stats) + track definitions
  js/sim.js         race simulation: physics, AI, laps, positions
  js/render.js      canvas renderer: track, cars, HUD
  js/game.js        input handling and scene flow
  tests/smoke.js    headless Node smoke test (20 checks)
wiki/               project wiki pages
docs/               build plan, known issues, playtest notes
reports/            pipeline verification logs (repo root)
```

## Features

- **Two circuits** honoring the real track names — **LA Coast** (fast coastal sweepers) and **London** (tight technical streets) — each a 2-lap race against 3 AI rivals.
- **Arcade-sim physics**: power-to-weight acceleration, speed-sensitive steering, drag, and a heavy off-track slowdown that punishes cutting corners across the grass.
- **AI rivals** that follow the racing line at varying pace, so every race has a genuine fight for position.
- **Countdown starts, live position tracking, and a finish classification** screen with your race time.
- **100% dependency-free**: plain HTML5 canvas + vanilla JavaScript. No build tools, no frameworks, no assets to download.

## Getting Started

No installation is required.

```bash
# Option 1 — open directly
open game/index.html          # macOS
xdg-open game/index.html      # Linux

# Option 2 — serve locally (recommended)
cd game
python3 -m http.server 8000
# then visit http://localhost:8000
```

Any modern browser (Chrome, Firefox, Safari, Edge) works.

## How to Play

- **Title screen**: use `←`/`→` or keys `1`–`9` to pick your car, `Tab` to toggle between LA Coast and London, then press `Enter` (or click) to race.
- **Driving**: `W`/`↑` throttle, `S`/`↓` brake, `A`/`D` or `←`/`→` steer.
- **After the finish**: press `R` to race again, `Esc`/`Enter` for the title screen.

### Driving tips

- Stay on the tarmac — the grass slowdown is brutal.
- Brake *before* corners; light FR cars (KITE 5, Spire 2K, Sylph) rotate faster, while heavy RWD cars (Adder, Soprano) reward carrying speed down straights.
- Watch the minimap-style position indicator and the gap to the car ahead.

## Game Content

| Track | Character | Best suited to |
|---|---|---|
| LA Coast | Fast sweepers, long straights | High-power RWD/AWD cars |
| London | Tight hairpins and technical sections | Light, nimble FR/RWD cars |

Each car's acceleration and top speed derive directly from its real power-to-weight and top-speed figures.

## Roadmap / Known Issues

Known limitations:

- **Original track geometry** — venue names are honored but layouts are invented.
- **No audio** — engine sound is not synthesized.

See `docs/KNOWN_ISSUES.md` for the full list and `docs/BUILD_PLAN.md` for the design rationale.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
