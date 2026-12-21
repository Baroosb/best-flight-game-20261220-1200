// Sunspill Archipelago — golden-hour ring-runner flight game.
// Chase + cockpit cameras, throttle/turn discipline, fuel and airframe damage,
// eight golden rings over a tropical archipelago, then land on Home Field.

import { ISLANDS, RINGS, RUNWAY, CLOUDS, islandHeightAt } from './world.js';
import { drawPlane } from './plane.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const FOCAL = 760;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const keys = new Set();
let mouseX = 0, mouseY = 0, mouseSeen = false;
addEventListener('keydown', e => { keys.add(e.code); if (e.code === 'KeyC') state.cockpit = !state.cockpit; if (e.code === 'KeyR') reset(); if (['ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code));
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
  mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
  mouseSeen = true;
});
canvas.addEventListener('click', () => { if (state.over) reset(); });

const state = {};
function reset() {
  Object.assign(state, {
    x: 0, z: 600, alt: 460, heading: 0, roll: 0, pitch: 0,
    speed: 62, throttle: 0.72, fuel: 1, damage: 0,
    ring: 0, time: 0, prop: 0, message: 'Thread the golden rings!', msgT: 4,
    cockpit: false, over: null, landed: false, shake: 0,
  });
}
reset();

// Deterministic screenshot scenes (real renders of this same code).
if (SHOT === '1') Object.assign(state, { x: -80, z: -620, alt: 450, heading: 0.03, roll: -0.08, speed: 68, throttle: 0.78, ring: 0, message: '' });
if (SHOT === '2') Object.assign(state, { x: 240, z: -3050, alt: 610, heading: -0.05, roll: 0.1, speed: 74, throttle: 0.84, ring: 2, cockpit: true, message: '' });
if (SHOT === '3') Object.assign(state, { x: -1250, z: -4150, alt: 700, heading: 0.42, roll: 0.52, pitch: 0.08, speed: 80, throttle: 0.88, ring: 3, message: 'Banking through Turtleback pass' });
if (SHOT === '4') Object.assign(state, { x: 120, z: -7300, alt: 400, heading: 0.30, roll: 0.10, pitch: -0.1, speed: 48, throttle: 0.42, ring: 8, message: 'Home Field — gear down, flare gently' });

function project(x, z, alt) {
  const dx = x - state.x, dz = z - state.z;
  const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
  const fwd = dx * sin - dz * cos;
  const right = dx * cos + dz * sin;
  if (fwd < 30) return null;
  const horizon = H * 0.46 + state.pitch * 190 + state.roll * right / Math.max(fwd, 1) * 0;
  return {
    x: W / 2 + (right / fwd) * FOCAL,
    y: horizon + ((state.alt - alt) / fwd) * FOCAL,
    fwd, scale: FOCAL / fwd,
  };
}

function drawSkyAndSea(t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#2b5f8a'); sky.addColorStop(0.42, '#7fb2c9');
  sky.addColorStop(0.72, '#f6c177'); sky.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun + glow, low over the sea ahead-left
  const sunX = W * 0.30 - Math.sin(state.heading) * 260, sunY = H * 0.40 + state.pitch * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 340);
  glow.addColorStop(0, 'rgba(255,236,190,0.95)'); glow.addColorStop(0.18, 'rgba(255,196,110,0.55)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H * 0.75);
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();

  const horizon = H * 0.46 + state.pitch * 190;
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, '#3fa7b8'); sea.addColorStop(0.35, '#1d7f96'); sea.addColorStop(1, '#0d4d68');
  ctx.fillStyle = sea; ctx.fillRect(0, horizon, W, H - horizon);
  // sun glitter path
  ctx.save(); ctx.globalAlpha = 0.5;
  for (let i = 0; i < 90; i++) {
    const yy = horizon + 8 + ((i * 53 + (t * 30) % 53) / 90) * (H - horizon);
    const spread = 26 + (yy - horizon) * 0.55;
    const xx = sunX + Math.sin(i * 12.9898) * spread;
    ctx.fillStyle = i % 3 ? 'rgba(255,214,150,0.5)' : 'rgba(255,255,255,0.65)';
    ctx.fillRect(xx, yy, 10 + (yy - horizon) * 0.09, 2.4);
  }
  ctx.restore();
  // moving wave bands for speed sensation
  ctx.strokeStyle = 'rgba(220,250,255,0.20)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const p = ((i / 14) + (state.z * -0.00006) % (1 / 14) + 1) % 1;
    const yy = horizon + Math.pow(p, 1.8) * (H - horizon);
    ctx.beginPath();
    for (let x = 0; x <= W; x += 64) ctx.lineTo(x, yy + Math.sin(x * 0.012 + i * 2.1 + t * 1.4) * 3 * p);
    ctx.stroke();
  }
  return horizon;
}

function drawClouds() {
  const sorted = CLOUDS.map(c => ({ c, p: project(c.x, c.z, c.alt) })).filter(o => o.p && o.p.fwd < 9000)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { c, p } of sorted) {
    const w = c.s * p.scale * 1.7, h = w * 0.30;
    if (p.x < -w || p.x > W + w || p.y < -120 || p.y > H * 0.8) continue;
    ctx.save(); ctx.globalAlpha = Math.min(0.85, 2200 / p.fwd);
    for (let i = 0; i < c.puffs; i++) {
      const px = p.x + (i - (c.puffs - 1) / 2) * w * 0.24;
      const py = p.y + Math.sin(i * 2.4) * h * 0.22;
      const g = ctx.createRadialGradient(px, py - h * 0.2, 0, px, py, w * 0.30);
      g.addColorStop(0, 'rgba(255,246,232,0.96)'); g.addColorStop(0.7, 'rgba(250,220,196,0.75)');
      g.addColorStop(1, 'rgba(250,220,196,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(px, py, w * 0.30, h * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

const PALETTES = [
  ['#f2d492', '#3e9e63', '#1f6b43', '#7a5a38'],
  ['#eed9a4', '#57a86b', '#27694a', '#6d5136'],
  ['#f6e0ac', '#2f8f6e', '#185c46', '#5f4a34'],
];
function drawIsland(isl, p) {
  const w = isl.r * 2 * p.scale, peakH = isl.peak * p.scale * 1.55;
  if (p.x < -w || p.x > W + w) return;
  const [sand, green, dark, rock] = PALETTES[isl.hue];
  const baseY = p.y;
  // lagoon + sand shelf
  ctx.fillStyle = 'rgba(110,230,220,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x, baseY, w * 0.62, w * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sand;
  ctx.beginPath(); ctx.ellipse(p.x, baseY, w * 0.52, w * 0.075, 0, 0, Math.PI * 2); ctx.fill();
  // mountain body with lit/shadow faces
  const peakX = p.x - w * 0.06, peakY = baseY - peakH;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.5, baseY);
  ctx.quadraticCurveTo(p.x - w * 0.34, baseY - peakH * 0.55, peakX, peakY);
  ctx.quadraticCurveTo(p.x + w * 0.30, baseY - peakH * 0.5, p.x + w * 0.5, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = green;
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.5, baseY);
  ctx.quadraticCurveTo(p.x - w * 0.34, baseY - peakH * 0.55, peakX, peakY);
  ctx.quadraticCurveTo(p.x - w * 0.02, baseY - peakH * 0.42, p.x + w * 0.10, baseY);
  ctx.closePath(); ctx.fill();
  // rocky crown + vegetation speckle
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(peakX - w * 0.09, peakY + peakH * 0.20); ctx.lineTo(peakX, peakY);
  ctx.lineTo(peakX + w * 0.10, peakY + peakH * 0.22); ctx.lineTo(peakX + w * 0.02, peakY + peakH * 0.30);
  ctx.closePath(); ctx.fill();
  if (p.fwd < 5200) {
    ctx.fillStyle = 'rgba(16,80,48,0.8)';
    for (let i = 0; i < 26; i++) {
      const fx = p.x + Math.sin(i * 37.7 + isl.x) * w * 0.36;
      const fy = baseY - Math.abs(Math.sin(i * 21.3)) * peakH * 0.42 - 4;
      const s = Math.max(2, w * 0.008);
      ctx.beginPath(); ctx.arc(fx, fy, s, 0, Math.PI * 2); ctx.fill();
    }
    // palms on the shore
    ctx.strokeStyle = '#14663f'; ctx.lineWidth = Math.max(1.4, w * 0.004); ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const fx = p.x + (i - 3) * w * 0.13 + Math.sin(isl.z + i) * w * 0.02;
      const fh = Math.max(8, w * 0.045);
      ctx.beginPath(); ctx.moveTo(fx, baseY - 2); ctx.quadraticCurveTo(fx + fh * 0.2, baseY - fh * 0.7, fx + fh * 0.35, baseY - fh); ctx.stroke();
      for (let fr = 0; fr < 5; fr++) {
        const a = -0.4 - fr * 0.55;
        ctx.beginPath(); ctx.moveTo(fx + fh * 0.35, baseY - fh);
        ctx.quadraticCurveTo(fx + fh * 0.35 + Math.cos(a) * fh * 0.5, baseY - fh + Math.sin(a) * fh * 0.4 - fh * 0.18,
          fx + fh * 0.35 + Math.cos(a) * fh * 0.85, baseY - fh + Math.sin(a) * fh * 0.55);
        ctx.stroke();
      }
    }
  }
  // runway drawn separately after all islands so nearer isles cannot paint over it
  if (p.fwd < 4200 && w > 120) {
    ctx.font = 'italic 600 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,248,230,0.92)';
    ctx.fillText(isl.name, p.x, baseY + 26);
  }
}

function drawRunway(p, islandW) {
  const near = project(RUNWAY.x, RUNWAY.z + RUNWAY.length / 2, 8);
  const far = project(RUNWAY.x, RUNWAY.z - RUNWAY.length / 2, 8);
  if (!near || !far) return;
  const nw = RUNWAY.width * near.scale, fw = RUNWAY.width * far.scale;
  ctx.fillStyle = '#3c4148';
  ctx.beginPath();
  ctx.moveTo(near.x - nw / 2, near.y); ctx.lineTo(near.x + nw / 2, near.y);
  ctx.lineTo(far.x + fw / 2, far.y); ctx.lineTo(far.x - fw / 2, far.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f5f2e8'; ctx.lineWidth = Math.max(1.5, nw * 0.02);
  ctx.beginPath(); ctx.moveTo(near.x - nw / 2, near.y); ctx.lineTo(far.x - fw / 2, far.y);
  ctx.moveTo(near.x + nw / 2, near.y); ctx.lineTo(far.x + fw / 2, far.y); ctx.stroke();
  // centreline dashes + threshold bars + edge lights
  for (let i = 0; i < 9; i++) {
    const t0 = i / 9, t1 = t0 + 0.045;
    const x0 = near.x + (far.x - near.x) * t0, y0 = near.y + (far.y - near.y) * t0;
    const x1 = near.x + (far.x - near.x) * t1, y1 = near.y + (far.y - near.y) * t1;
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(1.5, nw * 0.035 * (1 - t0 * 0.7));
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(near.x + i * nw * 0.16 - nw * 0.035, near.y - nw * 0.10, nw * 0.07, nw * 0.10);
  }
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = near.x + (far.x - near.x) * t, y = near.y + (far.y - near.y) * t;
    const half = (nw + (fw - nw) * t) / 2;
    for (const sx of [-1, 1]) {
      const g = ctx.createRadialGradient(x + sx * half, y, 0, x + sx * half, y, 12);
      g.addColorStop(0, 'rgba(255,220,130,0.95)'); g.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + sx * half, y, 12, 0, Math.PI * 2); ctx.fill();
    }
  }
  // little tower + hangar beside the strip
  const tx = near.x + nw * 0.95, ty = near.y;
  const th = Math.max(14, islandW * 0.06);
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(tx, ty - th, th * 0.34, th);
  ctx.fillStyle = '#274b63'; ctx.fillRect(tx - th * 0.06, ty - th * 1.18, th * 0.46, th * 0.2);
  ctx.fillStyle = '#b3312a'; ctx.beginPath();
  ctx.moveTo(tx + th * 0.7, ty); ctx.lineTo(tx + th * 0.7, ty - th * 0.42);
  ctx.quadraticCurveTo(tx + th * 1.25, ty - th * 0.78, tx + th * 1.8, ty - th * 0.42);
  ctx.lineTo(tx + th * 1.8, ty); ctx.closePath(); ctx.fill();
}

function drawRing(ring, idx, t) {
  const p = project(ring.x, ring.z, ring.alt);
  if (!p || p.fwd > 9000) return;
  const next = idx === state.ring, done = idx < state.ring;
  const rad = ring.r * p.scale;
  if (rad < 3) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(state.roll * 0.35);
  const pulse = next ? 1 + Math.sin(t * 4) * 0.035 : 1;
  ctx.scale(pulse, pulse * 0.94);
  if (next) {
    const g = ctx.createRadialGradient(0, 0, rad * 0.55, 0, 0, rad * 1.5);
    g.addColorStop(0, 'rgba(255,205,90,0)'); g.addColorStop(0.72, 'rgba(255,205,90,0.34)');
    g.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineWidth = Math.max(2.5, rad * 0.085);
  ctx.strokeStyle = done ? 'rgba(140,230,170,0.55)' : next ? '#ffd166' : 'rgba(255,209,102,0.62)';
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1.2, rad * 0.03);
  ctx.strokeStyle = done ? 'rgba(220,255,230,0.5)' : 'rgba(255,246,214,0.95)';
  ctx.beginPath(); ctx.arc(0, 0, rad * 0.93, 0, Math.PI * 2); ctx.stroke();
  // chevrons pointing through the next ring
  if (next && rad > 26) {
    ctx.fillStyle = '#fff3cf';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * rad * 0.52, -rad * 0.16); ctx.lineTo(sx * rad * 0.30, 0); ctx.lineTo(sx * rad * 0.52, rad * 0.16);
      ctx.lineTo(sx * rad * 0.42, 0); ctx.closePath(); ctx.fill();
    }
    ctx.font = `700 ${Math.max(13, rad * 0.24)}px Verdana, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e6'; ctx.fillText(String(idx + 1), 0, -rad - 16);
  }
  ctx.restore();
}

function drawCockpit(t) {
  // canopy frame
  ctx.fillStyle = '#14242f';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * 0.52); ctx.quadraticCurveTo(W * 0.16, H * 0.78, W * 0.30, H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, H); ctx.lineTo(W, H * 0.52); ctx.quadraticCurveTo(W * 0.84, H * 0.78, W * 0.70, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,36,47,0.55)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H * 0.07); ctx.stroke();
  // nose + prop blur ahead
  ctx.fillStyle = '#c93a30';
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.86, 150, 90, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(235,242,244,0.20)';
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.80, 330, 120, 0, 0, Math.PI * 2); ctx.fill();
  // dashboard with lit round instruments
  const dy = H - 148;
  const dash = ctx.createLinearGradient(0, dy, 0, H);
  dash.addColorStop(0, '#22343f'); dash.addColorStop(1, '#0d1a23');
  ctx.fillStyle = dash;
  ctx.beginPath(); ctx.moveTo(W * 0.20, H); ctx.quadraticCurveTo(W * 0.5, dy - 46, W * 0.80, H); ctx.closePath(); ctx.fill();
  const dials = [
    ['ALT', state.alt / 1200, `${Math.round(state.alt)}`],
    ['SPD', state.speed * 3.6 / 320, `${Math.round(state.speed * 3.6)}`],
    ['HDG', ((state.heading * 180 / Math.PI) % 360 + 360) % 360 / 360, `${Math.round(((state.heading * 180 / Math.PI) % 360 + 360) % 360)}°`],
    ['RPM', state.throttle, `${Math.round(state.throttle * 24)}`],
    ['FUEL', state.fuel, `${Math.round(state.fuel * 100)}%`],
  ];
  dials.forEach(([name, frac, text], i) => {
    const cx = W / 2 + (i - 2) * 128, cy = H - 74, r = 44;
    ctx.fillStyle = '#0a141c'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8fb6c4'; ctx.lineWidth = 3; ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2;
      ctx.strokeStyle = 'rgba(220,245,250,0.8)'; ctx.lineWidth = k % 3 ? 1.4 : 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); ctx.stroke();
    }
    const a = Math.PI * 0.75 + Math.min(1, Math.max(0, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13)); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 12px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#7fe7f2'; ctx.fillText(name, cx, cy + 24);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px Verdana, sans-serif'; ctx.fillText(text, cx, cy - 18);
  });
  // gunsight-style ring reticle
  ctx.strokeStyle = 'rgba(127,231,242,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.44, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 52, H * 0.44); ctx.lineTo(W / 2 - 20, H * 0.44);
  ctx.moveTo(W / 2 + 20, H * 0.44); ctx.lineTo(W / 2 + 52, H * 0.44);
  ctx.moveTo(W / 2, H * 0.44 - 52); ctx.lineTo(W / 2, H * 0.44 - 20);
  ctx.stroke();
}

function step(dt) {
  if (state.over) return;
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  let rollTarget = (right ? 0.62 : 0) - (left ? 0.62 : 0);
  let pitchTarget = (up ? 0.34 : 0) - (down ? 0.34 : 0);
  if (mouseSeen && !left && !right) rollTarget = Math.max(-0.7, Math.min(0.7, mouseX * 0.85));
  if (mouseSeen && !up && !down) pitchTarget = Math.max(-0.4, Math.min(0.4, -mouseY * 0.45));
  if (SHOT) { rollTarget = state.roll; pitchTarget = state.pitch; }
  state.roll += (rollTarget - state.roll) * Math.min(1, dt * 3.2);
  state.pitch += (pitchTarget - state.pitch) * Math.min(1, dt * 2.6);
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) state.throttle = Math.min(1, state.throttle + dt * 0.45);
  if (keys.has('ControlLeft') || keys.has('ControlRight')) state.throttle = Math.max(0, state.throttle - dt * 0.45);
  if (keys.has('Space')) state.throttle = Math.max(0, state.throttle - dt * 1.2);

  const targetSpeed = 18 + state.throttle * 78 - state.pitch * 26;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.55);
  state.heading += Math.sin(state.roll) * dt * 0.62 * (46 / Math.max(state.speed, 24));
  state.alt += (Math.sin(state.pitch) * state.speed * 0.62 - (state.speed < 30 ? (30 - state.speed) * 0.55 : 0)) * dt;
  state.x += Math.sin(state.heading) * state.speed * dt;
  state.z -= Math.cos(state.heading) * state.speed * dt;
  state.prop += dt * (6 + state.throttle * 46);
  state.time += dt;
  state.fuel = Math.max(0, state.fuel - dt * (0.0016 + state.throttle * 0.0042));
  if (state.fuel <= 0) state.throttle = Math.max(0, state.throttle - dt * 0.3);
  if (state.msgT > 0) { state.msgT -= dt; if (state.msgT <= 0 && !SHOT) state.message = ''; }

  // ring threading
  const ring = RINGS[state.ring];
  if (ring) {
    const d = Math.hypot(state.x - ring.x, state.z - ring.z);
    if (d < ring.r * 0.92 && Math.abs(state.alt - ring.alt) < ring.r) {
      state.ring++;
      state.message = state.ring >= RINGS.length ? 'All rings! Land on Home Field runway' : `Ring ${state.ring} threaded — ${RINGS.length - state.ring} to go`;
      state.msgT = 3.2;
    }
  }
  // terrain / water / landing
  const ground = islandHeightAt(state.x, state.z);
  const onRunway = Math.abs(state.x - RUNWAY.x) < RUNWAY.width && Math.abs(state.z - RUNWAY.z) < RUNWAY.length / 2;
  if (state.alt <= Math.max(6, ground + 4)) {
    if (onRunway && state.ring >= RINGS.length && state.speed < 58 && Math.abs(state.roll) < 0.25) {
      state.landed = true;
      state.over = { title: 'Touchdown at Home Field!', lines: [
        `Sortie complete in ${fmtTime(state.time)} · fuel ${Math.round(state.fuel * 100)}% left`,
        `Airframe ${Math.round((1 - state.damage) * 100)}% · the archipelago applauds`,
        'Press R or click to fly again'] };
    } else if (onRunway && state.speed < 58) {
      state.alt = 8; state.speed *= 0.985;
      if (state.ring < RINGS.length) { state.message = 'Too soon — finish the rings first!'; state.msgT = 2; }
    } else {
      state.damage = Math.min(1, state.damage + 0.55);
      state.over = { title: ground > 20 ? 'You clipped the island' : 'Splashdown in the lagoon', lines: [
        `Rings threaded ${state.ring} / ${RINGS.length} · time ${fmtTime(state.time)}`,
        'Throttle discipline and a gentle flare save aeroplanes',
        'Press R or click to try again'] };
    }
  }
  if (state.alt > 1500) state.alt = 1500;
  state.shake = state.speed < 30 ? 2.2 : state.damage > 0.6 ? 1.2 : 0;
}

function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

function render(t) {
  ctx.save();
  if (state.shake) ctx.translate(Math.sin(t * 47) * state.shake, Math.cos(t * 39) * state.shake);
  drawSkyAndSea(t);
  const islands = ISLANDS.map(isl => ({ isl, p: project(isl.x, isl.z, 0) })).filter(o => o.p)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { isl, p } of islands) drawIsland(isl, p);
  const homeP = project(RUNWAY.x, RUNWAY.z, 0);
  if (homeP && homeP.fwd < 6500) drawRunway(homeP, 1100 * 2 * homeP.scale);
  drawClouds();
  // far rings first
  [...RINGS.keys()].filter(i => i >= state.ring && i <= state.ring + 2).sort((a, b) => {
    const pa = project(RINGS[a].x, RINGS[a].z, RINGS[a].alt), pb = project(RINGS[b].x, RINGS[b].z, RINGS[b].alt);
    return (pb ? pb.fwd : 0) - (pa ? pa.fwd : 0);
  }).forEach(i => drawRing(RINGS[i], i, t));

  if (state.cockpit) drawCockpit(t);
  else drawPlane(ctx, W / 2, H * 0.66, 1.06, state.roll, state.pitch, state.prop, state.throttle);
  ctx.restore();

  const target = RINGS[state.ring];
  let ringBearing = 0, ringDist = 'RUNWAY', ringLabel = 'LAND AT HOME FIELD';
  const tx = target ? target.x : RUNWAY.x, tz = target ? target.z : RUNWAY.z;
  const dx = tx - state.x, dz = tz - state.z;
  const dist = Math.hypot(dx, dz);
  const bearing = Math.atan2(dx, -dz);
  ringBearing = bearing - state.heading;
  ringDist = dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
  if (target) ringLabel = `NEXT RING ${state.ring + 1} · ALT ${target.alt} m`;

  drawHud(ctx, W, H, {
    headingDeg: state.heading * 180 / Math.PI,
    speedKmh: state.speed * 3.6, altitude: Math.max(0, state.alt),
    roll: state.roll, pitch: state.pitch, throttle: state.throttle,
    fuel: state.fuel, damage: state.damage,
    ringsDone: state.ring, ringsTotal: RINGS.length,
    timeText: fmtTime(state.time),
    mission: state.ring >= RINGS.length ? 'Land on the runway' : 'Thread the golden rings',
    ringLabel, ringDist, ringBearing,
    message: state.message, banner: state.over,
  });
  if (!SHOT && !state.over) {
    ctx.font = '600 15px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(240,250,252,0.88)';
    ctx.fillText('← → / mouse bank · ↑ ↓ pitch · Shift/Ctrl throttle · C cockpit · R restart', W / 2, H - 18);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(SHOT ? 0 : dt);
  if (SHOT) state.prop += 0.9;
  render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
