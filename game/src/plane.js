// The aircraft: a red-and-cream propeller plane drawn as layered vector shapes,
// seen from a chase camera. Banking, pitch and the spinning prop are animated.

export function drawPlane(ctx, cx, cy, scale, roll, pitch, propAngle, throttle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.12));
  ctx.translate(0, pitch * 26);

  // soft shadow-glow under the fuselage
  ctx.fillStyle = 'rgba(20,40,60,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 58, 150, 20, 0, 0, Math.PI * 2); ctx.fill();

  // tail fin + rudder
  ctx.fillStyle = '#b3312a';
  ctx.beginPath();
  ctx.moveTo(-6, -34); ctx.lineTo(4, -96); ctx.lineTo(26, -92); ctx.lineTo(20, -30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.beginPath();
  ctx.moveTo(2, -80); ctx.lineTo(8, -94); ctx.lineTo(24, -91); ctx.lineTo(19, -76);
  ctx.closePath(); ctx.fill();

  // horizontal stabilisers
  ctx.fillStyle = '#c93a30';
  ctx.beginPath();
  ctx.moveTo(-118, -16); ctx.lineTo(-30, -30); ctx.lineTo(30, -30); ctx.lineTo(118, -16);
  ctx.lineTo(104, 2); ctx.lineTo(-104, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(-118, -16, 26, 7); ctx.fillRect(92, -16, 26, 7);

  // main wing (behind fuselage), slight dihedral
  const wingGrad = ctx.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, '#8f241f'); wingGrad.addColorStop(0.5, '#d8443a');
  wingGrad.addColorStop(1, '#8f241f');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-268, 34); ctx.lineTo(-58, 2); ctx.lineTo(58, 2); ctx.lineTo(268, 34);
  ctx.lineTo(252, 58); ctx.lineTo(52, 34); ctx.lineTo(-52, 34); ctx.lineTo(-252, 58);
  ctx.closePath(); ctx.fill();
  // cream wing tips + roundels
  ctx.fillStyle = '#f4e3c2';
  ctx.beginPath(); ctx.moveTo(-268, 34); ctx.lineTo(-216, 26); ctx.lineTo(-208, 50); ctx.lineTo(-252, 58); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(268, 34); ctx.lineTo(216, 26); ctx.lineTo(208, 50); ctx.lineTo(252, 58); ctx.closePath(); ctx.fill();
  for (const sx of [-168, 168]) {
    ctx.fillStyle = '#f7ecd4'; ctx.beginPath(); ctx.arc(sx, 34, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d6f77'; ctx.beginPath(); ctx.arc(sx, 34, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a33d'; ctx.beginPath(); ctx.arc(sx, 34, 5, 0, Math.PI * 2); ctx.fill();
  }
  // aileron lines
  ctx.strokeStyle = 'rgba(90,20,16,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-240, 48); ctx.lineTo(-70, 26); ctx.moveTo(240, 48); ctx.lineTo(70, 26); ctx.stroke();

  // fuselage: tapered body from tail (top) to cowling (bottom, toward camera)
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, '#9c2a23'); bodyGrad.addColorStop(0.38, '#e05246');
  bodyGrad.addColorStop(0.55, '#f0705f'); bodyGrad.addColorStop(1, '#8f241f');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(30, -30, 44, 16, 42, 62);
  ctx.bezierCurveTo(40, 104, 24, 128, 0, 132);
  ctx.bezierCurveTo(-24, 128, -40, 104, -42, 62);
  ctx.bezierCurveTo(-44, 16, -30, -30, 0, -52);
  ctx.closePath(); ctx.fill();
  // cream cheatline
  ctx.strokeStyle = '#f4e3c2'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-40, 66); ctx.quadraticCurveTo(0, 84, 40, 66); ctx.stroke();

  // canopy with lit glass + pilot silhouette
  const glass = ctx.createLinearGradient(-24, -34, 24, 34);
  glass.addColorStop(0, '#bfe9f2'); glass.addColorStop(0.45, '#3d7f96'); glass.addColorStop(1, '#173d52');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.bezierCurveTo(24, -26, 27, 8, 20, 34);
  ctx.bezierCurveTo(12, 48, -12, 48, -20, 34);
  ctx.bezierCurveTo(-27, 8, -24, -26, 0, -40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(24,32,44,0.85)';
  ctx.beginPath(); ctx.arc(0, 8, 11, 0, Math.PI * 2); ctx.fill();      // helmet
  ctx.beginPath(); ctx.ellipse(0, 30, 15, 12, 0, 0, Math.PI * 2); ctx.fill(); // shoulders
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-16, -22); ctx.quadraticCurveTo(-6, -34, 8, -36); ctx.stroke();
  ctx.strokeStyle = '#5d1712'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, 46); ctx.stroke();

  // cowling + exhausts
  ctx.fillStyle = '#7e1f1a';
  ctx.beginPath(); ctx.ellipse(0, 116, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2c30';
  ctx.beginPath(); ctx.ellipse(-30, 108, 7, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(30, 108, 7, 5, -0.5, 0, Math.PI * 2); ctx.fill();

  // propeller disc (translucent) + two blades + spinner
  const blur = 0.10 + throttle * 0.16;
  ctx.fillStyle = `rgba(230,238,240,${blur})`;
  ctx.beginPath(); ctx.ellipse(0, 128, 118, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${blur + 0.12})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 128, 118, 30, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(0, 128); ctx.scale(1, 0.26); ctx.rotate(propAngle);
  ctx.fillStyle = 'rgba(38,34,36,0.88)';
  ctx.beginPath(); ctx.ellipse(0, -104, 13, 104, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 104, 13, 104, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath(); ctx.ellipse(0, -196, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 196, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f4e3c2';
  ctx.beginPath(); ctx.ellipse(0, 128, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b3312a';
  ctx.beginPath(); ctx.ellipse(0, 128, 6, 5, 0, 0, Math.PI * 2); ctx.fill();

  // landing gear legs + wheels (visible in chase view)
  ctx.strokeStyle = '#3a3f45'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 96); ctx.lineTo(-52, 138); ctx.moveTo(30, 96); ctx.lineTo(52, 138); ctx.stroke();
  for (const sx of [-56, 56]) {
    ctx.fillStyle = '#1c1e22'; ctx.beginPath(); ctx.ellipse(sx, 146, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9ced4'; ctx.beginPath(); ctx.arc(sx, 146, 6, 0, Math.PI * 2); ctx.fill();
  }
  // nav lights: red left, green right, white tail — lit
  const lamp = (x, y, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
    g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  };
  lamp(-262, 42, 'rgba(255,60,50,0.9)');
  lamp(262, 42, 'rgba(60,255,140,0.9)');
  lamp(0, -96, 'rgba(255,255,240,0.9)');

  ctx.restore();
}
