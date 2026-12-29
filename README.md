# Moonbound Rivals

![Concept art: Four cartoon rockets jostle through an asteroid field toward a smiling moon.](docs/concept-art.svg)

Dodge asteroids, manage fuel and beat three rivals to a Moon landing.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://moonbound-rivals.vercel.app

![moonbound-rivals Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["resize, begin, sky, moon"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Vertical thrust racing** — hold to accelerate toward the Moon, release to coast.
- **Three rival racers** — Zorp, Luma, and Grix progress on the same distance track with distinct speeds and colors.
- **Asteroid field** — hazards spawn at the top and scroll faster the faster you travel; collisions cost hull.
- **Fuel management** — fuel drains while thrusting and regenerates while coasting, forcing pace decisions.
- **Hull integrity** — three hits and the ship is lost; brief invulnerability after each hit.
- **Progress rail** — a side-mounted distance bar shows all four racers' positions between Earth and Moon.
- **Placement ranking** — finish 1st through 4th at the Moon landing screen.
- **Headless testing** — the simulation is DOM-free; a Node smoke test covers all mechanics.

## How to Play / Controls

- **Hold SPACE** or **mouse button** (or touch) to thrust upward.
- **A/D** or **arrow keys** to steer left and right.
- Dodge asteroids, manage fuel, and reach the Moon before the rivals — or at least before they beat you there.
- **Click or press Enter** on the title or end screen to race again.

## Getting Started / Run

```bash
# open directly
open game/index.html

# or serve the folder
python3 -m http.server
# then visit http://localhost:8000/game/
```

## Verification

```bash
node game/tests/smoke.js   # 20 passed, 0 failed
```

The smoke test exercises thrust acceleration, fuel drain/regen, lateral bounds, asteroid collision damage, hull loss, rival progress, a full victory run (~18s), a rival-win loss, placement ranking, and restart.

## Game Content

### Rivals

| Racer | Color | Relative speed |
|---|---|---|
| Zorp | orange | fastest |
| Luma | light blue | medium-fast |
| Grix | purple | slowest |

### Race dynamics

- Distance: 10,000 units, Earth to Moon.
- Typical winning run: ~18 seconds.
- Fuel: 100 capacity, 10/s drain thrusting, 8/s regen coasting.
- Hull: 3 hits; 1.2s invulnerability per hit.

## Project Structure

| File | Purpose |
|---|---|
| `game/js/data.js` | Track size, ship stats, rival roster, asteroid tuning |
| `game/js/sim.js` | Pure-JS simulation — thrust, fuel, asteroids, rivals, race end |
| `game/js/render.js` | Canvas renderer — space, moon, earth, ship, HUD, progress rail |
| `game/js/game.js` | Input shell — keyboard/mouse/touch, game loop |
| `game/tests/smoke.js` | 20-assertion headless test |
| `docs/` | Build plan, playtest notes, known issues |
| `wiki/` | Source project, mechanics, race details, build docs |

## Design Notes

The race is tuned to roughly eighteen seconds for a competent run — long enough for fuel decisions and asteroid dodges to matter, short enough to invite immediate rematches. The fuel economy is the core skill expression: thrusting gains distance quickly but burns the tank, while coasting preserves fuel at the cost of speed. Rivals hold steady paces with slight sinusoidal wobble, so they threaten a lazy run without ever feeling unfair to an attentive one.

The implementation keeps the same clean split as the other games: a DOM-free simulation (`sim.js`) owns thrust physics, fuel, asteroids, rivals, and race resolution; a canvas renderer (`render.js`) draws the starfield, growing Moon, receding Earth, ship, particles, and the progress rail; and a thin input shell (`game.js`) handles keyboard, mouse, and touch. Because the simulation has no DOM dependencies, the entire race — including a full bot-driven victory and a rival-win defeat — is exercised headlessly by the Node smoke test.

## Roadmap / Known Issues

- No Scratch block logic is reproduced — only the theme is honored.
- No sound; ship and rivals are simple vector shapes.
- Single race distance; no tracks, power-ups, or levels.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
