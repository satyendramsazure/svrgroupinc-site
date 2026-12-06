// Generates the isometric 3D sector illustrations as SVG files in site/assets/art/.
// Run:  node tools/build-sector-art.mjs
// Style: a floating charcoal platform with a gold edge on a dark studio backdrop with a warm gold
// glow; objects in cream and gold, lit from the top-left. Canvas 372×436 (2× the 186×218 photo
// slots it replaces), so it stays sharp at every size the site uses.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'site', 'assets', 'art');
const W = 372, H = 436;

// Brand palette
const C = {
  ink: '#1F1F1D', ink2: '#292927',
  gold: '#B0935C', goldLight: '#D9BE85', goldDeep: '#8C7240', goldDark: '#6E5A33',
  cream: '#F6F4EF', cream2: '#E7E2D9', cream3: '#CFC8BC',
};
const f = (n) => +n.toFixed(1);

// Deterministic pseudo-random numbers, so every build produces the same artwork
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------- Shared pieces ----------

function defs(id) {
  return `
  <defs>
    <radialGradient id="${id}-bg" cx="50%" cy="34%" r="75%">
      <stop offset="0" stop-color="#3A3529"/>
      <stop offset=".45" stop-color="#26241F"/>
      <stop offset="1" stop-color="${C.ink}"/>
    </radialGradient>
    <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${C.gold}" stop-opacity=".42"/>
      <stop offset="1" stop-color="${C.gold}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3B3A35"/>
      <stop offset="1" stop-color="#2C2B27"/>
    </linearGradient>
    <linearGradient id="${id}-cream" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.cream}"/>
      <stop offset=".55" stop-color="${C.cream2}"/>
      <stop offset="1" stop-color="${C.cream3}"/>
    </linearGradient>
    <linearGradient id="${id}-goldv" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.goldLight}"/>
      <stop offset="1" stop-color="${C.goldDeep}"/>
    </linearGradient>
    <linearGradient id="${id}-goldh" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.goldLight}"/>
      <stop offset=".5" stop-color="${C.gold}"/>
      <stop offset="1" stop-color="${C.goldDark}"/>
    </linearGradient>
    <linearGradient id="${id}-inkh" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#4A4840"/>
      <stop offset=".5" stop-color="#2E2D29"/>
      <stop offset="1" stop-color="#1A1917"/>
    </linearGradient>
    <radialGradient id="${id}-goldr" cx="35%" cy="30%" r="80%">
      <stop offset="0" stop-color="#F0DDB0"/>
      <stop offset=".35" stop-color="${C.goldLight}"/>
      <stop offset=".75" stop-color="${C.gold}"/>
      <stop offset="1" stop-color="${C.goldDeep}"/>
    </radialGradient>
    <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="${id}-softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>`;
}

/** Backdrop: dark studio gradient, a warm glow behind the scene and two faint orbit rings. */
function backdrop(id) {
  return `
  <rect width="${W}" height="${H}" fill="url(#${id}-bg)"/>
  <ellipse cx="186" cy="200" rx="170" ry="150" fill="url(#${id}-glow)"/>
  <g fill="none" stroke="${C.cream}" stroke-opacity=".06">
    <circle cx="186" cy="196" r="118"/>
    <circle cx="186" cy="196" r="164"/>
  </g>`;
}

/**
 * Floating isometric platform: top face (diamond), two side faces, gold top edges,
 * and a soft shadow on the "floor" beneath it. cx/cy = centre of the top face.
 */
function platform(id, cx = 186, cy = 300, hw = 124, hh = 62, depth = 20) {
  const T = [cx, cy - hh], R = [cx + hw, cy], B = [cx, cy + hh], L = [cx - hw, cy];
  const d = (p) => `${f(p[0])} ${f(p[1])}`;
  const down = (p) => [p[0], p[1] + depth];
  return `
  <ellipse cx="${cx}" cy="${cy + hh + depth + 26}" rx="${hw * 0.82}" ry="16" fill="#000" opacity=".55" filter="url(#${id}-soft)"/>
  <path d="M${d(L)} L${d(B)} L${d(down(B))} L${d(down(L))} Z" fill="#24231F"/>
  <path d="M${d(B)} L${d(R)} L${d(down(R))} L${d(down(B))} Z" fill="#1A1917"/>
  <path d="M${d(T)} L${d(R)} L${d(B)} L${d(L)} Z" fill="url(#${id}-top)"/>
  <path d="M${d(L)} L${d(T)} L${d(R)}" fill="none" stroke="${C.gold}" stroke-opacity=".7" stroke-width="1.6"/>
  <path d="M${d(L)} L${d(B)} L${d(R)}" fill="none" stroke="${C.goldLight}" stroke-opacity=".9" stroke-width="1.6"/>
  <path d="M${d(down(L))} L${d(down(B))} L${d(down(R))}" fill="none" stroke="${C.gold}" stroke-opacity=".25" stroke-width="1"/>`;
}

const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function svg(id, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="${id}-title">
  <title id="${id}-title">${xmlEscape(title)}</title>${defs(id)}${backdrop(id)}${body}
</svg>
`;
}

// ---------- AgriTech: a bowl of grain beside a tied wheat sheaf ----------

function wheatStalk(base, tip, side, rand) {
  // Stem: gentle curve from base to tip
  const [bx, by] = base, [tx, ty] = tip;
  const mx = (bx + tx) / 2 + side * 10, my = (by + ty) / 2;
  let out = `<path d="M${bx} ${by} Q${f(mx)} ${f(my)} ${tx} ${ty}" fill="none" stroke="${C.gold}" stroke-width="3.2" stroke-linecap="round"/>`;
  // Ear: alternating kernels along the last stretch of the stalk, with fine awns
  const dx = tx - mx, dy = ty - my, len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;          // along the stalk (toward the tip)
  const px = -uy, py = ux;                     // perpendicular
  const angle = (Math.atan2(uy, ux) * 180) / Math.PI + 90;
  for (let i = 0; i < 10; i++) {
    const t = 8 + i * 8;
    const s = i % 2 ? 1 : -1;
    const kx = tx - ux * (84 - t) + px * s * 4.6, ky = ty - uy * (84 - t) + py * s * 4.6;
    const rot = angle + s * 20;
    out += `<ellipse cx="${f(kx)}" cy="${f(ky)}" rx="3.6" ry="8.2" transform="rotate(${f(rot)} ${f(kx)} ${f(ky)})" fill="url(#food-goldv)" stroke="${C.goldDark}" stroke-opacity=".35" stroke-width=".8"/>`;
    // awn: a fine line flicking outward from the kernel tip
    const ax = kx + ux * 9 + px * s * 7, ay = ky + uy * 9 + py * s * 7;
    out += `<path d="M${f(kx + ux * 7)} ${f(ky + uy * 7)} L${f(ax + ux * 14)} ${f(ay + uy * 14)}" stroke="${C.goldLight}" stroke-opacity=".55" stroke-width=".9"/>`;
  }
  // tip kernel
  out += `<ellipse cx="${tx}" cy="${ty}" rx="3.4" ry="7.5" transform="rotate(${f(angle)} ${tx} ${ty})" fill="${C.goldLight}"/>`;
  return out;
}

function food() {
  const id = 'food';
  const rand = rng(7);
  // Bowl (left): rim centre and size, on the platform
  const bx = 160, by = 290, rx = 60, ry = 25, depthB = 44;
  let grains = '';
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.9;
    const gx = bx + Math.cos(a) * rx * r, gy = by + Math.sin(a) * ry * r;
    const c = rand() < 0.65 ? C.goldLight : (rand() < 0.5 ? C.gold : C.cream2);
    grains += `<ellipse cx="${f(gx)}" cy="${f(gy)}" rx="${f(2.2 + rand() * 1.2)}" ry="${f(1.4 + rand() * 0.6)}" fill="${c}" opacity="${f(0.75 + rand() * 0.25)}"/>`;
  }
  const bowl = `
  <ellipse cx="${bx}" cy="${by + depthB - 4}" rx="${rx * 0.78}" ry="${ry * 0.7}" fill="#000" opacity=".45" filter="url(#${id}-softer)"/>
  <path d="M${bx - rx} ${by} A${rx} ${depthB + 4} 0 0 0 ${bx + rx} ${by} Z" fill="url(#${id}-cream)"/>
  <path d="M${bx - rx + 10} ${by + 8} A${rx - 10} ${depthB - 6} 0 0 0 ${bx - 8} ${by + depthB - 1}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="${bx}" cy="${by}" rx="${rx}" ry="${ry}" fill="${C.cream}"/>
  <ellipse cx="${bx}" cy="${by + 2}" rx="${rx - 7}" ry="${ry - 5}" fill="${C.goldDeep}"/>
  <ellipse cx="${bx}" cy="${by - 3}" rx="${rx - 9}" ry="${ry - 9}" fill="${C.gold}" opacity=".9"/>
  ${grains}
  <ellipse cx="${bx}" cy="${by}" rx="${rx}" ry="${ry}" fill="none" stroke="${C.cream3}" stroke-width="1.2"/>`;

  // Wheat sheaf (right): three stalks tied with a gold band
  const base = [246, 290];
  const stalks = [
    wheatStalk([base[0] - 4, base[1]], [216, 126], -1, rand),
    wheatStalk([base[0] + 6, base[1]], [284, 132], 1, rand),
    wheatStalk([base[0], base[1]], [252, 106], 0.2, rand),
  ].join('');
  const sheaf = `
  <ellipse cx="${base[0] + 2}" cy="${base[1] + 4}" rx="22" ry="8" fill="#000" opacity=".45" filter="url(#${id}-softer)"/>
  ${stalks}
  <path d="M${base[0] - 10} ${base[1] - 44} q12 -5 22 0 v8 q-12 5 -22 0 z" fill="url(#${id}-goldv)" stroke="${C.goldDark}" stroke-opacity=".5" stroke-width=".8"/>
  <path d="M${base[0] - 10} ${base[1] - 40} q12 -5 22 0" fill="none" stroke="${C.goldLight}" stroke-opacity=".8" stroke-width="1"/>`;

  return svg(id, 'AgriTech: a bowl of grain beside a wheat sheaf', platform(id) + sheaf + bowl);
}

// ---------- 3D helpers ----------
// Platform space: x, y in [-1, 1] across the platform's top face, z in pixels upward.
// +x runs toward the lower right of the screen, +y toward the lower left. Lit from the top-left,
// so for a box the top is lightest, the y = y1 face ("left") is mid and the x = x1 face ("right") darkest.
const P = (x, y, z = 0) => [186 + (x - y) * 62, 300 + (x + y) * 31 - z];
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (pts, attrs) => `<path d="M${pts.map(pt).join(' L')} Z" ${attrs}/>`;
const line = (pts, attrs) => `<path d="M${pts.map(pt).join(' L')}" fill="none" ${attrs}/>`;
const ISO_RX = 87.7, ISO_RY = 43.8; // screen radii of a radius-1 circle lying on the platform

const FACES = {
  cream: { top: C.cream, left: C.cream2, right: C.cream3 },
  gold: { top: C.goldLight, left: C.gold, right: C.goldDeep },
  ink: { top: '#3E3D38', left: '#2E2D29', right: '#21201D' },
};

function box(x0, y0, x1, y1, z0, z1, faces, edge) {
  const l = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
  const r = [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)];
  const t = [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)];
  let s = poly(l, `fill="${faces.left}"`) + poly(r, `fill="${faces.right}"`) + poly(t, `fill="${faces.top}"`);
  if (edge) s += line([P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1)], `stroke="${edge}" stroke-width="1.2" stroke-linejoin="round"`);
  return s;
}

/** Upright cylinder standing on (x, y) from z0 to z1. */
function cyl(x, y, r, z0, z1, { top, side, edge }) {
  const [cx, cb] = P(x, y, z0), ct = cb - (z1 - z0);
  const rx = r * ISO_RX, ry = r * ISO_RY;
  return `<path d="M${f(cx - rx)} ${f(ct)} L${f(cx - rx)} ${f(cb)} A${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(cb)} L${f(cx + rx)} ${f(ct)} Z" fill="${side}"/>` +
    `<ellipse cx="${f(cx)}" cy="${f(ct)}" rx="${f(rx)}" ry="${f(ry)}" fill="${top}"${edge ? ` stroke="${edge}" stroke-width="1.2"` : ''}/>`;
}

/** Draw in platform coordinates on a horizontal plane at height z (strokes must be non-scaling). */
const ground = (z, inner) => `<g transform="translate(0 ${-z}) matrix(62 31 -62 31 186 300)">${inner}</g>`;
const NS = 'vector-effect="non-scaling-stroke"';

/** Soft contact shadow on the platform under (x, y). */
function contact(id, x, y, rx, ry, op = 0.5) {
  const [cx, cy] = P(x, y, 0);
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${rx}" ry="${ry}" fill="#000" opacity="${op}" filter="url(#${id}-softer)"/>`;
}

/** Small four-point gold sparkle. */
const sparkle = (x, y, s, op = 0.8) =>
  `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z" fill="${C.goldLight}" opacity="${op}"/>`;

/** Circle path (in whatever coordinates it is drawn in). */
const circ = (cx, cy, r) => `M${f(cx - r)} ${f(cy)} a${r} ${r} 0 1 0 ${f(2 * r)} 0 a${r} ${r} 0 1 0 ${f(-2 * r)} 0 Z`;

// ---------- Consumer: folded bedsheets tied with gold ribbon, toothbrushes in a cup ----------

function toothbrush(base, tip, handle, bristle) {
  const [bx, by] = base, [tx, ty] = tip;
  const len = Math.hypot(tx - bx, ty - by), ux = (tx - bx) / len, uy = (ty - by) / len, px = -uy, py = ux;
  const neck = [tx - ux * 30, ty - uy * 30];
  const ang = (Math.atan2(uy, ux) * 180) / Math.PI;
  let s = `<path d="M${f(bx)} ${f(by)} L${f(neck[0])} ${f(neck[1])}" stroke="${handle}" stroke-width="8" stroke-linecap="round"/>`;
  s += `<path d="M${f(neck[0])} ${f(neck[1])} L${f(tx)} ${f(ty)}" stroke="${handle}" stroke-width="5.5" stroke-linecap="round"/>`;
  s += `<path d="M${f(bx + px * 2)} ${f(by + py * 2)} L${f(neck[0] + px * 2)} ${f(neck[1] + py * 2)}" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>`;
  // bristle block on the side of the head
  const hx = tx - ux * 12 + px * 7, hy = ty - uy * 12 + py * 7;
  s += `<rect x="${f(hx - 11)}" y="${f(hy - 4)}" width="22" height="8" rx="2" transform="rotate(${f(ang)} ${f(hx)} ${f(hy)})" fill="${bristle}"/>`;
  for (let i = -8; i <= 8; i += 4) s += `<path d="M${f(hx + ux * i - px * 3)} ${f(hy + uy * i - py * 3)} L${f(hx + ux * i + px * 4)} ${f(hy + uy * i + py * 4)}" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`;
  return s;
}

function essentials() {
  const id = 'essentials';
  let s = contact(id, 0.35, -0.36, 74, 28, 0.55);
  // Folded bedsheets
  const x0 = -0.05, x1 = 0.75, y0 = -0.72, y1 = -0.04;
  const sheets = [
    { z0: 0, z1: 20, faces: FACES.cream, d: 0 },
    { z0: 20, z1: 40, faces: { top: '#F1EDE5', left: '#E0DACF', right: '#C7BFB2' }, d: 0.03 },
    { z0: 40, z1: 60, faces: FACES.cream, d: -0.02 },
  ];
  for (const L of sheets) {
    const a = x0 + L.d, b = x1 + L.d;
    s += box(a, y0, b, y1, L.z0, L.z1, L.faces);
    s += line([P(a, y1, L.z1 - 3), P(b, y1, L.z1 - 3), P(b, y0, L.z1 - 3)], `stroke="#fff" stroke-opacity=".4" stroke-width="2"`);
    s += line([P(a, y1, L.z0 + 2), P(b, y1, L.z0 + 2), P(b, y0, L.z0 + 2)], `stroke="#000" stroke-opacity=".16" stroke-width="3"`);
    s += line([P(a, y1, L.z0 + 6), P(b, y1, L.z0 + 6), P(b, y0, L.z0 + 6)], `stroke="${C.gold}" stroke-width="1.6"`);
  }
  // Gold ribbon around the stack, with a bow on top
  const ra = 0.3, rb = 0.4, top = 60;
  s += poly([P(ra, y1, 0), P(rb, y1, 0), P(rb, y1, top), P(ra, y1, top)], `fill="${C.gold}"`);
  s += poly([P(ra, y0, top + 0.5), P(rb, y0, top + 0.5), P(rb, y1, top + 0.5), P(ra, y1, top + 0.5)], `fill="${C.goldLight}"`);
  const bow = P(0.35, -0.38, top + 2);
  s += `<ellipse cx="${f(bow[0] - 11)}" cy="${f(bow[1] - 4)}" rx="12" ry="6.5" transform="rotate(-18 ${f(bow[0] - 11)} ${f(bow[1] - 4)})" fill="none" stroke="${C.gold}" stroke-width="4.5"/>`;
  s += `<ellipse cx="${f(bow[0] + 11)}" cy="${f(bow[1] - 4)}" rx="12" ry="6.5" transform="rotate(18 ${f(bow[0] + 11)} ${f(bow[1] - 4)})" fill="none" stroke="${C.goldDeep}" stroke-width="4.5"/>`;
  s += `<ellipse cx="${f(bow[0])}" cy="${f(bow[1] - 2)}" rx="5" ry="4" fill="${C.goldLight}"/>`;

  // Soap bar with bubbles
  s += contact(id, 0.48, 0.48, 26, 9, 0.45);
  s += box(0.32, 0.34, 0.64, 0.6, 0, 13, FACES.gold, C.goldLight);
  const sp = P(0.48, 0.47, 13);
  s += [[-14, -14, 4], [-4, -24, 5.5], [8, -16, 3.5], [3, -38, 3]].map(([dx, dy, r]) =>
    `<circle cx="${f(sp[0] + dx)}" cy="${f(sp[1] + dy)}" r="${r}" fill="${C.cream}" fill-opacity=".12" stroke="${C.cream}" stroke-opacity=".6" stroke-width="1"/>`).join('');

  // Cup with two toothbrushes
  const cx = -0.48, cy = 0.34, R = 0.2, Hc = 62;
  const [ux, ub] = P(cx, cy, 0), ut = ub - Hc, rx = R * ISO_RX, ry = R * ISO_RY;
  s += contact(id, cx, cy, 30, 11, 0.5);
  s += `<ellipse cx="${f(ux)}" cy="${f(ut)}" rx="${f(rx)}" ry="${f(ry)}" fill="#2A2620"/>`;
  s += toothbrush([ux + 2, ut + 6], [ux + 30, ut - 98], C.ink2, C.gold);
  s += toothbrush([ux - 2, ut + 6], [ux - 24, ut - 108], C.cream, C.goldLight);
  s += `<path d="M${f(ux - rx)} ${f(ut)} A${f(rx)} ${f(ry)} 0 0 0 ${f(ux + rx)} ${f(ut)} L${f(ux + rx)} ${f(ub)} A${f(rx)} ${f(ry)} 0 0 1 ${f(ux - rx)} ${f(ub)} Z" fill="url(#${id}-goldh)"/>`;
  s += `<path d="M${f(ux - rx + 8)} ${f(ut + 12)} V${f(ub - 6)}" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>`;
  s += `<ellipse cx="${f(ux)}" cy="${f(ut)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${C.goldLight}" stroke-width="3"/>`;
  s += sparkle(292, 176, 6) + sparkle(70, 196, 4.5, 0.5);

  return svg(id, 'Consumer: folded bedsheets, soap and toothbrushes in a cup', platform(id) + s);
}

// ---------- AI & Enterprise: a microchip with gold circuit traces ----------

function technology() {
  const id = 'technology';
  const rand = rng(11);
  const Hh = 0.52, T = 0.66, PIN = [-0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39];
  let traces = '';
  // Each pin runs a trace outward, bends 45° and ends in a pad
  const sides = [
    (p) => [[p, -T], [0, -1]], (p) => [[-T, p], [-1, 0]],
    (p) => [[p, T], [0, 1]], (p) => [[T, p], [1, 0]],
  ];
  for (const side of sides) {
    PIN.forEach((p, i) => {
      if (rand() < 0.22) return;
      const [[sx, sy], [dx, dy]] = side(p);
      const a = 0.05 + rand() * 0.08, b = Math.min(0.2, 0.92 - Math.abs(sx * dx + sy * dy) - a);
      const bend = (i < 3 ? -1 : 1) * (p === 0 ? 0 : 1);
      const mx = sx + dx * a, my = sy + dy * a;
      const ex = mx + dx * b + (dx ? 0 : bend * b), ey = my + dy * b + (dy ? 0 : bend * b);
      traces += `<path d="M${f(sx)} ${f(sy)} L${f(mx)} ${f(my)} L${f(ex)} ${f(ey)}" fill="none" stroke="${C.gold}" stroke-width="2" stroke-linejoin="round" ${NS}/>`;
      traces += `<circle cx="${f(ex)}" cy="${f(ey)}" r=".032" fill="${C.goldLight}"/><circle cx="${f(ex)}" cy="${f(ey)}" r=".055" fill="none" stroke="${C.gold}" stroke-opacity=".6" stroke-width="1" ${NS}/>`;
    });
  }
  let s = ground(0.5, traces);
  // Back pins (behind the chip body)
  for (const p of PIN) s += box(p - 0.03, -T, p + 0.03, -Hh, 4, 9, FACES.gold) + box(-T, p - 0.03, -Hh, p + 0.03, 4, 9, FACES.gold);
  s += contact(id, 0, 0, 80, 30, 0.55);
  s += box(-Hh, -Hh, Hh, Hh, 0, 22, FACES.ink, C.goldDeep);
  // Front pins
  for (const p of PIN) s += box(p - 0.03, Hh, p + 0.03, T, 4, 9, FACES.gold) + box(Hh, p - 0.03, T, p + 0.03, 4, 9, FACES.gold);
  // Die with an etched grid and a warm glow
  s += `<ellipse cx="186" cy="${f(P(0, 0, 29)[1])}" rx="74" ry="30" fill="${C.goldLight}" opacity=".35" filter="url(#${id}-soft)"/>`;
  s += box(-0.28, -0.28, 0.28, 0.28, 22, 29, FACES.gold, C.goldLight);
  let grid = '';
  for (const g of [-0.14, 0, 0.14]) grid += `<path d="M${g} -0.23 V0.23 M-0.23 ${g} H0.23" stroke="${C.goldDeep}" stroke-opacity=".6" stroke-width="1" ${NS}/>`;
  s += ground(29, grid + `<path d="M-0.08 -0.08 H0.08 V0.08 H-0.08 Z" fill="${C.goldDeep}" fill-opacity=".45"/>`);
  s += ground(22.5, `<circle cx="-0.42" cy="0.42" r=".035" fill="${C.cream}" fill-opacity=".7"/>`);
  // Floating data cubes
  s += box(-0.68, -0.18, -0.58, -0.08, 74, 84, FACES.cream) + box(0.5, 0.06, 0.58, 0.14, 96, 104, FACES.gold) + box(0.02, -0.66, 0.1, -0.58, 124, 132, FACES.cream);
  s += sparkle(296, 150, 6) + sparkle(78, 170, 4.5, 0.5);

  return svg(id, 'AI & Enterprise: a microchip with gold circuit traces', platform(id) + s);
}

// ---------- Fintech: stacks of gold coins beside a floating payment card ----------
function coinStack(x, y, n, r = 0.19) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const z0 = i * 6;
    s += cyl(x, y, r, z0, z0 + 6, { top: C.goldLight, side: i % 2 ? C.goldDeep : C.gold, edge: i === n - 1 ? C.goldDeep : null });
  }
  // Embossed ring on the top coin
  const [cx, cy] = P(x, y, n * 6);
  s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(r * ISO_RX * 0.62)}" ry="${f(r * ISO_RY * 0.62)}" fill="none" stroke="${C.goldDeep}" stroke-opacity=".7" stroke-width="1.2"/>`;
  return s;
}

function fintech() {
  const id = 'fintech';
  let s = '';
  // Back to front (by x + y)
  const stacks = [[-0.42, -0.42, 7], [0.12, -0.5, 11], [-0.55, 0.08, 4], [-0.08, -0.05, 15]];
  stacks.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (const [x, y] of stacks) s += contact(id, x, y, 26, 11, 0.5);
  for (const [x, y, n] of stacks) s += coinStack(x, y, n);
  // A payment card floating at the front right, with a gold chip and stripe
  s += contact(id, 0.55, 0.5, 46, 16, 0.35);
  s += box(0.3, 0.28, 0.82, 0.68, 30, 34, FACES.cream, C.gold);
  s += ground(34.5, `<path d="M0.36 0.33 H0.76 V0.4 H0.36 Z" fill="${C.goldDeep}" fill-opacity=".55"/>` +
    `<path d="M0.4 0.47 H0.52 V0.57 H0.4 Z" fill="${C.goldLight}" stroke="${C.goldDeep}" stroke-width="1" ${NS}/>`);
  // Rising trend line above the stacks
  s += `<path d="M84 150 L132 128 L170 138 L230 92 L272 78" fill="none" stroke="${C.goldLight}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
  s += `<path d="M262 72 L276 77 L268 89" fill="none" stroke="${C.goldLight}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
  s += sparkle(300, 132, 6) + sparkle(70, 196, 4.5, 0.5);
  return svg(id, 'Fintech: stacks of gold coins beside a payment card', platform(id) + s);
}

// ---------- Mobility: a car on a route marked with gold waypoints ----------
/** A wheel standing in the plane y = yPlane (the visible "left" side), centred at (x, z). */
function wheel(x, yPlane, z, rPx) {
  const [tx, ty] = P(0, yPlane, 0);
  const u = x * 62;
  return `<g transform="matrix(1 .5 0 -1 ${f(tx)} ${f(ty)})">` +
    `<circle cx="${f(u)}" cy="${z}" r="${rPx}" fill="#1A1917" stroke="${C.goldDeep}" stroke-width="1.5" ${NS}/>` +
    `<circle cx="${f(u)}" cy="${z}" r="${f(rPx * 0.45)}" fill="${C.gold}"/></g>`;
}

function mobility() {
  const id = 'mobility';
  // Route: a dashed path across the platform with waypoints
  let route = `<path d="M-0.85 0.55 C-0.3 0.6 -0.2 -0.75 0.85 -0.55" fill="none" stroke="${C.gold}" stroke-opacity=".75" stroke-width="2" stroke-dasharray="6 6" ${NS}/>`;
  route += `<circle cx="-0.85" cy="0.55" r=".05" fill="${C.goldLight}"/><circle cx="0.85" cy="-0.55" r=".05" fill="${C.goldLight}"/>`;
  let s = ground(0.5, route);
  // Back wheels (far side), then body, then near wheels
  s += contact(id, 0, 0, 112, 40, 0.55);
  s += wheel(-0.42, -0.34, 16, 17) + wheel(0.42, -0.34, 16, 17);
  s += box(-0.76, -0.34, 0.76, 0.34, 13, 46, FACES.cream, C.gold);
  s += box(-0.4, -0.3, 0.28, 0.3, 46, 78, FACES.ink, C.goldLight);
  // Window glints and a gold belt line
  s += line([P(-0.76, 0.34, 32), P(0.76, 0.34, 32)], `stroke="${C.gold}" stroke-width="1.6"`);
  s += line([P(-0.3, 0.3, 70), P(0.16, 0.3, 70)], `stroke="${C.cream}" stroke-opacity=".35" stroke-width="2"`);
  s += wheel(-0.42, 0.34, 16, 17) + wheel(0.42, 0.34, 16, 17);
  // Headlight glow on the front (x = 0.6) face
  const [hx, hy] = P(0.76, 0.16, 30);
  s += `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="16" ry="9" fill="${C.goldLight}" opacity=".55" filter="url(#${id}-softer)"/>`;
  s += `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="4" ry="3" fill="${C.cream}"/>`;
  // Floating location pin above the destination
  const [px, py] = P(0.85, -0.55, 0);
  s += `<path d="M${f(px)} ${f(py - 16)} C${f(px - 22)} ${f(py - 44)} ${f(px - 18)} ${f(py - 74)} ${f(px)} ${f(py - 74)} C${f(px + 18)} ${f(py - 74)} ${f(px + 22)} ${f(py - 44)} ${f(px)} ${f(py - 16)} Z" fill="url(#${id}-goldv)"/>`;
  s += `<circle cx="${f(px)}" cy="${f(py - 56)}" r="7" fill="${C.ink}"/>`;
  s += sparkle(92, 146, 6) + sparkle(300, 250, 4.5, 0.5);
  return svg(id, 'Mobility: a car on a route marked with gold waypoints', platform(id) + s);
}

// ---------- E-commerce: stacked parcels beside a gold shopping bag ----------
function parcel(x0, y0, x1, y1, z0, z1) {
  const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  let s = box(x0, y0, x1, y1, z0, z1, FACES.cream, C.cream3);
  // Gold tape across the top and down the two visible faces
  s += ground(z1 + 0.3, `<path d="M${f(xm)} ${y0} V${y1} M${x0} ${f(ym)} H${x1}" stroke="${C.gold}" stroke-width="3" ${NS}/>`);
  s += line([P(xm, y1, z0), P(xm, y1, z1)], `stroke="${C.gold}" stroke-width="3"`);
  s += line([P(x1, ym, z0), P(x1, ym, z1)], `stroke="${C.goldDeep}" stroke-width="3"`);
  return s;
}

function ecommerce() {
  const id = 'ecommerce';
  let s = contact(id, -0.3, -0.2, 70, 26, 0.55) + contact(id, 0.3, -0.45, 40, 15, 0.45) + contact(id, 0.25, 0.25, 52, 20, 0.5);
  s += parcel(-0.62, -0.5, -0.04, 0.06, 0, 46);
  s += parcel(-0.5, -0.4, -0.14, -0.06, 46, 74);
  // Shopping bag with a handle
  s += box(0.12, -0.6, 0.5, -0.34, 0, 62, FACES.gold, C.goldLight);
  const h0 = P(0.2, -0.34, 62), h1 = P(0.42, -0.34, 62);
  s += `<path d="M${f(h0[0])} ${f(h0[1])} C${f(h0[0])} ${f(h0[1] - 30)} ${f(h1[0])} ${f(h1[1] - 30)} ${f(h1[0])} ${f(h1[1])}" fill="none" stroke="${C.goldDeep}" stroke-width="3" stroke-linecap="round"/>`;
  s += parcel(0.02, 0.02, 0.48, 0.48, 0, 34);
  s += sparkle(292, 120, 6) + sparkle(84, 140, 4.5, 0.5) + sparkle(150, 92, 3.5, 0.6);
  return svg(id, 'E-commerce: stacked parcels beside a gold shopping bag', platform(id) + s);
}

// ---------- Civic: a pillared civic hall with a gold roof ----------
function civic() {
  const id = 'civic';
  let s = contact(id, 0, 0, 110, 44, 0.55);
  s += box(-0.72, -0.52, 0.72, 0.52, 0, 6, FACES.cream, C.gold);
  s += box(-0.64, -0.44, 0.64, 0.44, 6, 12, FACES.cream, C.cream3);
  // Inner wall, in shadow behind the colonnade
  s += box(-0.5, -0.32, 0.42, 0.22, 12, 72, FACES.ink);
  const door = [P(-0.08, 0.22, 12), P(0.12, 0.22, 12), P(0.12, 0.22, 46), P(-0.08, 0.22, 46)];
  s += poly(door, `fill="${C.goldDeep}" fill-opacity=".8"`);
  // Columns, painted back to front
  const cols = [];
  for (const x of [-0.52, -0.26, 0, 0.26, 0.52]) cols.push([x, 0.34]);
  for (const y of [-0.32, -0.06, 0.2]) cols.push([0.54, y]);
  cols.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (const [x, y] of cols) s += cyl(x, y, 0.06, 12, 72, { top: C.cream, side: C.cream2, edge: null });
  // Entablature and pediment
  s += box(-0.66, -0.46, 0.66, 0.46, 72, 82, FACES.cream, C.gold);
  const ridgeB = P(0, -0.46, 112), ridgeF = P(0, 0.46, 112);
  s += poly([ridgeB, ridgeF, P(0.66, 0.46, 82), P(0.66, -0.46, 82)], `fill="${C.goldDeep}"`);
  s += poly([P(-0.66, 0.46, 82), P(0.66, 0.46, 82), ridgeF], `fill="url(#${id}-goldv)" stroke="${C.goldLight}" stroke-width="1.2" stroke-linejoin="round"`);
  // Flag on the ridge
  const [fx, fy] = P(0, 0, 112);
  s += `<path d="M${f(fx)} ${f(fy)} V${f(fy - 46)}" stroke="${C.cream}" stroke-width="2"/>`;
  s += `<path d="M${f(fx)} ${f(fy - 46)} L${f(fx + 26)} ${f(fy - 38)} L${f(fx)} ${f(fy - 30)} Z" fill="${C.goldLight}"/>`;
  s += sparkle(296, 140, 6) + sparkle(76, 168, 4.5, 0.5);
  return svg(id, 'Civic: a pillared civic hall with a gold roof', platform(id) + s);
}

// ---------- Waste Management: a recycling bin with gold chasing arrows beside sorted cans ----------
/** Draw in the vertical plane y = yPlane (the visible "left" face): u in px along x, v in px upward. */
const facePlane = (yPlane, inner) => {
  const [tx, ty] = P(0, yPlane, 0);
  return `<g transform="matrix(1 .5 0 -1 ${f(tx)} ${f(ty)})">${inner}</g>`;
};

function recycleMark(cu, cv, r) {
  // Three arcs, each ending in an arrowhead, chasing around a circle
  let s = '';
  for (let k = 0; k < 3; k++) {
    const a0 = (k * 120 + 15) * Math.PI / 180, a1 = (k * 120 + 100) * Math.PI / 180;
    const p0 = [cu + r * Math.cos(a0), cv + r * Math.sin(a0)], p1 = [cu + r * Math.cos(a1), cv + r * Math.sin(a1)];
    s += `<path d="M${f(p0[0])} ${f(p0[1])} A${r} ${r} 0 0 1 ${f(p1[0])} ${f(p1[1])}" fill="none" stroke="${C.goldLight}" stroke-width="3.2" stroke-linecap="round"/>`;
    // Arrowhead pointing along the tangent at p1
    const t = [-Math.sin(a1), Math.cos(a1)], n = [Math.cos(a1), Math.sin(a1)], L = 6;
    const tip = [p1[0] + t[0] * L, p1[1] + t[1] * L];
    s += `<path d="M${f(p1[0] + n[0] * L * .8)} ${f(p1[1] + n[1] * L * .8)} L${f(tip[0])} ${f(tip[1])} L${f(p1[0] - n[0] * L * .8)} ${f(p1[1] - n[1] * L * .8)} Z" fill="${C.goldLight}"/>`;
  }
  return s;
}

function wasteManagement() {
  const id = 'waste-management';
  let s = contact(id, -0.12, -0.1, 74, 28, 0.55) + contact(id, 0.5, 0.35, 40, 15, 0.45);
  // Bin body, slightly tapered look via a darker band, and a lid with a handle
  s += box(-0.45, -0.42, 0.22, 0.25, 0, 92, FACES.cream, C.gold);
  s += box(-0.5, -0.47, 0.27, 0.3, 92, 102, FACES.gold, C.goldLight);
  s += box(-0.22, -0.16, 0.0, 0.04, 102, 108, FACES.gold, C.goldLight);
  // Recycling mark on the front (y = 0.25) face
  s += facePlane(0.25, `<circle cx="${f(-0.115 * 62)}" cy="50" r="27" fill="${C.ink}" fill-opacity=".85"/>` + recycleMark(-0.115 * 62, 50, 18));
  // Sorted cans and a crushed bottle at the front right
  s += cyl(0.42, 0.1, 0.09, 0, 30, { top: C.goldLight, side: C.gold, edge: C.goldDeep });
  s += cyl(0.62, 0.32, 0.09, 0, 24, { top: C.cream, side: C.cream3, edge: C.gold });
  s += cyl(0.36, 0.48, 0.09, 0, 30, { top: C.goldLight, side: C.goldDeep, edge: C.goldDeep });
  // A leaf drifting above, for the circular / green story
  s += `<path d="M286 118 C306 96 334 100 340 108 C330 130 304 138 286 118 Z" fill="url(#${id}-goldv)"/>`;
  s += `<path d="M288 118 C304 112 320 108 336 108" fill="none" stroke="${C.goldDeep}" stroke-width="1.4"/>`;
  s += sparkle(84, 150, 6) + sparkle(312, 232, 4.5, 0.5);
  return svg(id, 'Waste Management: a recycling bin with gold arrows beside sorted cans', platform(id) + s);
}

// ---------- Build ----------
// File names match the sector slugs in tools/build-sectors.mjs
const scenes = {
  'ai-enterprise': technology, fintech, agritech: food, mobility, ecommerce, consumer: essentials, civic,
  'waste-management': wasteManagement,
};
mkdirSync(outDir, { recursive: true });
for (const [name, make] of Object.entries(scenes)) {
  const out = join(outDir, `${name}.svg`);
  const content = make();
  writeFileSync(out, content);
  console.log(`assets/art/${name}.svg  ${(content.length / 1024).toFixed(1)} KB`);
}
