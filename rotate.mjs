// Whole-cube rotations and cube inversion, written from scratch.
// A rotation is a 3D rotation of the cube; the 24 of them are all det=+1
// signed permutation matrices. Rotating a cube and solving the rotated cube
// gives another candidate solution for the original (moves mapped back
// through the inverse face map); solving the inverse cube and inverting its
// solution gives another. Both multiply the solver's chances within a fixed
// node budget.
import { Cube } from './cube.mjs';

const FACES = 'URFDLB';
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const ROWV = [[0, 0, 1], [0, -1, 0], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
const COLV = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
const key = (p, n) => p.join(',') + '|' + n.join(',');
const FACELETS = [];
for (let f = 0; f < 6; f++)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      FACELETS.push({
        idx: f * 9 + r * 3 + c,
        pos: [0, 1, 2].map((k) => NORMALS[f][k] + (c - 1) * COLV[f][k] + (r - 1) * ROWV[f][k]),
        n: NORMALS[f],
      });
const BY_KEY = new Map(FACELETS.map((fl) => [key(fl.pos, fl.n), fl.idx]));
const matVec = (M, v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);

function* rotations() {
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    let inv = 0;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (p[i] > p[j]) inv++;
    const par = inv % 2 === 0 ? 1 : -1;
    for (const s0 of [1, -1]) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
      if (s0 * s1 * s2 * par !== 1) continue;
      const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      M[0][p[0]] = s0; M[1][p[1]] = s1; M[2][p[2]] = s2;
      yield M;
    }
  }
}

export const ROTATIONS = [];
for (const M of rotations()) {
  const perm = new Array(54); // perm[newIdx] = oldIdx
  for (const fl of FACELETS) {
    const p2 = matVec(M, fl.pos), n2 = matVec(M, fl.n);
    perm[BY_KEY.get(key(p2, n2))] = fl.idx;
  }
  ROTATIONS.push({ perm, M });
}
// facePerm[f] = the face f's normal maps to under M.
function facePermOf(rot) {
  const fp = new Array(6);
  for (let f = 0; f < 6; f++) {
    const n2 = matVec(rot.M, NORMALS[f]);
    fp[f] = NORMALS.findIndex((n) => n[0] === n2[0] && n[1] === n2[1] && n[2] === n2[2]);
  }
  return fp;
}
// Rotate stickers spatially by M, then rename each colour letter C by
// facePerm[C], so the centres are home again: the facelet string of the same
// cube seen from a rotated frame.
export function rotatedCubeString(s, rot) {
  const fp = facePermOf(rot);
  const t = new Array(54);
  for (let j = 0; j < 54; j++) t[j] = s[rot.perm[j]];
  return [...t].map((ch) => FACES[fp[FACES.indexOf(ch)]]).join('');
}
// Map a move from the rotated frame back to the original frame.
export function unrotateMove(m, rot) {
  const fp = facePermOf(rot);
  const inv = new Array(6);
  for (let f = 0; f < 6; f++) inv[fp[f]] = f;
  return inv[(m / 3) | 0] * 3 + (m % 3);
}
// Inverse of a cube in cubie form.
export function invertCube(c) {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { cp[c.cp[i]] = i; co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[c.ep[i]] = i; eo[c.ep[i]] = c.eo[i]; }
  return new Cube({ cp, co, ep, eo });
}
// Invert a move list: reverse the order, invert each power.
export const invertMoves = (ms) =>
  ms.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (m % 3 === 0 ? 2 : m % 3 === 2 ? 0 : 1));
