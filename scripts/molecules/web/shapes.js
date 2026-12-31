// The shapes of the molecules, in angstroms (a ten-billionth of a meter). dna.js has that of DNA.
// A shape is { atoms: [[element, x, y, z], …], bonds: [[atom, atom, order], …] }, with atoms counted from 0.
//
// Water, carbon dioxide, methane, ammonia, benzene and buckminsterfullerene are worked out here from their measured
// bond lengths and angles. The others are the computed 3D coordinates of PubChem, by the CID over each.
const { sin, cos, sqrt, PI, hypot } = Math;
const degrees = (a) => a * PI / 180;

// PubChem's atoms, and its bonds with atoms counted from 1: 1-2 is a single bond, 1=2 a double one.
const read = (atoms, bonds) => ({
  atoms: atoms.trim().split(/,\s*/).map((a) => a.split(' ').map((v, i) => (i ? Number(v) : v))),
  bonds: bonds.trim().split(/\s+/).map((b) => [...b.split(/[-=]/).map((n) => n - 1), b.includes('=') ? 2 : 1]),
});

// Two bonds of 0.957 Å that meet at 104.5°.
function water() {
  const length = 0.957, half = degrees(104.5 / 2), x = length * sin(half), y = -length * cos(half);
  return { atoms: [['O', 0, 0, 0], ['H', -x, y, 0], ['H', x, y, 0]], bonds: [[0, 1, 1], [0, 2, 1]] };
}

// A straight line, with two double bonds of 1.16 Å.
const carbonDioxide = () => ({ atoms: [['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] });

// A carbon in the middle of a tetrahedron, 1.087 Å from each hydrogen. One bond points up.
function methane() {
  const length = 1.087, y = -length / 3, r = length * sqrt(8) / 3;
  const atoms = [['C', 0, 0, 0], ['H', 0, length, 0]];
  for (const a of [90, 210, 330].map(degrees)) atoms.push(['H', r * cos(a), y, r * sin(a)]);
  return { atoms, bonds: [1, 2, 3, 4].map((i) => [0, i, 1]) };
}

// A low pyramid: three bonds of 1.012 Å, each two of them at 106.7°.
function ammonia() {
  const length = 1.012, r = length * sin(degrees(106.7 / 2)) * 2 / sqrt(3), y = -sqrt(length * length - r * r);
  const atoms = [['N', 0, 0, 0]];
  for (const a of [90, 210, 330].map(degrees)) atoms.push(['H', r * cos(a), y, r * sin(a)]);
  return { atoms, bonds: [1, 2, 3].map((i) => [0, i, 1]) };
}

// A flat ring with six sides of 1.397 Å, and a hydrogen 1.084 Å out from each carbon.
function benzene() {
  const side = 1.397, atoms = [], bonds = [];
  for (let i = 0; i < 6; i++) atoms.push(['C', side * cos(i * PI / 3), side * sin(i * PI / 3), 0]);
  for (let i = 0; i < 6; i++) atoms.push(['H', (side + 1.084) * cos(i * PI / 3), (side + 1.084) * sin(i * PI / 3), 0]);
  for (let i = 0; i < 6; i++) bonds.push([i, (i + 1) % 6, i % 2 ? 1 : 2], [i, i + 6, 1]);
  return { atoms, bonds };
}

// An icosahedron with its 12 corners cut off, which leaves 12 pentagons and 20 hexagons. The sides of the pentagons are
// the longer bonds, 1.458 Å, and those between two hexagons the shorter ones, 1.401 Å.
function buckminsterfullerene() {
  const long = 1.458, short = 1.401, edge = 2 * long + short, g = (1 + sqrt(5)) / 2, corners = [];
  for (const a of [-1, 1]) for (const b of [-g, g]) corners.push([0, a, b], [a, b, 0], [b, 0, a]);
  const far = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const atoms = [], bonds = [];
  // One atom near each end of each edge. The corners here are 2 apart.
  for (const p of corners) for (const q of corners) {
    if (Math.abs(far(p, q) - 2) < 0.01) atoms.push(['C', ...p.map((v, k) => (v + (q[k] - v) * long / edge) * edge / 2)]);
  }
  atoms.forEach((a, i) => atoms.forEach((b, j) => {
    const d = far(a.slice(1), b.slice(1));
    if (i < j && d < 1.5) bonds.push([i, j, d < 1.43 ? 2 : 1]);
  }));
  return { atoms, bonds };
}

const SHAPES = {
  water: water(),
  'carbon-dioxide': carbonDioxide(),
  methane: methane(),
  ammonia: ammonia(),
  benzene: benzene(),
  buckminsterfullerene: buckminsterfullerene(),
  // CID 702
  ethanol: read(`
    O -1.171 0.3 0, C -0.046 -0.567 0, C 1.218 0.267 0, H -0.096 -1.212 0.882,
    H -0.095 -1.194 -0.895, H 2.105 -0.372 -0.018, H 1.243 0.931 -0.87, H 1.262 0.905 0.889,
    H -1.129 0.836 0.81`, `
    1-2 1-9 2-3 2-4 2-5 3-6 3-7 3-8`),
  // CID 2519
  caffeine: read(`
    O 0.47 2.569 0.001, O -3.127 -0.444 0, N -0.969 -1.313 0, N 2.218 0.141 0,
    N -1.348 1.08 0, N 1.412 -1.937 0, C 0.858 0.259 -0.001, C 0.39 -1.026 0,
    C 0.031 1.422 -0.001, C -1.906 -0.249 0, C 2.503 -1.2 0, C -1.428 -2.696 0.001,
    C 3.193 1.206 0, C -2.297 2.188 0.001, H 3.516 -1.579 0.001, H -1.045 -3.197 -0.894,
    H -2.519 -2.76 0.001, H -1.045 -3.196 0.896, H 4.199 0.78 0, H 3.047 1.809 -0.899,
    H 3.047 1.808 0.9, H -1.809 3.165 0, H -2.932 2.103 0.888, H -2.935 2.102 -0.885`, `
    1=9 2=10 3-8 3-10 3-12 4-7 4-11 4-13 5-9 5-10 5-14 6-8 6=11 7=8 7-9 11-15 12-16 12-17 12-18 13-19 13-20 13-21
    14-22 14-23 14-24`),
  // CID 2244
  aspirin: read(`
    O 1.233 0.554 0.779, O -0.695 -2.715 -0.75, O 0.796 -2.184 0.869, O 1.781 0.81 -1.482,
    C -0.086 0.609 0.44, C -0.793 -0.551 0.124, C -0.729 1.846 0.413, C -2.143 -0.474 -0.218,
    C -2.079 1.924 0.071, C -2.785 0.764 -0.245, C -0.141 -1.854 0.148, C 2.109 0.671 -0.311,
    C 3.53 0.6 0.164, H -0.185 2.755 0.659, H -2.725 -1.361 -0.456, H -2.58 2.887 0.051,
    H -3.837 0.824 -0.509, H 3.729 1.418 0.859, H 4.205 0.697 -0.692, H 3.711 -0.366 0.643,
    H -0.256 -3.592 -0.734`, `
    1-5 1-12 2-11 2-21 3=11 4=12 5-6 5=7 6=8 6-11 7-9 7-14 8-10 8-15 9=10 9-16 10-17 12-13 13-18 13-19 13-20`),
  // CID 64689
  glucose: read(`
    O -0.668 1.159 0.257, O -0.887 -2.448 -0.339, O 1.862 -2.069 0.47, O 2.861 0.541 -0.462,
    O 1.122 2.655 0.257, O -3.374 0.972 -0.186, C -0.373 -1.247 0.23, C 1.086 -1.071 -0.194,
    C -1.221 -0.062 -0.237, C 1.608 0.315 0.184, C 0.639 1.413 -0.253, C -2.655 -0.158 0.274,
    H -0.425 -1.352 1.321, H 1.207 -1.249 -1.27, H -1.255 -0.01 -1.334, H 1.795 0.36 1.264,
    H 0.597 1.514 -1.344, H -2.692 -0.153 1.369, H -3.156 -1.058 -0.092, H -0.851 -2.361 -1.307,
    H 1.497 -2.936 0.22, H 2.716 0.499 -1.423, H 1.488 2.503 1.145, H -2.919 1.765 0.144`, `
    1-9 1-11 2-7 2-20 3-8 3-21 4-10 4-22 5-11 5-23 6-12 6-24 7-8 7-9 7-13 8-10 8-14 9-12 9-15 10-11 10-16 11-17
    12-18 12-19`),
  // CID 54670067
  'vitamin-c': read(`
    O 0.093 -1.107 0.644, O -1.344 0.089 -1.386, O 0.839 2.39 0.284, O -3.893 -0.204 -0.333,
    O 3.022 0.57 -0.606, O 1.992 -2.156 -0.138, C -0.34 0.262 0.785, C -1.606 0.459 -0.033,
    C 0.821 1.026 0.289, C -2.746 -0.408 0.486, C 1.808 0.227 -0.105, C 1.354 -1.148 0.111,
    H -0.515 0.461 1.848, H -1.916 1.509 -0.043, H -2.499 -1.474 0.435, H -3.001 -0.146 1.518,
    H -1.1 -0.852 -1.399, H 0.004 2.696 0.678, H -4.602 -0.764 0.026, H 3.502 -0.257 -0.786`, `
    1-7 1-12 2-8 2-17 3-9 3-18 4-10 4-19 5-11 5-20 6=12 7-8 7-9 7-13 8-10 8-14 9=11 10-15 10-16 11-12`),
};
