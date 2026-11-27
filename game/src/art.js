// Every picture in the game is drawn here with canvas primitives — no image
// files, no borrowed art. Each draw function takes the canvas context, the
// position and a small animation clock so the turkey bobs, the farmer pumps
// his legs and the oven fire flickers.

export function drawSky(c, stage, w, h, t) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.55, stage.skyMid);
  g.addColorStop(1, stage.skyBot);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Low autumn sun with a soft halo.
  const sx = w - 150;
  const sy = 92;
  const halo = c.createRadialGradient(sx, sy, 8, sx, sy, 120);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
  halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
  c.fillStyle = halo;
  c.fillRect(sx - 120, sy - 120, 240, 240);
  c.fillStyle = '#fff3c4';
  c.beginPath();
  c.arc(sx, sy, 34, 0, Math.PI * 2);
  c.fill();
}

export function drawClouds(c, w, h, t, offset) {
  c.fillStyle = 'rgba(255, 250, 235, 0.85)';
  const clouds = [
    { x: 120, y: 70, s: 1 },
    { x: 430, y: 46, s: 0.7 },
    { x: 700, y: 96, s: 1.25 },
    { x: 880, y: 52, s: 0.6 },
  ];
  for (const cl of clouds) {
    const x = (((cl.x - offset * 0.12) % (w + 220)) + w + 220) % (w + 220) - 110;
    const s = cl.s;
    c.beginPath();
    c.ellipse(x, cl.y, 42 * s, 16 * s, 0, 0, Math.PI * 2);
    c.ellipse(x - 26 * s, cl.y + 6 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 28 * s, cl.y + 6 * s, 28 * s, 13 * s, 0, 0, Math.PI * 2);
    c.fill();
  }
}

export function drawHills(c, stage, w, groundY, offset) {
  c.fillStyle = stage.hill;
  for (let i = 0; i < 3; i++) {
    const base = i * 420 - ((offset * 0.25) % 420);
    c.beginPath();
    c.moveTo(base - 120, groundY);
    c.quadraticCurveTo(base + 90, groundY - 150, base + 300, groundY);
    c.closePath();
    c.fill();
  }
  // Scenery props drift past on the same parallax as the hills.
  const props = ['tree', 'fencepost', 'tree', 'haystack'];
  for (let i = 0; i < 4; i++) {
    const x = i * 300 + 90 - ((offset * 0.45) % 1200);
    const px = x < -80 ? x + 1200 : x;
    if (props[i] === 'tree') drawTree(c, px, groundY, stage);
    else if (props[i] === 'haystack') drawHaystack(c, px, groundY);
    else drawFencePost(c, px, groundY);
  }
}

function drawTree(c, x, groundY, stage) {
  c.fillStyle = '#5d3a1a';
  c.fillRect(x - 4, groundY - 52, 8, 52);
  c.fillStyle = stage.id === 'forest' ? '#2e5d33' : '#c96a1e';
  c.beginPath();
  c.arc(x, groundY - 66, 26, 0, Math.PI * 2);
  c.arc(x - 18, groundY - 52, 18, 0, Math.PI * 2);
  c.arc(x + 18, groundY - 52, 18, 0, Math.PI * 2);
  c.fill();
}

function drawHaystack(c, x, groundY) {
  c.fillStyle = '#d9a441';
  c.beginPath();
  c.moveTo(x - 30, groundY);
  c.quadraticCurveTo(x, groundY - 58, x + 30, groundY);
  c.closePath();
  c.fill();
  c.strokeStyle = '#a87a24';
  c.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    c.beginPath();
    c.moveTo(x + i * 14, groundY - 6);
    c.quadraticCurveTo(x + i * 10, groundY - 34, x + i * 4, groundY - 50);
    c.stroke();
  }
}

function drawFencePost(c, x, groundY) {
  c.fillStyle = '#6b4423';
  c.fillRect(x - 3, groundY - 34, 6, 34);
  c.fillRect(x - 16, groundY - 30, 32, 5);
  c.fillRect(x - 16, groundY - 18, 32, 5);
}

export function drawGround(c, stage, w, groundY, h, offset) {
  c.fillStyle = stage.groundTop;
  c.fillRect(0, groundY, w, 10);
  c.fillStyle = stage.ground;
  c.fillRect(0, groundY + 10, w, h - groundY);
  // Scrolling tufts and pebbles so the speed reads.
  c.fillStyle = stage.accent;
  for (let i = 0; i < 14; i++) {
    const x = (i * 97 - (offset % (97 * 14)) + 97 * 14) % (97 * 14) - 40;
    c.fillRect(x, groundY + 26 + (i % 3) * 14, 14, 3);
  }
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.fillRect(0, groundY + 10, w, 3);
}

// --- The turkey -----------------------------------------------------------
export function drawTurkey(c, x, y, t, opts) {
  // x, y = feet position. opts: {slide, dash, invulnerable, runPhase}
  const bob = Math.sin(t * 14) * (opts.slide ? 0 : 2.5);
  const bodyY = y - 34 + bob;
  const blink = (t % 2.7) < 0.12;
  c.save();
  if (opts.invulnerable && Math.floor(t * 14) % 2 === 0) c.globalAlpha = 0.45;
  if (opts.dash) {
    c.strokeStyle = 'rgba(255, 220, 120, 0.7)';
    c.lineWidth = 4;
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.moveTo(x - 26 - i * 12, bodyY - 8 + i * 8);
      c.lineTo(x - 46 - i * 12, bodyY - 8 + i * 8);
      c.stroke();
    }
  }
  const squash = opts.slide ? 0.62 : 1;
  c.translate(x, bodyY);
  c.scale(1, squash);
  // Tail feathers: a fan of autumn colours.
  const tailCols = ['#c96a1e', '#e8a33d', '#8a4a12', '#d94f2b', '#f2c14e'];
  for (let i = 0; i < 5; i++) {
    const a = (-0.9 + i * 0.45) * 0.9;
    c.save();
    c.rotate(a);
    c.fillStyle = tailCols[i];
    c.beginPath();
    c.ellipse(-26, -6, 20, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // Body: a plump brown oval.
  c.fillStyle = '#7a4a21';
  c.beginPath();
  c.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#8f5a2a';
  c.beginPath();
  c.ellipse(2, 4, 20, 15, 0, 0, Math.PI * 2);
  c.fill();
  // Wing, flapping with the run.
  const flap = Math.sin(t * 14) * 0.35;
  c.save();
  c.translate(-4, -2);
  c.rotate(-0.5 + flap);
  c.fillStyle = '#5d3a17';
  c.beginPath();
  c.ellipse(-12, 0, 16, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // Neck and head.
  c.fillStyle = '#7a4a21';
  c.fillRect(14, -30, 10, 22);
  c.fillStyle = '#e8b48a';
  c.beginPath();
  c.arc(20, -34, 11, 0, Math.PI * 2);
  c.fill();
  // Wattle and snood.
  c.fillStyle = '#d94f2b';
  c.beginPath();
  c.arc(22, -24, 4.5, 0, Math.PI * 2);
  c.fill();
  c.fillRect(27, -38, 3, 9);
  // Beak.
  c.fillStyle = '#f2a541';
  c.beginPath();
  c.moveTo(28, -36);
  c.lineTo(40, -32);
  c.lineTo(28, -29);
  c.closePath();
  c.fill();
  // Eye: wide and worried, blinking now and then.
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(22, -37, 4, 0, Math.PI * 2);
  c.fill();
  if (!blink) {
    c.fillStyle = '#1a1a1a';
    c.beginPath();
    c.arc(23.5, -37, 2, 0, Math.PI * 2);
    c.fill();
  }
  // Legs, running.
  const legSwing = Math.sin(t * 16) * 9;
  c.strokeStyle = '#f2a541';
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(-6, 18);
  c.lineTo(-6 + legSwing, 34 - (opts.slide ? 8 : 0));
  c.moveTo(6, 18);
  c.lineTo(6 - legSwing, 34 - (opts.slide ? 8 : 0));
  c.stroke();
  c.restore();
}

// --- The farmer -----------------------------------------------------------
export function drawFarmer(c, x, y, t) {
  // x, y = feet position. A big man in overalls with a pitchfork, mid-chase.
  const bob = Math.abs(Math.sin(t * 11)) * 3;
  const legSwing = Math.sin(t * 11) * 11;
  c.save();
  c.translate(x, y - bob);
  // Legs.
  c.strokeStyle = '#2e4a6b';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(-4, -46);
  c.lineTo(-4 + legSwing, 0);
  c.moveTo(6, -46);
  c.lineTo(6 - legSwing, 0);
  c.stroke();
  // Overalls body.
  c.fillStyle = '#2e4a6b';
  c.fillRect(-14, -92, 30, 50);
  c.fillStyle = '#c94f2b';
  c.fillRect(-14, -92, 30, 16);
  // Head with a straw hat.
  c.fillStyle = '#e8b48a';
  c.beginPath();
  c.arc(2, -104, 13, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#d9a441';
  c.beginPath();
  c.ellipse(2, -112, 22, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(-8, -126, 20, 12);
  // Angry eyes and moustache.
  c.strokeStyle = '#1a1a1a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-4, -108);
  c.lineTo(4, -106);
  c.moveTo(12, -108);
  c.lineTo(6, -105);
  c.stroke();
  c.fillStyle = '#4a2c14';
  c.fillRect(-4, -98, 14, 4);
  // Pitchfork, held high and waving.
  const wave = Math.sin(t * 11) * 0.18;
  c.save();
  c.translate(18, -60);
  c.rotate(0.5 + wave);
  c.strokeStyle = '#6b4423';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, -64);
  c.stroke();
  c.strokeStyle = '#c8c8c8';
  c.lineWidth = 3;
  for (const dx of [-8, 0, 8]) {
    c.beginPath();
    c.moveTo(dx, -64);
    c.lineTo(dx, -80);
    c.stroke();
  }
  c.restore();
  // Arms reaching forward.
  c.strokeStyle = '#c94f2b';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(10, -84);
  c.lineTo(26, -66);
  c.stroke();
  c.restore();
}

// --- Hazards --------------------------------------------------------------
export function drawKnife(c, x, y, w, h, t) {
  // A carving knife stuck in the ground, blade up, glinting.
  c.save();
  c.translate(x + w / 2, y + h);
  const glint = 0.55 + Math.sin(t * 6) * 0.25;
  c.fillStyle = '#5d3a1a';
  c.fillRect(-4, -14, 8, 14);
  c.fillStyle = '#8a8f96';
  c.beginPath();
  c.moveTo(-7, -14);
  c.quadraticCurveTo(-9, -h + 6, 0, -h);
  c.quadraticCurveTo(9, -h + 6, 7, -14);
  c.closePath();
  c.fill();
  c.strokeStyle = `rgba(255,255,255,${glint})`;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-3, -18);
  c.lineTo(1, -h + 8);
  c.stroke();
  c.restore();
}

export function drawFence(c, x, y, w, h) {
  c.save();
  c.translate(x, y);
  c.fillStyle = '#6b4423';
  c.fillRect(0, 0, 6, h);
  c.fillRect(w - 6, 0, 6, h);
  c.fillRect(-8, 12, w + 16, 7);
  c.fillRect(-8, 34, w + 16, 7);
  c.fillStyle = '#8a5a2b';
  c.fillRect(-8, 12, w + 16, 2);
  c.fillRect(-8, 34, w + 16, 2);
  c.restore();
}

export function drawOven(c, x, y, w, h, t) {
  // A hot Thanksgiving oven, door glowing, fire licking out of the cracks.
  c.save();
  c.translate(x, y);
  c.fillStyle = '#3a3a3a';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#555';
  c.fillRect(4, 4, w - 8, 14);
  c.fillStyle = '#1a1a1a';
  c.fillRect(10, 26, w - 20, h - 40);
  const flick = 0.6 + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.1;
  const glow = c.createRadialGradient(w / 2, h - 26, 4, w / 2, h - 26, 44);
  glow.addColorStop(0, `rgba(255, 190, 60, ${flick})`);
  glow.addColorStop(0.6, `rgba(230, 90, 20, ${flick * 0.7})`);
  glow.addColorStop(1, 'rgba(120, 20, 0, 0)');
  c.fillStyle = glow;
  c.fillRect(10, 26, w - 20, h - 40);
  // Flames.
  c.fillStyle = '#ffb43c';
  for (let i = 0; i < 3; i++) {
    const fx = 22 + i * 24 + Math.sin(t * 7 + i * 2) * 3;
    const fh = 18 + Math.sin(t * 11 + i) * 5;
    c.beginPath();
    c.moveTo(fx - 8, h - 16);
    c.quadraticCurveTo(fx, h - 16 - fh, fx + 8, h - 16);
    c.closePath();
    c.fill();
  }
  // Burner knobs and a "HOT!" sign.
  c.fillStyle = '#ddd';
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(22 + i * 26, 11, 4, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#d94f2b';
  c.font = 'bold 13px sans-serif';
  c.textAlign = 'center';
  c.fillText('HOT!', w / 2, h - 6);
  c.restore();
}

export function drawBranch(c, x, y, w, h, t) {
  // A low branch strung between two posts, leaves dangling: the bar hangs
  // 40 px above the ground, so a standing turkey bumps it and a sliding
  // turkey (34 px tall) slips underneath.
  c.save();
  c.translate(x, y);
  // Posts.
  c.fillStyle = '#6b4423';
  c.fillRect(0, h, 7, 40);
  c.fillRect(w - 7, h, 7, 40);
  // The branch itself.
  c.fillStyle = '#5d3a17';
  c.beginPath();
  c.roundRect(-4, 0, w + 8, 12, 6);
  c.fill();
  // Dangling leaves and a couple of acorns.
  c.fillStyle = '#2e7a2e';
  const sway = Math.sin(t * 3) * 2;
  for (let i = 0; i < 4; i++) {
    const lx = 8 + i * ((w - 16) / 3) + sway;
    c.beginPath();
    c.ellipse(lx, 20, 7, 10, 0.2, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#8a5a2b';
  c.beginPath();
  c.arc(w * 0.3, 26, 4, 0, Math.PI * 2);
  c.arc(w * 0.7, 24, 4, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function drawPumpkin(c, x, y, w, h, t, roll) {
  c.save();
  c.translate(x + w / 2, y + h);
  c.rotate(Math.sin(t * 2) * 0.08);
  c.fillStyle = '#e8721c';
  c.beginPath();
  c.ellipse(0, -h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#b8550f';
  c.lineWidth = 2;
  for (const dx of [-12, 0, 12]) {
    c.beginPath();
    c.ellipse(dx * 0.5, -h / 2, 7, h / 2 - 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = '#2e5d33';
  c.fillRect(-3, -h - 4, 6, 8);
  // A grumpy carved face, because it is rolling at you.
  c.fillStyle = '#2a1208';
  c.beginPath();
  c.moveTo(-14, -h / 2 - 8);
  c.lineTo(-6, -h / 2 - 2);
  c.lineTo(-14, -h / 2 + 2);
  c.closePath();
  c.moveTo(14, -h / 2 - 8);
  c.lineTo(6, -h / 2 - 2);
  c.lineTo(14, -h / 2 + 2);
  c.closePath();
  c.fill();
  c.restore();
}

// --- Pickups --------------------------------------------------------------
export function drawCorn(c, x, y, r, t) {
  const bobY = Math.sin(t * 5 + x * 0.05) * 3;
  c.save();
  c.translate(x, y + bobY);
  c.rotate(Math.sin(t * 3) * 0.15);
  c.fillStyle = '#2e7a2e';
  c.beginPath();
  c.moveTo(0, -r - 8);
  c.lineTo(-7, -r + 2);
  c.lineTo(7, -r + 2);
  c.closePath();
  c.fill();
  c.fillStyle = '#f2c14e';
  c.beginPath();
  c.ellipse(0, 0, r * 0.72, r, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#d9a441';
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      c.beginPath();
      c.arc(col * 4.5, row * 6, 1.6, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

export function drawFeather(c, x, y, r, t) {
  const bobY = Math.sin(t * 5 + x * 0.05) * 4;
  c.save();
  c.translate(x, y + bobY);
  c.rotate(Math.sin(t * 2.4) * 0.25 - 0.4);
  const g = c.createLinearGradient(0, -r - 6, 0, r + 6);
  g.addColorStop(0, '#f2c14e');
  g.addColorStop(1, '#c96a1e');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, 8, r + 4, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#8a4a12';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -r - 6);
  c.lineTo(0, r + 8);
  c.stroke();
  c.restore();
}

export function drawPie(c, x, y, r, t) {
  const bobY = Math.sin(t * 5 + x * 0.05) * 3;
  c.save();
  c.translate(x, y + bobY);
  c.fillStyle = '#d9a441';
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, r, Math.PI * 1.05, Math.PI * 1.95);
  c.closePath();
  c.fill();
  c.fillStyle = '#e8721c';
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, r - 4, Math.PI * 1.1, Math.PI * 1.9);
  c.closePath();
  c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(-4, -6, 3.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
