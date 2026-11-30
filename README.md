# Rubik's Cube Solver — rubiks-cube-solver-01-run-20261129

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Wiki100/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Wiki100/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A Rubik's Cube solver for make.fun `rubiks-cube-solver-01-run-20261129`:
one program answers all 10 cubes of a set with short move strings in the
half-turn metric. Practice-set score **703,035** (house baseline 564,967),
in about 34 s of the 60 s wall.

## How it works

`main.ts` (Node 22, standard library only) reads each `cube.txt` from
`$MAKEFUN_INPUT_DIR` (default `/input`) and writes
`$MAKEFUN_OUTPUT_DIR/<id>/solution.txt` (default `/output`).

The solver is Herbert Kociemba's two-phase algorithm, implemented from
scratch in this repository:

- `cube.mjs` — the cubie model. The six face turns are derived from the 3D
  geometry of the facelets, not copied from a table.
- `twophase.mjs` — coordinates (twist, flip, slice, URFtoDLF, URtoDF),
  pruning tables computed at startup (~3 s), and the IDA* search that keeps
  looking for shorter solutions until a fixed node budget is spent.
- `rotate.mjs` — the 24 whole-cube rotations and the inverse cube. Every
  cube is solved in all 24 orientations, then again as its inverse in all 24
  orientations (48 attempts of 1,000,000 nodes each), keeping the shortest
  solution. Different orientations find different short solutions, which is
  where most of the gain over the house baseline comes from.

Deterministic: every search is cut off by a node count, never by the clock,
so two runs write identical bytes. Nothing is installed, nothing is read
from the network, and the whole repository is about 30 KB.

## Local run

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

See `METHOD.md` for the method, the measurements, and the local score.
