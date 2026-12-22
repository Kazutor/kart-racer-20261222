// Main: input, game loop, screens, deterministic ?shot= screenshot states.
import { W, H, LAPS } from './config.js';
import { newRace, update, useItem, startCountdown, player, TRACK, atS, burst } from './world.js';
import { draw, BUTTONS } from './render.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);

let st = newRace(seed);
const keys = new Set();
let lastCount = 99;

function announce(msg) { status.textContent = msg; }
function reset(newSeed) {
  st = newRace(newSeed ?? (st.seed + 1));
  lastCount = 99;
  announce('Comet Canyon Kart Club. Press Enter or click Start Race.');
}
function begin() {
  if (st.screen !== 'start') return;
  startCountdown(st);
  sfx('click');
  announce('On the grid. Countdown started.');
}
function input() {
  const has = (...ks) => ks.some((k) => keys.has(k));
  return {
    gas: has('KeyW', 'ArrowUp'),
    brake: has('KeyS', 'ArrowDown'),
    steer: (has('KeyA', 'ArrowLeft') ? -1 : 0) + (has('KeyD', 'ArrowRight') ? 1 : 0),
    drift: has('ShiftLeft', 'ShiftRight'),
  };
}

addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (e.code === 'KeyM') { announce(toggleMute() ? 'Muted.' : 'Sound on.'); return; }
  if (e.code === 'KeyP' && (st.screen === 'race' || st.screen === 'count')) { st.paused = !st.paused; return; }
  if (e.code === 'KeyR' && st.screen !== 'start') { reset(); begin(); return; }
  if (e.code === 'Enter') {
    if (st.screen === 'start') begin();
    else if (st.screen === 'finish') { reset(); begin(); }
    return;
  }
  if ((e.code === 'Space' || e.code === 'KeyE') && st.screen === 'race' && !st.paused) {
    useItem(st, player(st), sfx);
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
const inBtn = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPoint(e);
  if (st.screen === 'start' && inBtn(p, BUTTONS.start)) begin();
  else if (st.screen === 'finish' && inBtn(p, BUTTONS.restart)) { reset(); begin(); }
  else if (st.screen === 'race' && !st.paused) useItem(st, player(st), sfx);
});

// ---- deterministic screenshot states -----------------------------------------
function place(k, s, lane, lap, speed = 440) {
  const p = atS(s, lane);
  k.x = p.x; k.y = p.y; k.ang = p.ang; k.idx = p.idx;
  k.vx = Math.cos(p.ang) * speed; k.vy = Math.sin(p.ang) * speed;
  k.s = ((s % TRACK.length) + TRACK.length) % TRACK.length;
  k.prevS = k.s; k.lap = lap;
  k.progress = (lap - 1) * TRACK.length + s;
  k.offTrack = false; k.spinT = 0;
}
function setupShot(name) {
  const L = TRACK.length, p = player(st);
  st.time = 42; st.frozen = true;
  if (name === 'cover') {
    // Mid-race pack charging at the checkered finish, LAP 2/3, POS 3/8.
    st.screen = 'race'; st.raceT = 74.6; st.zoom = 0.9;
    place(st.karts[1], L - 120, 46, 2, 470);
    place(st.karts[2], L - 185, -58, 2, 455);
    place(p, L - 275, 6, 2, 492);
    place(st.karts[3], L - 360, -64, 2, 440);
    place(st.karts[4], L - 430, 58, 2, 432);
    place(st.karts[5], L - 520, -30, 2, 420);
    place(st.karts[6], L - 610, 40, 2, 408);
    place(st.karts[7], L - 700, -52, 2, 396);
    p.boostT = 1.6; p.item = 'chili'; p.bestLap = 38.4;
    st.karts[1].shieldT = 5; st.karts[3].boostT = 1.2;
    st.traps.push({ x: atS(L - 470, 12).x, y: atS(L - 470, 12).y, owner: 4, age: 2, spin: 1.2 });
    st.message = 'DRIFT BOOST!'; st.messageT = 1.2;
    burst(st, p.x - 40, p.y + 16, '#ffb703', 14, 130);
  } else if (name === 'start') {
    // The 8-kart starting grid under the countdown, finish arch ahead.
    st.screen = 'count'; st.countT = 2.75; st.raceT = 0;
    st.focus = atS(-150, 0);
  } else if (name === 'play') {
    // Item-crate row mid-track: shield bubble up, DUST DEVIL in the slot.
    st.screen = 'race'; st.raceT = 31.2;
    const base = L * 0.478;
    place(st.karts[1], base + 150, -44, 1, 452);
    place(st.karts[2], base + 84, 52, 1, 446);
    place(st.karts[3], base + 30, -66, 1, 438);
    place(p, base - 46, 8, 1, 468);
    place(st.karts[4], base - 140, -52, 1, 428);
    place(st.karts[5], base - 226, 44, 1, 418);
    place(st.karts[6], base - 316, -26, 1, 406);
    place(st.karts[7], base - 404, 54, 1, 394);
    p.shieldT = 6.5; p.item = 'devil'; p.boostT = 0.9;
    st.karts[2].boostT = 1.1;
    st.message = 'GOT DUST DEVIL — SPACE!'; st.messageT = 1.6;
  } else if (name === 'end') {
    // Crossed first: checkered line behind, full standings panel.
    st.screen = 'finish'; st.raceT = 118.4;
    place(p, 96, -8, LAPS, 300);
    p.finished = true; p.finishTime = 118.4; p.bestLap = 37.9; p.boostT = 1.4;
    const gaps = [2.3, 4.1, 6.8, 9.5, 12.9, 16.4, 21.0];
    for (let i = 1; i < 8; i++) {
      place(st.karts[i], 96 - 120 - i * 105, i % 2 ? 48 : -48, LAPS, 380 - i * 14);
      if (i <= 4) { st.karts[i].finished = true; st.karts[i].finishTime = 118.4 + gaps[i - 1]; }
    }
    st.focus = { x: p.x + 250, y: p.y };
    burst(st, p.x, p.y - 30, '#ffd60a', 30, 260);
    burst(st, p.x - 60, p.y + 20, '#12c2b8', 22, 210);
  }
  // Positions from progress, exactly as the live game ranks them.
  [...st.karts].sort((a, b) => b.progress - a.progress).forEach((k, i) => { k.pos = i + 1; });
  if (name === 'end') p.pos = 1;
}

if (shot) setupShot(shot);
announce('Comet Canyon Kart Club: 8 karts, 3 laps, 6 items. Press Enter to race.');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!st.frozen && !st.paused) {
    if (st.screen === 'count') {
      const n = Math.ceil(st.countT - 0.4);
      if (n !== lastCount && n >= 1 && n <= 3) { lastCount = n; sfx('count'); }
    }
    update(st, input(), dt, sfx);
  }
  draw(ctx, st);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks for automated playtest (read/place only; no effect on normal play).
window.__game = {
  get state() { return st; },
  player: () => player(st),
  begin, reset, place, atS,
  trackLength: TRACK.length,
};
