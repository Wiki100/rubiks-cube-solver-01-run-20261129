// Rubik's cube model, written from scratch for this entry.
// Faces U,R,F,D,L,B; facelet string is Kociemba's order: 54 letters, faces in
// that order, nine facelets each, read row by row as seen from outside the
// cube with U up for R, F, L and B, F at the bottom of U's picture and F at
// the top of D's. The solved cube is U*9 R*9 F*9 D*9 L*9 B*9.
// A move is a face letter, optionally 2 (half turn) or ' (counter-quarter);
// each counts one move in the half-turn metric.

export const FACES = 'URFDLB';

// ---- 3D geometry of the facelets (derived from the net in the header) ----
// Coordinates: x right, y up, z out of the F face. Each facelet has a
// position (a corner/edge/centre of the cube surface) and an outward normal.
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
// Row direction (row index grows this way) and column direction per face.
const ROWV = [[0, 0, 1], [0, -1, 0], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
const COLV = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
const vkey = (p, n) => p.join(',') + '|' + n.join(',');
const FACELET = []; // {pos, n} per facelet index
for (let f = 0; f < 6; f++)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      FACELET.push({
        pos: [0, 1, 2].map((k) => NORMALS[f][k] + (c - 1) * COLV[f][k] + (r - 1) * ROWV[f][k]),
        n: NORMALS[f],
      });
const FACELET_BY_KEY = new Map(FACELET.map((fl, i) => [vkey(fl.pos, fl.n), i]));

// Rotate a vector by +90 degrees about a coordinate axis (right-hand rule).
function rot90(v, axis) {
  const [x, y, z] = v;
  if (axis === 0) return [x, -z, y]; // about +x
  if (axis === 1) return [z, y, -x]; // about +y
  return [-y, x, z]; // about +z
}
// A clockwise quarter turn of a face, as seen from outside it, is a -90
// degree rotation about the face's outward normal.
function turnMatrix(face) {
  const n = NORMALS[face];
  const axis = n[0] !== 0 ? 0 : n[1] !== 0 ? 1 : 2;
  const sign = n[axis]; // +1: -90 about +axis; -1: -90 about -axis = +90 about +axis
  const R = (v) => rot90(v, axis);
  // -90 about axis = +90 three times; +90 about axis = once.
  return sign === 1 ? (v) => R(R(R(v))) : R;
}

// Facelet permutation of one clockwise quarter turn of `face`:
// newPos[newIdx] = oldIdx (the sticker at oldIdx moves to newIdx). Only the
// facelets of the turning layer (positions on the face's plane) move.
function faceletPerm(face) {
  const R = turnMatrix(face);
  const n = NORMALS[face];
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    const inLayer = FACELET[i].pos[0] * n[0] + FACELET[i].pos[1] * n[1] + FACELET[i].pos[2] * n[2] === 1;
    if (!inLayer) { perm[i] = i; continue; }
    const p2 = R(FACELET[i].pos);
    const n2 = R(FACELET[i].n);
    perm[FACELET_BY_KEY.get(vkey(p2, n2))] = i;
  }
  return perm;
}
const applyPerm = (s, perm) => {
  const t = new Array(54);
  for (let j = 0; j < 54; j++) t[j] = s[perm[j]];
  return t.join('');
};

// ---- cubies ----
// Corners URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB; edges UR, UF, UL, UB, DR,
// DF, DL, DB, FR, FL, BL, BR. Each cubie is named by its three (two) facelet
// positions, in the order the net lists them.
const f = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [f('U', 9), f('R', 1), f('F', 3)], [f('U', 7), f('F', 1), f('L', 3)],
  [f('U', 1), f('L', 1), f('B', 3)], [f('U', 3), f('B', 1), f('R', 3)],
  [f('D', 3), f('F', 9), f('R', 7)], [f('D', 1), f('L', 9), f('F', 7)],
  [f('D', 7), f('B', 9), f('L', 7)], [f('D', 9), f('R', 9), f('B', 7)],
];
const EDGE_FACELET = [
  [f('U', 6), f('R', 2)], [f('U', 8), f('F', 2)], [f('U', 4), f('L', 2)], [f('U', 2), f('B', 2)],
  [f('D', 6), f('R', 8)], [f('D', 2), f('F', 8)], [f('D', 4), f('L', 8)], [f('D', 8), f('B', 8)],
  [f('F', 6), f('R', 4)], [f('F', 4), f('L', 6)], [f('B', 6), f('L', 4)], [f('B', 4), f('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

/** A cube in cubie form: cp, co (8 corners), ep, eo (12 edges). */
export class Cube {
  constructor(o) {
    this.cp = o ? o.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = o ? o.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = o ? o.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = o ? o.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  clone() { return new Cube(this); }
  cornerMultiply(m) {
    const cp = new Array(8), co = new Array(8);
    for (let to = 0; to < 8; to++) {
      const from = m.cp[to];
      cp[to] = this.cp[from];
      co[to] = (this.co[from] + m.co[to]) % 3;
    }
    this.cp = cp; this.co = co;
    return this;
  }
  edgeMultiply(m) {
    const ep = new Array(12), eo = new Array(12);
    for (let to = 0; to < 12; to++) {
      const from = m.ep[to];
      ep[to] = this.ep[from];
      eo[to] = (this.eo[from] + m.eo[to]) % 2;
    }
    this.ep = ep; this.eo = eo;
    return this;
  }
  /** Applies move number m (face x 3 + power: 0 quarter, 1 half, 2 counter-quarter). */
  turn(m) {
    const face = BASIC[(m / 3) | 0];
    for (let k = 0; k <= m % 3; k++) this.cornerMultiply(face).edgeMultiply(face);
    return this;
  }
  apply(moves) { for (const m of moves) this.turn(m); return this; }
  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
  toFacelets() {
    const out = new Array(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++)
      for (let n = 0; n < 3; n++)
        out[CORNER_FACELET[i][(n + this.co[i]) % 3]] = CORNER_COLOR[this.cp[i]][n];
    for (let i = 0; i < 12; i++)
      for (let n = 0; n < 2; n++)
        out[EDGE_FACELET[i][(n + this.eo[i]) % 2]] = EDGE_COLOR[this.ep[i]][n];
    return out.join('');
  }
  static fromFacelets(s) {
    if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
    for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
    const c = new Cube();
    const seenC = new Set();
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
      if (ori === 3) return null;
      const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
      const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
      const j = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
      if (j < 0 || seenC.has(j)) return null;
      seenC.add(j);
      c.cp[i] = j;
      c.co[i] = ori;
    }
    const seenE = new Set();
    for (let i = 0; i < 12; i++) {
      const a = s[EDGE_FACELET[i][0]];
      const b = s[EDGE_FACELET[i][1]];
      let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
      let o = 0;
      if (j < 0) {
        j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a);
        o = 1;
      }
      if (j < 0 || seenE.has(j)) return null;
      seenE.add(j);
      c.ep[i] = j;
      c.eo[i] = o;
    }
    if (c.toFacelets() !== s) return null;
    return c;
  }
}

// The six face turns as cubie states: a move applied to the solved cube,
// computed from the facelet geometry above (not copied from any table).
export const BASIC = (() => {
  const out = [];
  for (let face = 0; face < 6; face++) {
    const moved = Cube.fromFacelets(applyPerm(SOLVED, faceletPerm(face)));
    if (!moved) throw new Error('geometry error: turn of ' + FACES[face] + ' is no cube');
    out.push(moved);
  }
  return Object.freeze(out);
})();

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function parseMoves(text) {
  const out = [];
  for (const tok of text.split(/\s+/)) {
    if (tok === '') continue;
    const m = /^([URFDLB])([2']?)$/.exec(tok);
    if (m === null) return null;
    out.push(FACES.indexOf(m[1]) * 3 + (m[2] === '' ? 0 : m[2] === '2' ? 1 : 2));
  }
  return out;
}
