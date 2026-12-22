// Render: every pixel code-drawn on a 1280x720 canvas. Sunset canyon, dark asphalt
// ribbon on warm sand so track / grid / items / lap / finish read at thumbnail size.
import { W, H, LAPS, TRACK_HALF, ITEMS, TITLE, SUBTITLE, WORLD } from './config.js';
import { TRACK, DECOR, atS, player, standings, ordinal } from './world.js';
import { isMuted } from './audio.js';

export const BUTTONS = {
  start: { x: 470, y: 548, w: 340, h: 64 },
  restart: { x: 470, y: 606, w: 340, h: 58 },
};
const FONT = '"Arial Black", Arial, sans-serif';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const fmtTime = (t) => {
  if (!t && t !== 0) return '--:--.-';
  const m = (t / 60) | 0, s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
};

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, fill = 'rgba(24,12,6,0.82)') {
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
  rr(c, x, y, w, h, 16); c.fillStyle = fill; c.fill(); c.restore();
  rr(c, x, y, w, h, 16); c.strokeStyle = 'rgba(255,210,63,0.85)'; c.lineWidth = 3; c.stroke();
}
function text(c, str, x, y, size, color = '#fff', align = 'center', weight = 900) {
  c.font = weight + ' ' + size + 'px ' + FONT;
  c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(3, size / 7); c.strokeStyle = 'rgba(30,10,2,0.9)';
  c.strokeText(str, x, y); c.fillStyle = color; c.fillText(str, x, y);
}

function trackPath(c) {
  c.beginPath();
  TRACK.pts.forEach((p, i) => i === 0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]));
  c.closePath();
}

function drawGround(c, cam) {
  const g = c.createLinearGradient(0, cam.y - H / 2, 0, cam.y + H / 2);
  g.addColorStop(0, '#e8a558'); g.addColorStop(0.55, '#dd8f43'); g.addColorStop(1, '#c9742f');
  c.fillStyle = g;
  c.fillRect(cam.x - W - 80, cam.y - H - 80, W * 2 + 160, H * 2 + 160);
  // Dune bands + pebble speckle (deterministic grid hash, world-anchored).
  c.save();
  c.strokeStyle = 'rgba(255,214,150,0.35)'; c.lineWidth = 26; c.lineCap = 'round';
  for (let i = -2; i < 9; i++) {
    const y = Math.floor((cam.y - H) / 190) * 190 + i * 190;
    c.beginPath();
    for (let x = cam.x - W - 80; x <= cam.x + W + 80; x += 80) {
      const yy = y + Math.sin((x + y * 3) * 0.004) * 26;
      x === cam.x - W - 80 ? c.moveTo(x, yy) : c.lineTo(x, yy);
    }
    c.stroke();
  }
  c.fillStyle = 'rgba(120,62,20,0.35)';
  for (let gx = Math.floor((cam.x - W) / 74); gx < (cam.x + W) / 74; gx++)
    for (let gy = Math.floor((cam.y - H) / 74); gy < (cam.y + H) / 74; gy++) {
      const hsh = Math.abs(Math.sin(gx * 127.1 + gy * 311.7) * 43758.5) % 1;
      c.beginPath(); c.arc(gx * 74 + hsh * 50, gy * 74 + ((hsh * 97) % 50), 2.4, 0, 7); c.fill();
    }
  c.restore();
  // Red-rock mesas ringing the canyon.
  const mesas = [[210, 180, 330, 150], [1300, 90, 460, 130], [2380, 240, 360, 190], [2440, 1650, 380, 180], [150, 1720, 420, 170], [1250, 960, 300, 150]];
  for (const [x, y, w, h] of mesas) {
    if (Math.abs(x - cam.x) > W + w || Math.abs(y - cam.y) > H + h) continue;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(90,40,14,0.35)'; c.beginPath(); c.ellipse(14, h * 0.42, w * 0.56, h * 0.3, 0, 0, 7); c.fill();
    const mg = c.createLinearGradient(0, -h / 2, 0, h / 2);
    mg.addColorStop(0, '#c65b33'); mg.addColorStop(0.45, '#a8431f'); mg.addColorStop(1, '#7e2f14');
    c.fillStyle = mg;
    c.beginPath();
    c.moveTo(-w / 2, h / 2); c.lineTo(-w * 0.36, -h * 0.28); c.lineTo(-w * 0.28, -h / 2);
    c.lineTo(w * 0.3, -h / 2); c.lineTo(w * 0.4, -h * 0.2); c.lineTo(w / 2, h / 2); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,190,120,0.5)'; c.lineWidth = 5;
    for (const f of [-0.18, 0.08, 0.3]) { c.beginPath(); c.moveTo(-w * 0.42, h * f); c.lineTo(w * 0.44, h * f - 8); c.stroke(); }
    c.fillStyle = '#e07a45'; c.fillRect(-w * 0.28, -h / 2, w * 0.58, 12);
    c.restore();
  }
}

function drawTrack(c, st) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  // Shoulder dirt, red/white kerbs, asphalt.
  trackPath(c); c.strokeStyle = '#a86a34'; c.lineWidth = TRACK_HALF * 2 + 44; c.stroke();
  trackPath(c); c.strokeStyle = '#f3ede2'; c.lineWidth = TRACK_HALF * 2 + 22; c.stroke();
  c.save(); c.setLineDash([46, 46]); c.lineDashOffset = 23;
  trackPath(c); c.strokeStyle = '#d62828'; c.lineWidth = TRACK_HALF * 2 + 22; c.stroke(); c.restore();
  trackPath(c); c.strokeStyle = '#343a44'; c.lineWidth = TRACK_HALF * 2; c.stroke();
  trackPath(c); c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = TRACK_HALF * 2 - 34; c.stroke();
  // Edge lines + centre dashes.
  for (const side of [-1, 1]) {
    c.beginPath();
    for (let s = 0; s <= TRACK.length; s += 26) { const p = atS(s, side * (TRACK_HALF - 9)); s === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); }
    c.closePath(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5; c.stroke();
  }
  c.save(); c.setLineDash([34, 40]);
  trackPath(c); c.strokeStyle = 'rgba(255,214,64,0.9)'; c.lineWidth = 7; c.stroke(); c.restore();

  // Boost pads: glowing chevrons.
  for (const p of st.pads) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.ang);
    const pulse = 0.75 + Math.sin(st.time * 6 + p.x * 0.01) * 0.25;
    c.fillStyle = 'rgba(255,133,0,' + (0.32 * pulse) + ')';
    rr(c, -46, -40, 92, 80, 12); c.fill();
    c.strokeStyle = '#ffb703'; c.lineWidth = 5; rr(c, -46, -40, 92, 80, 12); c.stroke();
    c.strokeStyle = '#ffe45e'; c.lineWidth = 11; c.lineCap = 'round';
    for (const ox of [-24, 4]) {
      c.beginPath(); c.moveTo(ox, -26); c.lineTo(ox + 24, 0); c.lineTo(ox, 26); c.stroke();
    }
    c.restore();
  }

  // Starting grid slots behind the line.
  for (let i = 0; i < 8; i++) {
    const row = (i / 2) | 0, lane = i % 2 === 0 ? -52 : 52;
    const p = atS(-70 - row * 86, lane);
    c.save(); c.translate(p.x, p.y); c.rotate(p.ang);
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5;
    c.strokeRect(-34, -30, 68, 60);
    text(c, String(i + 1), -52, 0, 26, '#ffffff');
    c.restore();
  }

  // Checkered finish line across the full asphalt.
  const f0 = atS(0, 0);
  c.save(); c.translate(f0.x, f0.y); c.rotate(f0.ang);
  const sq = 21, rows = 3, cols = Math.floor((TRACK_HALF * 2) / sq);
  for (let rI = 0; rI < rows; rI++) for (let ci = 0; ci < cols; ci++) {
    c.fillStyle = (rI + ci) % 2 ? '#14161a' : '#ffffff';
    c.fillRect(-rows * sq / 2 + rI * sq, -cols * sq / 2 + ci * sq, sq, sq);
  }
  c.strokeStyle = '#ffd23f'; c.lineWidth = 4;
  c.strokeRect(-rows * sq / 2, -cols * sq / 2, rows * sq, cols * sq);
  c.restore();

  // Finish arch: two posts, banner, checkered flags.
  const pa = atS(0, -TRACK_HALF - 34), pb = atS(0, TRACK_HALF + 34);
  for (const p of [pa, pb]) {
    c.fillStyle = '#5a3a1a'; c.fillRect(p.x - 9, p.y - 9, 18, 18);
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(p.x, p.y, 13, 0, 7); c.fill();
    c.strokeStyle = '#7a4a08'; c.lineWidth = 3; c.stroke();
  }
  c.save();
  c.strokeStyle = 'rgba(40,18,6,0.85)'; c.lineWidth = 30; c.lineCap = 'round';
  c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
  c.strokeStyle = '#ffd23f'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(pa.x, pa.y - 15); c.lineTo(pb.x, pb.y - 15); c.stroke();
  c.beginPath(); c.moveTo(pa.x, pa.y + 15); c.lineTo(pb.x, pb.y + 15); c.stroke();
  const mid = atS(0, 0);
  c.translate(mid.x, mid.y); c.rotate(mid.ang + Math.PI / 2);
  text(c, 'FINISH', 0, 0, 30, '#ffffff');
  c.restore();
  // Flag poles either side of the arch.
  for (const p of [pa, pb]) drawFlag(c, p.x, p.y - 6, 1);
}

function drawFlag(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#3a2410'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -58); c.stroke();
  const sq = 9;
  for (let rI = 0; rI < 3; rI++) for (let ci = 0; ci < 5; ci++) {
    c.fillStyle = (rI + ci) % 2 ? '#14161a' : '#fff';
    c.fillRect(ci * sq, -58 + rI * sq, sq, sq);
  }
  c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.strokeRect(0, -58, 45, 27);
  c.restore();
}

function drawDecor(c, cam) {
  for (const d of DECOR) {
    if (Math.abs(d.x - cam.x) > W + 90 || Math.abs(d.y - cam.y) > H + 90) continue;
    c.save(); c.translate(d.x, d.y); c.scale(d.s, d.s);
    c.fillStyle = 'rgba(90,45,15,0.3)';
    c.beginPath(); c.ellipse(10, 12, 26, 9, 0, 0, 7); c.fill();
    if (d.kind === 'cactus') {
      c.fillStyle = '#2e7d4f'; c.strokeStyle = '#1d5535'; c.lineWidth = 3;
      rr(c, -11, -52, 22, 66, 11); c.fill(); c.stroke();
      rr(c, -30, -34, 13, 30, 6); c.fill(); c.stroke();
      rr(c, 17, -42, 13, 34, 6); c.fill(); c.stroke();
      c.fillStyle = '#ff8fab'; c.beginPath(); c.arc(0, -56, 7, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 5; i++) c.fillRect(-2, -44 + i * 13, 4, 3);
    } else if (d.kind === 'rock') {
      c.fillStyle = '#9c6644'; c.strokeStyle = '#6f4525'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-30, 14); c.lineTo(-16, -16); c.lineTo(8, -26); c.lineTo(30, -4); c.lineTo(24, 14); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,220,180,0.55)';
      c.beginPath(); c.moveTo(-16, -16); c.lineTo(8, -26); c.lineTo(14, -10); c.lineTo(-6, -4); c.closePath(); c.fill();
    } else if (d.kind === 'shrub') {
      c.strokeStyle = '#7a6a2f'; c.lineWidth = 4; c.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.32;
        c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(Math.cos(a) * 16, 12 + Math.sin(a) * 18, Math.cos(a) * 30, 12 + Math.sin(a) * 34); c.stroke();
      }
      c.fillStyle = '#a8b545';
      for (let i = 0; i < 6; i++) { c.beginPath(); c.arc((i - 2.5) * 10, -8 - (i % 3) * 7, 6, 0, 7); c.fill(); }
    } else if (d.kind === 'bones') {
      c.strokeStyle = '#f5efe0'; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * 17, 8, 15, Math.PI, 0); c.stroke(); }
      c.beginPath(); c.moveTo(-34, 10); c.lineTo(34, 10); c.stroke();
    } else if (d.kind === 'lantern') {
      c.strokeStyle = '#4a2c12'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(0, 16); c.lineTo(0, -46); c.stroke();
      const gl = c.createRadialGradient(0, -56, 2, 0, -56, 42);
      gl.addColorStop(0, 'rgba(255,214,110,0.85)'); gl.addColorStop(1, 'rgba(255,160,40,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(0, -56, 42, 0, 7); c.fill();
      c.fillStyle = '#ffcf5c'; rr(c, -10, -68, 20, 24, 5); c.fill();
      c.strokeStyle = '#7a4a08'; c.lineWidth = 3; rr(c, -10, -68, 20, 24, 5); c.stroke();
    } else {
      c.rotate(Math.sin(d.r) * 0.14);
      c.fillStyle = '#6b4423'; c.fillRect(-4, -6, 8, 26);
      c.fillStyle = '#8a5a2b'; rr(c, -34, -34, 68, 30, 5); c.fill();
      c.strokeStyle = '#54350f'; c.lineWidth = 3; rr(c, -34, -34, 68, 30, 5); c.stroke();
      text(c, 'GO >', 0, -19, 17, '#ffe9b0');
    }
    c.restore();
  }
  // Grandstand south of the finish straight + crowd dots.
  const gp = atS(-40, TRACK_HALF + 128);
  if (Math.abs(gp.x - cam.x) < W / 2 + 320 && Math.abs(gp.y - cam.y) < H / 2 + 220) {
    c.save(); c.translate(gp.x, gp.y); c.rotate(gp.ang);
    c.fillStyle = 'rgba(80,40,12,0.35)'; rr(c, -252, -52, 520, 150, 14); c.fill();
    c.fillStyle = '#7a3b1e'; rr(c, -260, -66, 520, 140, 14); c.fill();
    c.fillStyle = '#9c4a24'; rr(c, -260, -66, 520, 34, 14); c.fill();
    text(c, 'COMET CANYON KART CLUB', 0, -48, 27, '#ffe9b0');
    const cols = ['#ffd23f', '#12c2b8', '#ff5964', '#ffffff', '#9b5de5', '#7ac74f'];
    for (let row = 0; row < 4; row++) for (let i = 0; i < 34; i++) {
      const hsh = Math.abs(Math.sin(i * 91.7 + row * 57.3) * 10000) % 1;
      c.fillStyle = cols[(hsh * cols.length) | 0];
      c.beginPath(); c.arc(-238 + i * 14.4, -14 + row * 21, 5.4, 0, 7); c.fill();
    }
    c.restore();
  }
}

export function drawItemIcon(c, key, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (key === 'chili') {
    c.fillStyle = '#e63946'; c.strokeStyle = '#8f1d28'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-4, -16); c.quadraticCurveTo(20, -6, 12, 16); c.quadraticCurveTo(4, 26, -12, 18);
    c.quadraticCurveTo(2, 6, -8, -8); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#2e7d4f'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-4, -14); c.quadraticCurveTo(2, -24, 12, -24); c.stroke();
    c.fillStyle = '#ff8500';
    c.beginPath(); c.moveTo(-16, 20); c.lineTo(-26, 30); c.lineTo(-8, 28); c.closePath(); c.fill();
  } else if (key === 'shield') {
    const g = c.createRadialGradient(-8, -10, 4, 0, 0, 26);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, 'rgba(120,220,255,0.75)'); g.addColorStop(1, 'rgba(40,140,220,0.55)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill();
    c.strokeStyle = '#bdefff'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(-9, -11, 7, 4.5, -0.6, 0, 7); c.fill();
  } else if (key === 'weed') {
    c.strokeStyle = '#c9a227'; c.lineWidth = 3.4;
    for (let i = 0; i < 9; i++) {
      c.beginPath(); c.arc(0, 0, 6 + i * 2.1, i * 0.9, i * 0.9 + 4.4); c.stroke();
    }
    c.strokeStyle = '#8a6d14';
    c.beginPath(); c.arc(0, 0, 23, 0.4, 5.6); c.stroke();
  } else if (key === 'devil') {
    c.strokeStyle = '#e0aa6e'; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.lineWidth = 7 - i;
      c.beginPath(); c.arc(0, 16 - i * 11, 20 - i * 4.4, 0.2, Math.PI * 1.75); c.stroke();
    }
    c.fillStyle = '#8a5a2b';
    c.beginPath(); c.arc(-7, -18, 3, 0, 7); c.arc(7, -18, 3, 0, 7); c.fill();
  } else if (key === 'spur') {
    c.fillStyle = '#ffd60a'; c.strokeStyle = '#b8860b'; c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 25;
      i === 0 ? c.moveTo(Math.cos(a) * r, Math.sin(a) * r) : c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill();
  } else if (key === 'magnet') {
    c.lineWidth = 13; c.lineCap = 'butt';
    c.strokeStyle = '#d90429';
    c.beginPath(); c.arc(0, -2, 15, Math.PI, 0); c.stroke();
    c.beginPath(); c.moveTo(-15, -2); c.lineTo(-15, 18); c.moveTo(15, -2); c.lineTo(15, 18); c.stroke();
    c.fillStyle = '#e9ecef'; c.fillRect(-21.5, 12, 13, 12); c.fillRect(8.5, 12, 13, 12);
    c.strokeStyle = '#6c757d'; c.lineWidth = 2; c.strokeRect(-21.5, 12, 13, 12); c.strokeRect(8.5, 12, 13, 12);
  }
  c.restore();
}

function drawCrates(c, st) {
  for (const cr of st.crates) {
    if (!cr.active) continue;
    const bob = Math.sin(st.time * 3.4 + cr.bob) * 4;
    c.save(); c.translate(cr.x, cr.y + bob);
    const gl = c.createRadialGradient(0, 0, 4, 0, 0, 52);
    gl.addColorStop(0, 'rgba(255,214,64,0.75)'); gl.addColorStop(1, 'rgba(255,150,0,0)');
    c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 52, 0, 7); c.fill();
    c.rotate(Math.sin(st.time * 2 + cr.bob) * 0.16);
    const g = c.createLinearGradient(-24, -24, 24, 24);
    g.addColorStop(0, '#ffe45e'); g.addColorStop(0.55, '#ffb703'); g.addColorStop(1, '#fb8500');
    c.fillStyle = g; rr(c, -25, -25, 50, 50, 10); c.fill();
    c.strokeStyle = '#7a4a08'; c.lineWidth = 4; rr(c, -25, -25, 50, 50, 10); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; rr(c, -17, -17, 34, 34, 7); c.stroke();
    text(c, '?', 0, 2, 38, '#5a3200');
    c.restore();
  }
  for (const t of st.traps) {
    c.save(); c.translate(t.x, t.y);
    c.fillStyle = 'rgba(70,40,10,0.3)'; c.beginPath(); c.ellipse(4, 10, 24, 8, 0, 0, 7); c.fill();
    c.rotate(t.spin);
    drawItemIcon(c, 'weed', 0, 0, 1.05);
    c.restore();
  }
}

function drawKart(c, st, k) {
  c.save(); c.translate(k.x, k.y);
  // Shadow + boost flame + shield bubble under/over body.
  c.fillStyle = 'rgba(40,16,4,0.38)';
  c.beginPath(); c.ellipse(5, 12, 34, 15, k.ang, 0, 7); c.fill();
  c.rotate(k.ang);
  if (k.boostT > 0) {
    const fl = 34 + Math.sin(st.time * 42 + k.i * 3) * 12;
    const fg = c.createLinearGradient(-26, 0, -26 - fl, 0);
    fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.35, '#ffb703'); fg.addColorStop(1, 'rgba(230,57,70,0)');
    c.fillStyle = fg;
    c.beginPath(); c.moveTo(-24, -11); c.lineTo(-26 - fl, 0); c.lineTo(-24, 11); c.closePath(); c.fill();
  }
  // Wheels.
  c.fillStyle = '#17191d';
  for (const [wx, wy] of [[17, -21], [17, 21], [-18, -22], [-18, 22]]) {
    rr(c, wx - 10, wy - 7, 20, 14, 5); c.fill();
    c.fillStyle = '#495057'; c.beginPath(); c.arc(wx, wy, 4.4, 0, 7); c.fill(); c.fillStyle = '#17191d';
  }
  // Body: nose, cockpit, spoiler.
  const bg = c.createLinearGradient(-28, -20, 30, 20);
  bg.addColorStop(0, k.dark); bg.addColorStop(0.5, k.color); bg.addColorStop(1, k.dark);
  c.fillStyle = bg; c.strokeStyle = 'rgba(20,8,2,0.75)'; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(34, 0); c.quadraticCurveTo(30, -17, 10, -19); c.lineTo(-22, -19);
  c.quadraticCurveTo(-32, -18, -32, -8); c.lineTo(-32, 8); c.quadraticCurveTo(-32, 18, -22, 19);
  c.lineTo(10, 19); c.quadraticCurveTo(30, 17, 34, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.92)';
  c.beginPath(); c.moveTo(34, 0); c.quadraticCurveTo(28, -12, 14, -14); c.lineTo(14, 14); c.quadraticCurveTo(28, 12, 34, 0); c.fill();
  c.fillStyle = k.dark; rr(c, -38, -24, 11, 48, 4); c.fill(); c.stroke();
  c.fillStyle = '#22262d'; rr(c, -16, -13, 26, 26, 8); c.fill();
  // Driver: suit, arms, helmet with visor.
  c.fillStyle = k.color; c.beginPath(); c.arc(-3, 0, 12.5, 0, 7); c.fill();
  c.strokeStyle = k.dark; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -9); c.lineTo(13, -11); c.moveTo(0, 9); c.lineTo(13, 11); c.stroke();
  c.strokeStyle = '#22262d'; c.lineWidth = 4;
  c.beginPath(); c.arc(15, 0, 8, -1.2, 1.2); c.stroke();
  const hg = c.createRadialGradient(-7, -5, 2, -3, 0, 14);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.35, k.helmet); hg.addColorStop(1, k.dark);
  c.fillStyle = hg; c.beginPath(); c.arc(-3, 0, 12, 0, 7); c.fill();
  c.strokeStyle = 'rgba(20,8,2,0.6)'; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = '#1b263b';
  c.beginPath(); c.ellipse(4, 0, 6.5, 9, 0, -1.25, 1.25); c.fill();
  c.fillStyle = k.color; c.fillRect(-13, -3.4, 9, 6.8);
  // Number roundel.
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-24, 0, 8.6, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 2; c.stroke();
  text(c, String(k.i + 1), -24, 0.5, 13, '#22262d');
  if (k.spurT > 0) {
    c.strokeStyle = 'rgba(255,214,10,' + (0.65 + Math.sin(st.time * 14) * 0.3) + ')'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, 44, 0, 7); c.stroke();
  }
  if (k.shieldT > 0) {
    const sg = c.createRadialGradient(-12, -14, 6, 0, 0, 50);
    sg.addColorStop(0, 'rgba(255,255,255,0.5)'); sg.addColorStop(0.7, 'rgba(120,220,255,0.22)'); sg.addColorStop(1, 'rgba(60,170,255,0.5)');
    c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 48, 0, 7); c.fill();
    c.strokeStyle = 'rgba(190,240,255,0.95)'; c.lineWidth = 3.5; c.stroke();
  }
  c.restore();
  // Name tag + player marker.
  if (k.isPlayer) {
    const bobY = Math.sin(st.time * 5) * 3;
    c.fillStyle = '#ffd23f'; c.strokeStyle = '#7a4a08'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(k.x, k.y - 46 + bobY); c.lineTo(k.x - 13, k.y - 66 + bobY); c.lineTo(k.x + 13, k.y - 66 + bobY); c.closePath(); c.fill(); c.stroke();
    text(c, 'YOU', k.x, k.y - 82 + bobY, 21, '#ffd23f');
  } else {
    text(c, k.name, k.x, k.y - 44, 16, 'rgba(255,255,255,0.96)');
  }
  if (k.spinT > 0) text(c, 'SPUN!', k.x, k.y - 66, 19, '#ffe45e');
}

function drawMinimap(c, st, x, y, w, h) {
  panel(c, x, y, w, h, 'rgba(24,12,6,0.78)');
  const sx = (w - 26) / WORLD.w, sy = (h - 40) / WORLD.h, sc = Math.min(sx, sy);
  const ox = x + (w - WORLD.w * sc) / 2, oy = y + 30 + (h - 40 - WORLD.h * sc) / 2;
  text(c, 'TRACK MAP', x + w / 2, y + 15, 15, '#ffd23f');
  c.save(); c.translate(ox, oy); c.scale(sc, sc);
  trackPath(c); c.strokeStyle = '#f3ede2'; c.lineWidth = 150; c.lineJoin = 'round'; c.stroke();
  trackPath(c); c.strokeStyle = '#343a44'; c.lineWidth = 104; c.stroke();
  const f = atS(0, 0);
  c.fillStyle = '#fff'; c.fillRect(f.x - 55, f.y - 55, 110, 110);
  c.fillStyle = '#14161a'; c.fillRect(f.x - 55, f.y - 55, 55, 55); c.fillRect(f.x, f.y, 55, 55);
  for (const k of st.karts) {
    c.fillStyle = k.color; c.strokeStyle = k.isPlayer ? '#ffd23f' : '#fff';
    c.lineWidth = k.isPlayer ? 34 : 18;
    c.beginPath(); c.arc(k.x, k.y, k.isPlayer ? 62 : 46, 0, 7); c.fill(); c.stroke();
  }
  c.restore();
}

function drawHUD(c, st) {
  const p = player(st);
  // LAP + POS, huge for thumbnail legibility.
  panel(c, 18, 16, 252, 96);
  text(c, 'LAP ' + clamp(p.lap, 1, LAPS) + '/' + LAPS, 144, 48, 44, '#ffffff');
  text(c, p.lap >= LAPS ? 'FINAL LAP' : 'of ' + LAPS + ' laps', 144, 88, 17, '#ffd23f');
  panel(c, 284, 16, 218, 96);
  text(c, 'POS ' + p.pos + '/8', 393, 48, 44, p.pos === 1 ? '#ffd23f' : '#ffffff');
  const leader = standings(st)[0];
  text(c, p.pos === 1 ? 'LEADING!' : leader.name + ' leads', 393, 88, 17, '#ffd23f');
  // Timer.
  panel(c, 516, 16, 248, 96);
  text(c, fmtTime(st.raceT), 640, 48, 40, '#ffffff');
  text(c, 'BEST ' + (p.bestLap ? fmtTime(p.bestLap) : '--:--.-'), 640, 88, 17, '#ffd23f');
  drawMinimap(c, st, 1012, 16, 250, 196);
  // Mini standings under the map.
  panel(c, 1012, 222, 250, 196, 'rgba(24,12,6,0.72)');
  standings(st).forEach((k, i) => {
    const y = 242 + i * 22;
    c.fillStyle = k.color; rr(c, 1026, y - 8, 16, 16, 4); c.fill();
    text(c, (i + 1) + '. ' + k.name, 1050, y, 16, k.isPlayer ? '#ffd23f' : '#ffffff', 'left');
    text(c, k.finished ? fmtTime(k.finishTime) : 'L' + clamp(k.lap, 1, LAPS), 1248, y, 15, '#ffe9b0', 'right');
  });
  // Speed + item slot bottom-right.
  const kmh = Math.round(Math.hypot(p.vx, p.vy) * 0.36);
  panel(c, 1006, 560, 256, 142);
  text(c, kmh + '', 1092, 606, 52, '#ffffff');
  text(c, 'km/h', 1188, 618, 19, '#ffd23f');
  if (p.boostT > 0) text(c, 'BOOST!', 1134, 650, 21, '#ffb703');
  else if (p.offTrack) text(c, 'OFF-TRACK — SLOW!', 1134, 650, 18, '#ff8fab');
  else if (p.driftCharge > 0.1) text(c, 'DRIFT CHARGING…', 1134, 650, 18, '#ffe45e');
  else text(c, 'SHIFT = drift', 1134, 650, 16, 'rgba(255,255,255,0.75)');
  c.strokeStyle = 'rgba(255,210,63,0.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(1022, 672); c.lineTo(1246, 672); c.stroke();
  text(c, 'ITEM [SPACE]', 1064, 688, 15, '#ffd23f');
  if (p.item) {
    drawItemIcon(c, p.item, 1152, 686, 0.62);
    text(c, ITEMS[p.item].short, 1212, 688, 17, '#ffffff');
  } else text(c, 'grab a ? crate', 1184, 688, 14, 'rgba(255,255,255,0.7)');
  // Controls hint bottom-left.
  panel(c, 18, 646, 452, 56, 'rgba(24,12,6,0.66)');
  text(c, 'WASD drive · SPACE item · SHIFT drift · P pause · M mute', 244, 674, 15.5, 'rgba(255,255,255,0.92)');
  if (isMuted()) text(c, 'MUTED', 64, 624, 17, '#ff8fab');
  if (p.wrongWay && st.screen === 'race') text(c, 'WRONG WAY!', W / 2, 168, 44, '#ff5964');
  if (st.messageT > 0) text(c, st.message, W / 2, 152, 34, '#ffe45e');
  if (st.bannerT > 0 && st.screen !== 'start') {
    const scale = 1 + Math.max(0, st.bannerT - 1.55) * 0.5;
    c.save(); c.translate(W / 2, 300); c.scale(scale, scale);
    text(c, st.banner, 0, 0, 76, st.banner === 'GO!' ? '#7ac74f' : '#ffd23f');
    c.restore();
  }
}

function drawButton(c, b, label, sub) {
  const g = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  g.addColorStop(0, '#ffd23f'); g.addColorStop(1, '#fb8500');
  c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 16; c.shadowOffsetY = 5;
  rr(c, b.x, b.y, b.w, b.h, 18); c.fillStyle = g; c.fill(); c.restore();
  rr(c, b.x, b.y, b.w, b.h, 18); c.strokeStyle = '#7a4a08'; c.lineWidth = 4; c.stroke();
  c.font = '900 31px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#3a1c02';
  c.fillText(label, b.x + b.w / 2, b.y + b.h / 2 - (sub ? 11 : 0));
  if (sub) {
    c.font = '900 15px ' + FONT; c.fillStyle = '#6b3a08';
    c.fillText(sub, b.x + b.w / 2, b.y + b.h - 15);
  }
}

function drawStart(c, st) {
  panel(c, 196, 40, 888, 500, 'rgba(28,13,5,0.88)');
  text(c, 'COMET CANYON', W / 2, 104, 74, '#ffd23f');
  text(c, 'KART CLUB', W / 2, 172, 74, '#12c2b8');
  text(c, SUBTITLE, W / 2, 228, 25, '#ffffff');
  text(c, 'Beat 7 rivals over 3 laps. Grab ? crates, hit boost pads, drift corners,', W / 2, 272, 21, '#ffe9b0');
  text(c, 'and cross the checkered FINISH first. Sand slows you down!', W / 2, 302, 21, '#ffe9b0');
  const keys = Object.keys(ITEMS);
  keys.forEach((key, i) => {
    const x = 300 + i * 136;
    c.fillStyle = 'rgba(255,255,255,0.10)'; rr(c, x - 58, 330, 116, 104, 14); c.fill();
    c.strokeStyle = ITEMS[key].color; c.lineWidth = 3; rr(c, x - 58, 330, 116, 104, 14); c.stroke();
    drawItemIcon(c, key, x, 366, 1.0);
    text(c, ITEMS[key].short, x, 414, 16, '#ffffff');
  });
  text(c, 'WASD / arrows — drive      SPACE — use item      SHIFT — drift (release = boost)', W / 2, 470, 20, '#ffffff');
  text(c, 'P pause · M mute · R restart · click START or press ENTER', W / 2, 502, 18, 'rgba(255,255,255,0.8)');
  drawButton(c, BUTTONS.start, 'START RACE', '3 laps · 8 karts · good luck!');
}

function drawFinish(c, st) {
  const p = player(st);
  panel(c, 316, 128, 648, 462, 'rgba(28,13,5,0.92)');
  drawFlag(c, 372, 216, 1.15); drawFlag(c, 862, 216, 1.15);
  text(c, p.pos === 1 ? 'YOU WIN!' : 'FINISHED ' + ordinal(p.pos).toUpperCase(), W / 2, 184, 58, p.pos === 1 ? '#ffd23f' : '#ffffff');
  text(c, '3 laps · your time ' + fmtTime(p.finishTime) + ' · best lap ' + (p.bestLap ? fmtTime(p.bestLap) : '--:--.-'), W / 2, 230, 21, '#ffe9b0');
  standings(st).forEach((k, i) => {
    const y = 272 + i * 38;
    if (k.isPlayer) { c.fillStyle = 'rgba(255,210,63,0.22)'; rr(c, 356, y - 18, 568, 36, 10); c.fill(); }
    c.fillStyle = k.color; rr(c, 372, y - 13, 26, 26, 6); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; rr(c, 372, y - 13, 26, 26, 6); c.stroke();
    text(c, (i + 1) + '.', 428, y, 24, i === 0 ? '#ffd23f' : '#ffffff', 'left');
    text(c, k.name, 478, y, 24, k.isPlayer ? '#ffd23f' : '#ffffff', 'left');
    text(c, k.finished ? fmtTime(k.finishTime) : 'still racing…', 908, y, 21, '#ffe9b0', 'right');
  });
  drawButton(c, BUTTONS.restart, 'RACE AGAIN', 'or press R / ENTER');
}

export function draw(c, st) {
  const p = player(st);
  const focus = st.focus || p;
  const shakeX = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 26 : 0;
  const shakeY = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 26 : 0;
  const cam = {
    x: clamp(focus.x + p.vx * 0.16, W / 2 - 140, WORLD.w - W / 2 + 140) + shakeX,
    y: clamp(focus.y + p.vy * 0.16, H / 2 - 120, WORLD.h - H / 2 + 120) + shakeY,
  };
  c.fillStyle = '#c9742f'; c.fillRect(0, 0, W, H);
  const zoom = st.zoom || ((st.screen === 'count' || st.screen === 'start') ? 0.78 : 1);
  c.save();
  c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-cam.x, -cam.y);
  drawGround(c, cam);
  drawTrack(c, st);
  drawDecor(c, cam);
  drawCrates(c, st);
  const sorted = [...st.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(c, st, k);
  for (const pt of st.particles) {
    c.globalAlpha = clamp(1 - pt.t / pt.life, 0, 1);
    c.fillStyle = pt.color;
    c.beginPath(); c.arc(pt.x, pt.y, pt.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
  // Sunset vignette.
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(255,140,40,0)'); vg.addColorStop(1, 'rgba(80,24,4,0.34)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);

  if (st.screen === 'start') { drawStart(c, st); return; }
  drawHUD(c, st);
  if (st.screen === 'count') {
    const n = Math.ceil(st.countT - 0.4);
    panel(c, 500, 556, 280, 92, 'rgba(24,12,6,0.82)');
    text(c, 'ON THE GRID…', W / 2, 586, 24, '#ffe9b0');
    text(c, n > 0 ? String(Math.min(3, n)) : 'GO!', W / 2, 624, 52, '#ffd23f');
  }
  if (st.paused) {
    c.fillStyle = 'rgba(20,8,2,0.55)'; c.fillRect(0, 0, W, H);
    panel(c, 440, 268, 400, 184);
    text(c, 'PAUSED', W / 2, 330, 52, '#ffd23f');
    text(c, 'P resume · R restart · M mute', W / 2, 392, 20, '#ffffff');
  }
  if (st.screen === 'finish') drawFinish(c, st);
}
export { TITLE };
