// Glass-cockpit HUD: heading tape, speed + altitude tapes, round gauges,
// fuel/damage bars, ring tracker and minimap. Everything is lit amber/cyan.

import { compassName } from './world.js';

const AMBER = '#ffb84d', CYAN = '#7fe7f2', INK = 'rgba(8,26,38,0.62)';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = INK;
  ctx.strokeStyle = 'rgba(127,231,242,0.45)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function label(ctx, text, x, y, size = 13, color = CYAN, align = 'center') {
  ctx.fillStyle = color; ctx.font = `700 ${size}px Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}

export function drawHeadingTape(ctx, W, headingDeg) {
  const cx = W / 2, y = 34, w = 460;
  panel(ctx, cx - w / 2, 12, w, 46);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2 + 6, 14, w - 12, 42); ctx.clip();
  for (let d = -60; d <= 60; d += 5) {
    const deg = Math.round((headingDeg + d) / 5) * 5;
    const x = cx + (deg - headingDeg) * 3.4;
    const norm = ((deg % 360) + 360) % 360;
    ctx.strokeStyle = 'rgba(200,240,248,0.8)'; ctx.lineWidth = norm % 30 === 0 ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, norm % 30 === 0 ? 30 : 37); ctx.stroke();
    if (norm % 30 === 0) label(ctx, norm % 90 === 0 ? compassName(norm) : String(norm / 10).padStart(2, '0'), x, 24, 14, norm % 90 === 0 ? AMBER : '#dff6fb');
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(cx - 9, 58); ctx.lineTo(cx + 9, 58); ctx.lineTo(cx, 70); ctx.closePath(); ctx.fill();
  label(ctx, `${String(Math.round(((headingDeg % 360) + 360) % 360)).padStart(3, '0')}°`, cx, 84, 17, '#fff');
}

function tape(ctx, x, y, h, value, step, fmt, title, accent) {
  panel(ctx, x, y, 92, h);
  label(ctx, title, x + 46, y + 18, 12, accent);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 30, 84, h - 40); ctx.clip();
  const midY = y + h / 2 + 8;
  const base = Math.round(value / step) * step;
  for (let i = -6; i <= 6; i++) {
    const v = base + i * step;
    if (v < 0) continue;
    const yy = midY - (v - value) * (46 / step);
    ctx.strokeStyle = 'rgba(200,240,248,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 12, yy); ctx.lineTo(x + 30, yy); ctx.stroke();
    label(ctx, fmt(v), x + 58, yy, 14, '#dff6fb');
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,184,77,0.92)';
  ctx.beginPath(); ctx.roundRect(x + 8, midY - 17, 76, 34, 8); ctx.fill();
  label(ctx, fmt(Math.round(value)), x + 46, midY + 1, 19, '#231603');
}

function gauge(ctx, cx, cy, r, frac, title, text, color) {
  panel(ctx, cx - r - 12, cy - r - 12, (r + 12) * 2, (r + 12) * 2 + 18, 16);
  ctx.strokeStyle = 'rgba(200,240,248,0.35)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(1, Math.max(0, frac)))); ctx.stroke();
  const a = Math.PI * (0.75 + 1.5 * Math.min(1, Math.max(0, frac)));
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
  label(ctx, text, cx, cy + r * 0.52, 16, '#fff');
  label(ctx, title, cx, cy + r + 22, 11.5, CYAN);
}

function bar(ctx, x, y, w, frac, title, color) {
  label(ctx, title, x, y, 11.5, CYAN, 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y + 10, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y + 10, Math.max(6, w * Math.min(1, Math.max(0, frac))), 11, 5); ctx.fill();
}

export function drawHud(ctx, W, H, s) {
  drawHeadingTape(ctx, W, s.headingDeg);
  tape(ctx, 26, H / 2 - 170, 340, s.speedKmh, 20, v => String(v), 'SPEED km/h', CYAN);
  tape(ctx, W - 118, H / 2 - 170, 340, s.altitude, 100, v => String(v), 'ALTITUDE m', AMBER);

  // artificial horizon, bottom centre-left of the plane
  const hx = 196, hy = H - 104;
  panel(ctx, hx - 62, hy - 62, 124, 124, 18);
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, 50, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-s.roll); ctx.translate(0, s.pitch * 60);
  ctx.fillStyle = '#2e7fb8'; ctx.fillRect(-70, -90, 140, 90);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-70, 0, 140, 90);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.stroke();
  ctx.lineWidth = 1.4;
  for (const dy of [-30, -15, 15, 30]) { ctx.beginPath(); ctx.moveTo(-18, dy); ctx.lineTo(18, dy); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 34, hy); ctx.lineTo(hx - 12, hy); ctx.lineTo(hx, hy + 9);
  ctx.lineTo(hx + 12, hy); ctx.lineTo(hx + 34, hy); ctx.stroke();
  label(ctx, 'ATTITUDE', hx, hy + 74, 11, CYAN);

  gauge(ctx, W - 196, H - 104, 46, s.throttle, 'THROTTLE', `${Math.round(s.throttle * 100)}%`, AMBER);
  bar(ctx, W - 300, H - 196, 150, s.fuel, 'FUEL', s.fuel < 0.22 ? '#ff5a4d' : '#7fe7a2');
  bar(ctx, W - 300, H - 158, 150, 1 - s.damage, 'AIRFRAME', s.damage > 0.6 ? '#ff5a4d' : CYAN);

  // mission card, top-left
  panel(ctx, 26, 26, 252, 118);
  label(ctx, 'SUNSPILL SORTIE', 152, 48, 15, AMBER);
  label(ctx, s.mission, 152, 74, 14.5, '#fff');
  label(ctx, `RINGS  ${s.ringsDone} / ${s.ringsTotal}`, 152, 100, 15, CYAN);
  label(ctx, `TIME  ${s.timeText}`, 152, 124, 14, '#dff6fb');

  // next-ring arrow + distance, top-right
  panel(ctx, W - 278, 26, 252, 92);
  label(ctx, s.ringLabel, W - 152, 50, 14, AMBER);
  ctx.save(); ctx.translate(W - 216, 88); ctx.rotate(s.ringBearing);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 12); ctx.lineTo(0, 5); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, s.ringDist, W - 128, 88, 19, '#fff');

  if (s.message) {
    ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(s.message).width + 56;
    panel(ctx, W / 2 - w / 2, 118, w, 54, 16);
    label(ctx, s.message, W / 2, 146, 27, '#ffe9b8');
  }
  if (s.banner) {
    ctx.fillStyle = 'rgba(6,20,32,0.55)'; ctx.fillRect(0, 0, W, H);
    label(ctx, s.banner.title, W / 2, H / 2 - 66, 58, '#ffe9b8');
    s.banner.lines.forEach((line, i) => label(ctx, line, W / 2, H / 2 + i * 34, 21, '#eaf7fb'));
  }
}
