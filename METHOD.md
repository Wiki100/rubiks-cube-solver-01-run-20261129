# Method — Rubik's Cube solver

## The problem

Each instance is a 3x3 cube scrambled by 16–18 random face turns. The
answer is a move string; a solved cube earns 200 points plus
800 × min(1, par / moves)², where par is the scramble length less two moves
(14–16). A set holds 10 cubes, one 60 s wall for the whole set, and two runs
must write identical bytes. A reward needs a score strictly above the house
baseline (make.fun's own two-phase 1.0.0), which scores 564,967 on the
practice set with first solutions of 21–22 moves.

## The solver

Herbert Kociemba's two-phase algorithm, implemented from scratch:

- **Phase 1** (iterative deepening) reaches G1 = ⟨U, D, R2, F2, L2, B2⟩:
  all corners and edges oriented and the middle-slice edges in the middle
  layer. Pruned by the slice×twist and slice×flip tables.
- **Phase 2** solves inside G1, pruned by the slice×URFtoDLF×parity and
  slice×URtoDF×parity tables.
- The search does not stop at the first solution: it keeps going for shorter
  ones until a fixed node budget is spent. The budget is counted in nodes,
  never in wall time, which is what makes the output deterministic.

Tables (move tables and pruning tables) are computed at startup in about
3 s, so the repository carries no large tables and stays around 30 KB.

## Why 48 attempts per cube

Two-phase search from one orientation finds a first solution of about
21–22 moves, and deeper search on that same orientation only shaves off a
move or two. Different orientations of the same cube give genuinely
different solutions, so the program tries more orientations instead of more
depth on one:

1. The cube itself, in all 24 whole-cube orientations.
2. The inverse cube, in all 24 orientations; each solution is inverted back.

Each attempt gets 1,000,000 search nodes. The shortest of the 48 solutions
wins. A cube that reaches 16 moves stops early (16 is already strong and
further attempts rarely improve it). If no attempt finds a solution, a plain
first-solution search with a large budget runs as a fallback so the cube is
still answered.

Rotations are derived from the 3D geometry of the facelets: stickers are
rotated spatially, then colours are renamed so the centres are home again.
The inverse is computed in cubie form. Both mappings were verified
end to end: solve the transformed cube, map the moves back, and check the
original cube is solved.

## Measurements (practice set, local machine)

| configuration | score | wall |
|---|---|---|
| house baseline, first solution ≤ 22 | 564,967 | ~2 s |
| one orientation, 5M nodes | 637,656 | ~4 s |
| one orientation, 50M nodes | 670,078 | ~23 s |
| 24 orientations × 2M nodes | 684,838 | ~33 s |
| **24 orientations + 24 inverse × 1M nodes** | **703,035** | **~34 s** |
| 48 attempts × 5M nodes (hardest cubes only) | no gain on the stuck cubes | — |

Practice-set lengths for the submitted configuration, with par in brackets:
i001 16 (14), i002 20 (15), i003 18 (14), i004 20 (14), i005 18 (16),
i006 19 (14), i007 20 (14), i008 19 (15), i009 20 (16), i010 17 (15).
Two runs of the program on the practice set write byte-identical outputs.

## Limits

- i004 and i007 stay at 20 moves (par 14) in every configuration tried,
  including 5M nodes per attempt: two-phase search from any orientation or
  its inverse does not find a shorter solution for them within these budgets.
  A materially shorter answer for those cubes would need a different search
  (for example an optimal solver), which does not fit the 60 s wall in plain
  Node.js.
- The scored set is drawn after the deadline, so the practice score is a
  guide, not a promise: the same search on a new set should land in the same
  range, but individual cubes vary.
