// Pure helpers for page/spread maths and the curled-page deformation.
// No React or three.js imports so they can be unit-tested.

/** Number of leaves (sheets) for a page count. Leaf i shows page 2i+1 front, 2i+2 back. */
export const leafCount = (pages: number) => Math.ceil(pages / 2);

/** Pages visible for a given number of turned leaves. */
export function visiblePages(flipped: number, pages: number): number[] {
  if (flipped <= 0) return [1];
  if (flipped >= leafCount(pages)) return [pages];
  return [2 * flipped, 2 * flipped + 1];
}

export function spreadLabel(flipped: number, pages: number) {
  const v = visiblePages(flipped, pages);
  return `${v.join("–")} / ${pages}`;
}

/** Leaves to turn so that page n is visible. */
export function flippedForPage(n: number, pages: number) {
  const clamped = Math.max(1, Math.min(pages, Math.round(n)));
  return Math.min(leafCount(pages), Math.floor(clamped / 2));
}

/** Parses "#page-14" into a page number. */
export function parsePageHash(hash: string): number | null {
  const m = /page-(\d+)/.exec(hash);
  return m ? Number(m[1]) : null;
}

export const COLS = 36;
export const ROWS = 10;

/**
 * Writes bent positions into `pos` for a leaf grid (COLS+1 x ROWS+1).
 * p: 0 = flat on the right, 1 = flat on the left. dir: +1 forward, -1 backward.
 * corner: -1 bottom grabbed, +1 top grabbed, 0 none. z: stack height of the leaf.
 */
export function bendLeaf(
  pos: Float32Array,
  W: number,
  H: number,
  p: number,
  dir: number,
  corner: number,
  z: number,
) {
  const base = p * Math.PI;
  const lift = Math.sin(p * Math.PI);
  const ds = W / COLS;
  let k = 0;
  for (let j = 0; j <= ROWS; j++) {
    const v = j / ROWS;
    const cornerF = 1 + 0.9 * corner * (v - 0.5) * 2;
    const curl = lift * 0.9 * Math.max(0.2, cornerF);
    let x = 0, zz = 0;
    for (let i = 0; i <= COLS; i++) {
      const s = i / COLS;
      // spine crease: the page dips into the gutter near the spine
      const crease = Math.min(1, s / 0.05);
      const zc = z * (0.25 + 0.75 * crease * crease * (3 - 2 * crease));
      pos[k++] = x;
      pos[k++] = (v - 0.5) * H;
      pos[k++] = zz + zc;
      const theta = base - dir * curl * s * s;
      x += Math.cos(theta) * ds;
      zz += Math.sin(theta) * ds;
    }
  }
}
