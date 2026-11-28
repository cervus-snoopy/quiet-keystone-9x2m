[![make.fun](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![Rank](https://make.fun/badge/make-minecraft-01/cervus-snoopy/quiet-keystone-9x2m/rank.svg)](https://make.fun/bounty/make-minecraft-01)
[![Reward](https://make.fun/badge/make-minecraft-01/cervus-snoopy/quiet-keystone-9x2m/reward.svg)](https://make.fun/bounty/make-minecraft-01)

# KEYSTONE

A 2D side-view voxel sandbox about the rock's own memory of weight. Dig a seeded mine,
mine three keystone crystals out of the deep stone, then raise a stable arch or tower in
the vault and set the keystone in the shrine's notch to win.

The twist: **every block you place needs support**. Support flows down through pillars
and sideways along spans, and each block kind has its own span. Push an overhang one
block past it and the block sags, cracks, and after a short grace falls out of the world
as a physics body that can crush you. A stable build is part of the puzzle, not decoration.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step and no network: `game/index.html` loads its own ES modules from `game/src/`.

## Controls

| Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | walk |
| `W` / `Space` / `↑` | jump (hold for height) |
| left mouse (hold) | mine the block under the cursor |
| right mouse | place the selected block |
| `1`–`9` or mouse wheel | choose a block from the belt |
| `H` | stress overlay |
| `Esc` | pause |
| `R` | restart at the same seed |

## Goal and score

- Mine 3 **keystone crystals** (the glowing pockets in the deep stone). The HUD's
  `NEAREST` arrow points at the closest one still in the rock.
- With three in hand you carry a **Keystone**. Descend to the vault, build a supported
  way up to the shrine arch, and place the keystone in its notch.
- Score is crystals + deepest dig + highest climb + stable blocks still standing + time
  left. Falling too far or being crushed by a collapse costs a heart; at zero hearts the
  run ends and `R` starts again.

## Blocks and span

Mossbed, Loam and Gneiss hold short spans; Umber Rock and Ferrite Vein are heavy and
bridge little; Scaffold Beams span seven blocks and are what you build ladders and
arches from; Vaultstone is the shrine's bedrock and cannot be cut. The stress overlay
tints every placed block green (held), amber (near its span) and red (failing), with a
support count on the block under the cursor. Even with the overlay off, stretched blocks
keep a hairline crack and a visible sag.

## Layout

- `game/src/world.js` — seeded generation: surface, caves, ore, crystal pockets, vault, shrine
- `game/src/structure.js` — the support solver and failing-block map
- `game/src/physics.js` — player movement, collision, falling debris
- `game/src/game.js` — loop, mining, placing, collapse timers, score, win/lose
- `game/src/render.js` — procedural pixel textures, lighting, HUD, title and end screens
- `game/src/audio.js` — WebAudio mine thud, place click, collapse rumble, hurt, win chime
- `game/src/shots.js` — deterministic scenes behind `?shot=arch|start|play|end`
- `main.ts` — writes the entry dossier; `serve.ts` — local static server

## Entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
