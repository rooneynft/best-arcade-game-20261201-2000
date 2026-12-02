[![Neon Void Runner](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/rooneynft/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/rooneynft/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Neon Void Runner

An arcade space game for the [Best Arcade Game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun. You fly a starfighter through an asteroid field: dodge the rocks, catch the plasma stars, and chain them into a combo for big points. Three lives, twelve named waves, and power-ups that save your run.

## How to play

- **Dodge the asteroids.** Rocks drift down slow, shards are small and fast, hulks are huge and slow. Every asteroid you dodge is worth a point.
- **Catch the plasma stars.** Each star is worth 10 points times your combo. Catch stars in a row without taking a hit and the combo climbs to x5.
- **Grab power-ups.** **S** is a shield that blocks one hit, **T** slows time for 4 seconds, **M** magnetises stars toward your ship for 6 seconds.
- **Survive the waves.** Every 12 seconds the wave rises — Drift, Shower, Crossfire, Storm, all the way to Void. More asteroids, faster, every wave.
- **Three lives.** A hit costs a life and resets your combo. Your best score is saved in your browser.

## Controls

| Input | Action |
| --- | --- |
| ← → or A D | Steer the starfighter |
| Mouse | Steer toward where it points |
| Space / Enter / click | Start, restart, play again |
| P or Esc | Pause / resume |

## The game

- Neon visuals: a parallax starfield, nebula glow, a ship with a flickering engine flame, spinning asteroids, sparkle stars, particle explosions and screen shake on every hit.
- Synthesised sound effects (no audio files): a rising chime for each star in a combo, a thud for a hit, a fanfare for each new wave.
- A fixed 60-steps-per-second simulation, so the game plays the same on any screen. The playfield is 1280x720 and scales to fit the window.
- Keyboard, mouse and touch all work. A status line is read aloud for screen readers.

## Run it

```sh
node serve.ts --port 8901
```

Then open <http://localhost:8901/index.html>. Screenshots for the entry are staged with `?shot=start|play|end&seed=N`.
