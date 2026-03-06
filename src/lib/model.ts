/**
 * Professional-ish live goal likelihood model.
 * Outputs:
 *  - signal: 0..100
 *  - probaNext10: 0..1 (probability of at least one goal in next 10 minutes)
 *
 * Uses:
 *  - Pressure in last 10' and last 5' (shots on target, shots, corners, dangerous attacks)
 *  - Acceleration (p5 vs p10)
 *  - Dominance (one side contributing most pressure)
 *  - Time weighting
 *  - Optional Expected Goals if present
 *
 * IMPORTANT: serverless environments are stateless, so we compute windows by:
 *  - trying to use actual cumulative totals (if available), but since we can't store history reliably,
 *    we estimate last-5/10 deltas from pace (totals / minute * window).
 */

const numRe = /[-+]?[0-9]*\.?[0-9]+/g;

function toFloat(v: any): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return 0;
    const cleaned = s.endsWith("%") ? s.slice(0, -1) : s;
    const m = cleaned.match(numRe);
    return m ? parseFloat(m[0]) : 0;
  }
  return 0;
}

function stat(statsBlock: any[], teamIndex: number, name: string): number {
  try {
    const arr = statsBlock?.[teamIndex]?.statistics ?? [];
    for (const s of arr) {
      if (s?.type === name) return toFloat(s?.value);
    }
  } catch {}
  return 0;
}

export type Totals = {
  minute: number;
  h_sot: number; a_sot: number;
  h_shots: number; a_shots: number;
  h_corners: number; a_corners: number;
  h_dang: number; a_dang: number;
  h_xg: number; a_xg: number;
  sot: number; shots: number; corners: number; dang: number; xg: number;
};

export function extractTotals(statsBlock: any[], minute: number): Totals {
  const h_sot = stat(statsBlock, 0, "Shots on Goal");
  const a_sot = stat(statsBlock, 1, "Shots on Goal");
  const h_shots = stat(statsBlock, 0, "Total Shots");
  const a_shots = stat(statsBlock, 1, "Total Shots");
  const h_corners = stat(statsBlock, 0, "Corner Kicks");
  const a_corners = stat(statsBlock, 1, "Corner Kicks");
  const h_dang = stat(statsBlock, 0, "Dangerous Attacks");
  const a_dang = stat(statsBlock, 1, "Dangerous Attacks");
  const h_xg = stat(statsBlock, 0, "Expected Goals");
  const a_xg = stat(statsBlock, 1, "Expected Goals");

  return {
    minute,
    h_sot, a_sot,
    h_shots, a_shots,
    h_corners, a_corners,
    h_dang, a_dang,
    h_xg, a_xg,
    sot: h_sot + a_sot,
    shots: h_shots + a_shots,
    corners: h_corners + a_corners,
    dang: h_dang + a_dang,
    xg: h_xg + a_xg,
  };
}

export type Window = {
  wLong: number;
  wShort: number;
  w10_sot: number;
  w10_shots: number;
  w10_corners: number;
  w10_dang: number;
  w10_xg: number;
  w5_sot: number;
  w5_shots: number;
  w5_corners: number;
  w5_dang: number;
  w5_xg: number;
  p10: number;
  p5: number;
  accel: number;
  dominance: number; // 0..1
  paceShots: number;
  paceCorners: number;
  probaNext10: number; // 0..1
  signal: number; // 0..100
};

function dominanceFromPace(t: Totals): number {
  // dominance from cumulative contribution: use SOT + corners + dang + xg
  const h = 2.7*t.h_sot + 1.6*t.h_corners + 0.06*t.h_dang + 5.0*t.h_xg;
  const a = 2.7*t.a_sot + 1.6*t.a_corners + 0.06*t.a_dang + 5.0*t.a_xg;
  const total = h + a;
  if (total <= 0.001) return 0;
  const share = Math.max(h, a) / total; // 0.5..1
  return Math.max(0, Math.min(1, (share - 0.5) / 0.5));
}

function timeWeight(minute: number): number {
  if (minute < 10) return 0.70;
  if (minute < 25) return 0.90;
  if (minute < 55) return 1.00;
  if (minute < 75) return 1.15;
  if (minute < 86) return 1.22;
  return 1.12;
}

function pressure(w_sot: number, w_shots: number, w_corners: number, w_dang: number, w_xg: number): number {
  return (
    22.0*w_sot +
    5.0*w_shots +
    6.5*w_corners +
    0.16*w_dang +
    12.0*w_xg
  );
}

function sigmoid01(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}
function clamp100(x: number): number {
  return Math.max(0, Math.min(100, x));
}

export function computeWindow(t: Totals, wLong: number, wShort: number): Window {
  const m = Math.max(1, t.minute);
  const paceShots = t.shots / m;
  const paceCorners = t.corners / m;

  // pace-based window estimates
  const w10_sot = (t.sot / m) * wLong;
  const w10_shots = (t.shots / m) * wLong;
  const w10_corners = (t.corners / m) * wLong;
  const w10_dang = (t.dang / m) * wLong;
  const w10_xg = (t.xg / m) * wLong;

  const w5_sot = (t.sot / m) * wShort;
  const w5_shots = (t.shots / m) * wShort;
  const w5_corners = (t.corners / m) * wShort;
  const w5_dang = (t.dang / m) * wShort;
  const w5_xg = (t.xg / m) * wShort;

  const p10 = pressure(w10_sot, w10_shots, w10_corners, w10_dang, w10_xg);
  const p5 = pressure(w5_sot, w5_shots, w5_corners, w5_dang, w5_xg);
  const accel = (2*p5 - p10); // acceleration proxy

  const dom = dominanceFromPace(t);

  // Raw score combines pressure + acceleration + dominance with time weighting
  const raw = (0.55*p10 + 0.35*p5 + 0.90*Math.max(0, accel) + 18.0*dom) * timeWeight(t.minute);

  // Map raw to 0..100 via sigmoid: raw ~25 => ~50
  const s = sigmoid01((raw - 25) / 8);
  const signal = clamp100(Math.round(100*s));

  // Convert signal + pressure into next-10 probability (at least one goal).
  // Use hazard-like mapping. This is heuristic but behaves well minute-by-minute.
  // We keep it conservative early and sharper later.
  const base = sigmoid01((raw - 22) / 7);  // 0..1
  const probaNext10 = clamp01(0.05 + 0.90*base);

  return {
    wLong, wShort,
    w10_sot, w10_shots, w10_corners, w10_dang, w10_xg,
    w5_sot, w5_shots, w5_corners, w5_dang, w5_xg,
    p10, p5, accel,
    dominance: dom,
    paceShots, paceCorners,
    probaNext10,
    signal,
  };
}
