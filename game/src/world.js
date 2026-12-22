// World: sampled track spline, kart physics, AI rivals, items, laps and ranking.
import { CONTROL, RACERS, ITEM_KEYS, CRATE_ROWS, CRATE_LANES, PAD_AT, PAD_LANE, TRACK_HALF, LAPS, WORLD } from './config.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// ---- track spline -----------------------------------------------------------
export const TRACK = (() => {
  const pts = [], N = CONTROL.length, PER = 56;
  for (let i = 0; i < N; i++) {
    const p0 = CONTROL[(i - 1 + N) % N], p1 = CONTROL[i], p2 = CONTROL[(i + 1) % N], p3 = CONTROL[(i + 2) % N];
    for (let j = 0; j < PER; j++) {
      const t = j / PER, t2 = t * t, t3 = t2 * t;
      pts.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { pts, cum, length: cum[pts.length] };
})();

// Point + heading + normal at arc-length s (wraps), lateral offset applied.
export function atS(s, lane = 0) {
  const L = TRACK.length;
  s = ((s % L) + L) % L;
  let lo = 0, hi = TRACK.pts.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (TRACK.cum[mid + 1] < s) lo = mid + 1; else hi = mid; }
  const i = lo, a = TRACK.pts[i], b = TRACK.pts[(i + 1) % TRACK.pts.length];
  const seg = Math.max(1e-6, TRACK.cum[i + 1] - TRACK.cum[i]);
  const t = clamp((s - TRACK.cum[i]) / seg, 0, 1);
  const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return { x: x - Math.sin(ang) * lane, y: y + Math.cos(ang) * lane, ang, idx: i };
}

// Nearest centreline distance/arc for a kart, searching near its last index.
function nearest(k) {
  const pts = TRACK.pts, n = pts.length;
  let best = 1e18, bi = k.idx || 0;
  for (let o = -46; o <= 46; o++) {
    const i = ((k.idx || 0) + o + n * 2) % n;
    const dx = k.x - pts[i][0], dy = k.y - pts[i][1], d = dx * dx + dy * dy;
    if (d < best) { best = d; bi = i; }
  }
  k.idx = bi;
  return { dist: Math.sqrt(best), s: TRACK.cum[bi] };
}

// Deterministic canyon dressing, kept clear of the asphalt.
export const DECOR = (() => {
  const rnd = mulberry(20261222), out = [];
  const kinds = ['cactus', 'cactus', 'rock', 'shrub', 'bones', 'lantern', 'sign'];
  let guard = 0;
  while (out.length < 240 && guard++ < 6000) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    let clear = true;
    for (let i = 0; i < TRACK.pts.length; i += 4) {
      const dx = x - TRACK.pts[i][0], dy = y - TRACK.pts[i][1];
      if (dx * dx + dy * dy < (TRACK_HALF + 52) ** 2) { clear = false; break; }
    }
    if (clear) out.push({ x, y, kind: kinds[(rnd() * kinds.length) | 0], s: 0.7 + rnd() * 0.9, r: rnd() * Math.PI * 2 });
  }
  return out;
})();

// ---- race state -------------------------------------------------------------
export function newRace(seed = 1) {
  const rnd = mulberry(seed * 7919 + 13);
  const karts = RACERS.map((r, i) => {
    const row = (i / 2) | 0, lane = i % 2 === 0 ? -52 : 52;
    const p = atS(-70 - row * 86, lane);
    return {
      ...r, i, isPlayer: i === 0, x: p.x, y: p.y, ang: p.ang, vx: 0, vy: 0,
      idx: p.idx, s: TRACK.length - 70 - row * 86, prevS: TRACK.length - 70 - row * 86,
      lap: 0, progress: -70 - row * 86, finished: false, finishTime: 0,
      item: null, itemT: 0, boostT: 0, shieldT: 0, spurT: 0, spinT: 0, magnetT: 0,
      drift: 0, driftCharge: 0, offTrack: false, lanePref: (rnd() - 0.5) * 90,
      wobble: rnd() * Math.PI * 2, lapStart: 0, bestLap: 0, lastLap: 0, pos: i + 1,
    };
  });
  const crates = [];
  for (const f of CRATE_ROWS) for (const lane of CRATE_LANES) {
    const p = atS(f * TRACK.length, lane);
    crates.push({ x: p.x, y: p.y, ang: p.ang, active: true, respawn: 0, bob: rnd() * 6 });
  }
  const pads = PAD_AT.map((f, i) => { const p = atS(f * TRACK.length, PAD_LANE[i]); return { x: p.x, y: p.y, ang: p.ang }; });
  return {
    screen: 'start', time: 0, countT: 0, raceT: 0, karts, crates, pads, traps: [],
    particles: [], banner: '', bannerT: 0, shake: 0, seed, rnd, paused: false,
    message: '', messageT: 0, playerLapMsg: '',
  };
}

export const player = (st) => st.karts[0];
export function standings(st) {
  return [...st.karts].sort((a, b) =>
    (a.finished && b.finished) ? a.finishTime - b.finishTime
    : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress);
}
function refreshPos(st) { standings(st).forEach((k, i) => { k.pos = i + 1; }); }

function rollItem(st, k) {
  // Position-weighted: front = defence, back = speed.
  const table = k.pos <= 2
    ? ['shield', 'weed', 'chili', 'shield', 'weed', 'devil']
    : k.pos <= 5
      ? ['chili', 'devil', 'shield', 'weed', 'chili', 'spur']
      : ['spur', 'magnet', 'chili', 'devil', 'chili', 'magnet'];
  return table[(st.rnd() * table.length) | 0];
}

export function useItem(st, k, sfx) {
  if (!k.item || k.spinT > 0 || k.finished) return;
  const item = k.item; k.item = null;
  if (item === 'chili') { k.boostT = Math.max(k.boostT, 2.2); if (k.isPlayer) sfx?.('boost'); }
  else if (item === 'spur') { k.spurT = 3; k.boostT = Math.max(k.boostT, 3); if (k.isPlayer) sfx?.('spur'); }
  else if (item === 'shield') { k.shieldT = 8; if (k.isPlayer) sfx?.('shield'); }
  else if (item === 'magnet') { k.magnetT = 2.6; k.boostT = Math.max(k.boostT, 2.6); if (k.isPlayer) sfx?.('magnet'); }
  else if (item === 'weed') {
    st.traps.push({ x: k.x - Math.cos(k.ang) * 44, y: k.y - Math.sin(k.ang) * 44, owner: k.i, age: 0, spin: 0 });
    if (k.isPlayer) sfx?.('drop');
  } else if (item === 'devil') {
    const ahead = standings(st).filter((o) => o !== k && !o.finished && o.progress > k.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    if (ahead) hitKart(st, ahead, k, sfx);
    if (k.isPlayer) sfx?.('devil');
  }
  if (k.isPlayer) { st.message = ITEM_LABEL(item) + '!'; st.messageT = 1.4; }
}
const ITEM_LABEL = (k) => ({ chili: 'TURBO CHILI', shield: 'BUBBLE SHIELD', weed: 'TUMBLEWEED DROPPED', devil: 'DUST DEVIL', spur: 'GOLDEN SPUR', magnet: 'COMET MAGNET' })[k];

export function hitKart(st, k, by, sfx) {
  if (k.finished || k.spinT > 0) return;
  if (k.spurT > 0) return;
  if (k.shieldT > 0) {
    k.shieldT = 0;
    burst(st, k.x, k.y, '#4cc9f0', 16);
    if (k.isPlayer) { st.message = 'SHIELD BLOCKED IT!'; st.messageT = 1.4; sfx?.('block'); }
    return;
  }
  k.spinT = 1.5; k.boostT = 0; k.driftCharge = 0;
  burst(st, k.x, k.y, '#e8c07a', 22);
  if (k.isPlayer) { st.message = 'SPUN OUT!'; st.messageT = 1.4; st.shake = 0.35; sfx?.('spin'); }
  else if (by?.isPlayer) { st.message = k.name + ' SPUN OUT!'; st.messageT = 1.4; }
}

export function burst(st, x, y, color, n, spd = 190) {
  for (let i = 0; i < n; i++) {
    const a = st.rnd() * Math.PI * 2, v = (0.3 + st.rnd() * 0.7) * spd;
    st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45 + st.rnd() * 0.5, t: 0, color, r: 2 + st.rnd() * 4 });
  }
}

const MAX_SPEED = 505, BOOST_SPEED = 745, OFF_SPEED = 235;

function driveKart(st, k, input, dt, sfx) {
  const speed = Math.hypot(k.vx, k.vy);
  const fwd = { x: Math.cos(k.ang), y: Math.sin(k.ang) };
  const fwdSpeed = k.vx * fwd.x + k.vy * fwd.y;

  if (k.spinT > 0) {
    k.spinT -= dt; k.ang += dt * 11;
    k.vx *= Math.exp(-2.6 * dt); k.vy *= Math.exp(-2.6 * dt);
  } else {
    const boosting = k.boostT > 0;
    let max = boosting ? BOOST_SPEED : MAX_SPEED * (k.isPlayer ? 1 : k.skill);
    if (k.offTrack && !boosting) max = Math.min(max, OFF_SPEED);
    if (input.gas) {
      const accel = boosting ? 640 : 430;
      if (fwdSpeed < max) { k.vx += fwd.x * accel * dt; k.vy += fwd.y * accel * dt; }
    }
    if (input.brake) {
      if (fwdSpeed > 30) { k.vx -= fwd.x * 620 * dt; k.vy -= fwd.y * 620 * dt; }
      else if (fwdSpeed > -150) { k.vx -= fwd.x * 260 * dt; k.vy -= fwd.y * 260 * dt; }
    }
    const steerAuthority = clamp(Math.abs(fwdSpeed) / 240, 0, 1) * (fwdSpeed < 0 ? -1 : 1);
    const drifting = input.drift && Math.abs(input.steer) > 0 && fwdSpeed > 300 && !k.offTrack;
    k.ang += input.steer * (drifting ? 2.55 : 2.05) * steerAuthority * dt;
    if (drifting) {
      k.drift = input.steer;
      k.driftCharge = Math.min(1.6, k.driftCharge + dt);
      if (st.rnd() < 0.75) st.particles.push({ x: k.x - fwd.x * 20, y: k.y - fwd.y * 20, vx: -k.vx * 0.15 + (st.rnd() - 0.5) * 60, vy: -k.vy * 0.15 + (st.rnd() - 0.5) * 60, life: 0.5, t: 0, color: k.driftCharge > 0.85 ? '#ffd60a' : '#cfd8dc', r: 3 + st.rnd() * 3 });
    } else {
      if (k.drift !== 0 && k.driftCharge > 0.45 && !k.offTrack) {
        k.boostT = Math.max(k.boostT, 0.55 + k.driftCharge * 0.75);
        if (k.isPlayer) { st.message = 'DRIFT BOOST!'; st.messageT = 1.0; sfx?.('drift'); }
      }
      k.drift = 0; k.driftCharge = 0;
    }
    // Grip: kill lateral velocity (less while drifting = slide).
    const lat = { x: -fwd.y, y: fwd.x };
    const latSpeed = k.vx * lat.x + k.vy * lat.y;
    const grip = drifting ? 2.1 : 7.5;
    k.vx -= lat.x * latSpeed * Math.min(1, grip * dt);
    k.vy -= lat.y * latSpeed * Math.min(1, grip * dt);
  }

  // Drag + soft cap.
  const drag = k.offTrack ? 1.15 : 0.32;
  k.vx *= Math.exp(-drag * dt); k.vy *= Math.exp(-drag * dt);
  const sp = Math.hypot(k.vx, k.vy), cap = (k.boostT > 0 ? BOOST_SPEED : MAX_SPEED * 1.06);
  if (sp > cap) { k.vx *= cap / sp; k.vy *= cap / sp; }
  k.x += k.vx * dt; k.y += k.vy * dt;
  k.x = clamp(k.x, 30, WORLD.w - 30); k.y = clamp(k.y, 30, WORLD.h - 30);

  for (const t of ['boostT', 'shieldT', 'spurT', 'magnetT']) k[t] = Math.max(0, k[t] - dt);
  if (k.boostT > 0 && st.rnd() < 0.9) {
    st.particles.push({ x: k.x - Math.cos(k.ang) * 30, y: k.y - Math.sin(k.ang) * 30, vx: -k.vx * 0.25, vy: -k.vy * 0.25, life: 0.32, t: 0, color: st.rnd() < 0.5 ? '#ff8500' : '#ffd60a', r: 4 + st.rnd() * 5 });
  }
  if (k.offTrack && speed > 140 && st.rnd() < 0.8) {
    st.particles.push({ x: k.x, y: k.y + 14, vx: (st.rnd() - 0.5) * 90, vy: (st.rnd() - 0.5) * 90, life: 0.6, t: 0, color: '#d9a05b', r: 4 + st.rnd() * 6 });
  }

  // Track position, lap + progress.
  const near = nearest(k);
  k.offTrack = near.dist > TRACK_HALF - 6;
  const L = TRACK.length;
  let ds = near.s - k.prevS;
  if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;
  if (st.screen === 'race' || st.screen === 'finish') {
    k.progress += ds;
    if (k.prevS > L * 0.82 && near.s < L * 0.18 && ds > 0 && !k.finished) {
      const lapTime = st.raceT - k.lapStart;
      if (k.lap >= 1 && lapTime > 5) { k.lastLap = lapTime; if (!k.bestLap || lapTime < k.bestLap) k.bestLap = lapTime; }
      k.lapStart = st.raceT;
      if (k.lap >= LAPS) {
        k.finished = true; k.finishTime = st.raceT;
        if (k.isPlayer) finishRace(st, sfx);
        else if (player(st).finished) { /* standings keep filling */ }
      } else {
        k.lap += 1;
        if (k.isPlayer) {
          st.banner = k.lap === LAPS ? 'FINAL LAP!' : 'LAP ' + k.lap + ' / ' + LAPS;
          st.bannerT = 1.8; sfx?.('lap');
        }
      }
    }
  }
  k.prevS = near.s; k.s = near.s;
  k.wrongWay = ds < -2 && Math.hypot(k.vx, k.vy) > 160;
}

function aiInput(st, k, dt) {
  const speed = Math.hypot(k.vx, k.vy);
  const look = 190 + speed * 0.55;
  // Gentle rubber-banding keeps the pack honest but beatable.
  const gap = player(st).progress - k.progress;
  const lane = clamp(k.lanePref + Math.sin(st.time * 0.35 + k.wobble) * 34, -72, 72);
  const target = atS(k.s + look, lane);
  const want = Math.atan2(target.y - k.y, target.x - k.x);
  const diff = angDiff(want, k.ang);
  const steer = clamp(diff * 2.4, -1, 1);
  const sharp = Math.abs(diff) > 0.62 && speed > 380;
  // Occasionally fire a held item.
  if (k.item) {
    k.itemT += dt;
    if (k.itemT > 1.6 + (k.i % 3)) { k.itemT = 0; }
  }
  return { gas: !sharp, brake: sharp, steer, drift: Math.abs(diff) > 0.5 && speed > 400, rubber: clamp(gap / 2600, -0.035, 0.05) };
}

function finishRace(st, sfx) {
  st.screen = 'finish';
  refreshPos(st);
  const p = player(st);
  st.banner = p.pos === 1 ? 'YOU WIN!' : 'FINISHED ' + ordinal(p.pos);
  st.bannerT = 3;
  burst(st, p.x, p.y, '#ffd60a', 46, 320);
  burst(st, p.x, p.y, '#12c2b8', 36, 260);
  sfx?.(p.pos === 1 ? 'win' : 'lose');
}
export const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th');

export function update(st, input, dt, sfx) {
  st.time += dt;
  st.bannerT = Math.max(0, st.bannerT - dt);
  st.messageT = Math.max(0, st.messageT - dt);
  st.shake = Math.max(0, st.shake - dt);
  for (const p of st.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; }
  st.particles = st.particles.filter((p) => p.t < p.life);
  for (const c of st.crates) if (!c.active) { c.respawn -= dt; if (c.respawn <= 0) c.active = true; }
  for (const t of st.traps) { t.age += dt; t.spin += dt * 3; }
  st.traps = st.traps.filter((t) => t.age < 26);

  if (st.screen === 'count') {
    st.countT -= dt;
    if (st.countT <= 0) { st.screen = 'race'; st.banner = 'GO!'; st.bannerT = 0.9; sfx?.('go'); }
    return;
  }
  if (st.screen !== 'race' && st.screen !== 'finish') return;
  st.raceT += dt;

  for (const k of st.karts) {
    let inp;
    if (k.isPlayer && st.screen === 'race') inp = input;
    else if (k.finished) { const t = atS(k.s + 260, 0); inp = { gas: Math.hypot(k.vx, k.vy) < 260, brake: false, steer: clamp(angDiff(Math.atan2(t.y - k.y, t.x - k.x), k.ang) * 2, -1, 1), drift: false }; }
    else {
      inp = aiInput(st, k, dt);
      if (k.item && k.itemT === 0 && st.rnd() < dt * 0.25) useItem(st, k, sfx);
      if (inp.rubber > 0.012 && k.boostT <= 0) k.boostT = Math.max(k.boostT, 0.25);
    }
    driveKart(st, k, inp, dt, sfx);
  }

  // Kart-vs-kart bumps.
  for (let i = 0; i < st.karts.length; i++) for (let j = i + 1; j < st.karts.length; j++) {
    const a = st.karts[i], b = st.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 46) {
      const push = (46 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) { a.vx += nx * rel * 0.55; a.vy += ny * rel * 0.55; b.vx -= nx * rel * 0.55; b.vy -= ny * rel * 0.55; }
      if ((a.isPlayer || b.isPlayer) && Math.abs(rel) > 130) { st.shake = Math.max(st.shake, 0.16); sfx?.('bump'); }
      if (a.spurT > 0) hitKart(st, b, a, sfx);
      if (b.spurT > 0) hitKart(st, a, b, sfx);
    }
  }

  // Pickups, pads, traps.
  for (const k of st.karts) {
    if (k.finished) continue;
    for (const c of st.crates) {
      if (c.active && !k.item && Math.hypot(k.x - c.x, k.y - c.y) < 42) {
        c.active = false; c.respawn = 6; k.item = rollItem(st, k); k.itemT = 0;
        burst(st, c.x, c.y, '#ffd60a', 12, 150);
        if (k.isPlayer) { st.message = 'GOT ' + ITEM_LABEL(k.item) + ' — SPACE!'; st.messageT = 1.6; sfx?.('pickup'); }
      }
    }
    for (const p of st.pads) {
      if (Math.hypot(k.x - p.x, k.y - p.y) < 52 && k.boostT < 0.7) {
        k.boostT = Math.max(k.boostT, 1.05);
        if (k.isPlayer) sfx?.('pad');
      }
    }
    for (const t of st.traps) {
      if (t.owner !== k.i && t.age > 0.4 && Math.hypot(k.x - t.x, k.y - t.y) < 34) {
        t.age = 99; hitKart(st, k, st.karts[t.owner], sfx);
      }
    }
  }
  refreshPos(st);
}

export function startCountdown(st) {
  st.screen = 'count'; st.countT = 3.4; st.raceT = 0;
  for (const k of st.karts) k.lapStart = 0;
}
export { ITEM_KEYS };
