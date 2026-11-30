// Rubik's Cube solver for make.fun rubiks-cube-solver-01-run-20261129.
// Kociemba two-phase search (twophase.mjs) over 24 whole-cube orientations
// plus the inverse cube (rotate.mjs), each with a fixed node budget, keeping
// the shortest solution found. Deterministic: every search is cut off by a
// node count, never by the clock, so two runs write identical bytes.
// Node 22, standard library only. Reads $MAKEFUN_INPUT_DIR (default /input),
// writes $MAKEFUN_OUTPUT_DIR (default /output), one solution.txt per cube.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, invertCube, invertMoves, rotatedCubeString, unrotateMove } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fixed node budget per attempt: 48 attempts (24 orientations, then the same
// 24 on the inverse cube) x 1,000,000 nodes. Locally about 3.5 s a cube,
// well inside the 60 s wall for the set of ten.
const NODES = 1_000_000;
const MAX_LENGTH = 22;

initTables();

for (const id of readdirSync(I).sort()) {
  const scr = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const orig = Cube.fromFacelets(scr);
  if (orig === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  const consider = (moves) => {
    if (moves && (!best || moves.length < best.length)) best = moves;
  };
  // The cube itself, then its 24 orientations (rotation 0 is the identity,
  // so this also covers the unrotated view).
  consider(solve(orig, { maxLength: MAX_LENGTH, nodes: NODES }).moves);
  for (const rot of ROTATIONS) {
    const rc = Cube.fromFacelets(rotatedCubeString(scr, rot));
    consider(solve(rc, { maxLength: MAX_LENGTH, nodes: NODES }).moves?.map((m) => unrotateMove(m, rot)));
    if (best && best.length <= 16) break;
  }
  // The inverse cube, same 24 orientations; invert each solution back.
  if (!best || best.length > 16) {
    const inv = invertCube(orig);
    const invStr = inv.toFacelets();
    const r0 = solve(inv, { maxLength: MAX_LENGTH, nodes: NODES }).moves;
    if (r0) consider(invertMoves(r0));
    for (const rot of ROTATIONS) {
      const rc = Cube.fromFacelets(rotatedCubeString(invStr, rot));
      const r = solve(rc, { maxLength: MAX_LENGTH, nodes: NODES }).moves;
      if (r) consider(invertMoves(r.map((m) => unrotateMove(m, rot))));
      if (best && best.length <= 16) break;
    }
  }
  // Fallback: a plain first-solution search always answers something.
  if (!best) {
    const r = solve(orig, { maxLength: MAX_LENGTH, nodes: 20_000_000, first: true });
    best = r.moves ?? [];
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
