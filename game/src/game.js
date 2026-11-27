// Turkey Run — the game itself: screens, the turkey's physics, the run, the
// HUD and the end of the line. The world (world.js) scrolls the hazards; the
// art (art.js) draws them; this file decides what happens when.
import {
  ESCAPE_DISTANCE_M,
  GROUND_Y,
  PHYSICS,
  PX_PER_METER,
  RUN,
  SCORE,
  TURKEY_X,
  VIEW,
} from './config.js';
import { makeRng } from './rng.js';
import { createWorld, stageFor, turkeyBox, updateWorld } from './world.js';
import {
  drawBranch,
  drawClouds,
  drawCorn,
  drawFarmer,
  drawFeather,
  drawFence,
  drawGround,
  drawHills,
  drawKnife,
  drawOven,
  drawPie,
  drawPumpkin,
  drawSky,
  drawTurkey,
} from './art.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { createInput } from './input.js';

const $ = (id) => document.getElementById(id);

function newTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y, // feet
    vy: 0,
    jumps: 0, // jumps used since leaving the ground
    sliding: 0,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    runPhase: 0,
  };
}

export function createGame(canvas) {
  const c = canvas.getContext('2d');
  const input = createInput(canvas);
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 0) || Math.floor(Math.random() * 1e9);
  const shot = params.get('shot') || '';

  const game = {
    state: 'title', // title | play | paused | caught | escaped
    time: 0,
    turkey: newTurkey(),
    world: createWorld(makeRng(seed)),
    score: 0,
    lives: RUN.startLives,
    distanceM: 0,
    stage: stageFor(0),
    best: 0,
    flash: 0, // red flash after a hit
    endReason: '',
    debugHits: [], // {kind, dist, lives, gap} — how the run ended, for tuning
    buttons: [], // {x, y, w, h, label, action} hit-tested each frame
    shot,
    seed,
  };
  game.world.farmerGap = RUN.farmerGapStart;

  function startRun() {
    game.turkey = newTurkey();
    game.world = createWorld(makeRng(seed + Math.floor(Math.random() * 1000)));
    game.world.farmerGap = RUN.farmerGapStart;
    game.score = 0;
    game.cornScore = 0;
    game.lives = RUN.startLives;
    game.distanceM = 0;
    game.stage = stageFor(0);
    game.state = 'play';
    game.flash = 0;
    sfx.stopAlarm();
    sfx.click();
  }

  function endRun(escaped, reason) {
    game.state = escaped ? 'escaped' : 'caught';
    game.endReason = reason;
    game.best = Math.max(game.best, game.score);
    sfx.stopAlarm();
    if (escaped) sfx.escaped();
    else sfx.caught();
  }

  function doJump() {
    const t = game.turkey;
    if (game.state !== 'play') return;
    if (t.jumps === 0) {
      t.vy = PHYSICS.jumpVelocity;
      t.jumps = 1;
      sfx.jump();
    } else if (t.jumps === 1) {
      t.vy = PHYSICS.doubleJumpVelocity;
      t.jumps = 2;
      sfx.doubleJump();
    }
    t.sliding = 0;
  }

  function doDash() {
    const t = game.turkey;
    if (game.state !== 'play' || t.dashCooldown > 0) return;
    t.dashTime = PHYSICS.dashTime;
    t.dashCooldown = PHYSICS.dashCooldown;
    sfx.dash();
  }

  function applyHit(kind) {
    const t = game.turkey;
    const w = game.world;
    game.lives -= 1;
    t.invulnerable = PHYSICS.hitInvulnerable;
    w.farmerGap = Math.max(0, w.farmerGap - RUN.farmerCloseIn);
    w.shake = 1;
    game.flash = 0.55;
    const hz = game.world.hazards.find((h) => h.kind === kind);
    game.debugHits.push({
      kind,
      dist: Math.floor(game.distanceM),
      lives: game.lives,
      gap: Math.round(w.farmerGap),
      feet: Math.round(GROUND_Y - t.y),
      vy: Math.round(t.vy),
      jumps: t.jumps,
      speed: Math.round(w.speed),
      hzX: hz ? Math.round(hz.x - (t.x + 24)) : null,
    });
    sfx.hit();
    if (game.lives <= 0 || w.farmerGap <= 0) {
      endRun(false, w.farmerGap <= 0 ? 'The farmer grabbed you by the tail feathers!' : 'Three stumbles — the farmer caught up!');
    }
  }

  function update(dt) {
    game.time += dt;
    const t = game.turkey;
    const w = game.world;

    if (game.state !== 'play') return;

    // Speed grows with distance, capped.
    const speed =
      Math.min(
        RUN.maxSpeed,
        RUN.baseSpeed + RUN.speedPer100m * Math.floor(game.distanceM / 100),
      ) * (t.dashTime > 0 ? PHYSICS.dashSpeedMult : 1);
    w.speed = speed;

    // Vertical physics.
    t.vy = Math.min(PHYSICS.maxFall, t.vy + PHYSICS.gravity * dt);
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.jumps = 0;
    }
    t.runPhase += dt * (speed / 60);
    t.sliding = Math.max(0, t.sliding - dt);
    t.dashTime = Math.max(0, t.dashTime - dt);
    t.dashCooldown = Math.max(0, t.dashCooldown - dt);
    t.invulnerable = Math.max(0, t.invulnerable - dt);
    game.flash = Math.max(0, game.flash - dt);

    // The world scrolls; events come back here.
    const events = {};
    game.distanceM = updateWorld(w, dt, t, game.stage, events);
    game.stage = stageFor(game.distanceM);
    game.score = Math.floor(game.distanceM * SCORE.perMeter) + (game.cornScore || 0);

    if (events.pickup === 'corn') {
      game.cornScore = (game.cornScore || 0) + SCORE.corn;
      sfx.corn();
    } else if (events.pickup === 'feather') {
      game.cornScore = (game.cornScore || 0) + SCORE.feather;
      sfx.feather();
    } else if (events.pickup === 'pie') {
      game.cornScore = (game.cornScore || 0) + SCORE.pie;
      if (game.lives < RUN.startLives) game.lives += 1;
      sfx.pie();
    }
    if (events.hit) applyHit(events.hit);
    if (game.state !== 'play') return;

    // The farmer's alarm when he is close enough to smell the stuffing.
    if (w.farmerGap < RUN.farmerAlarmGap) sfx.startAlarm();
    else sfx.stopAlarm();

    // The forest gate: run the whole 1,500 m and Thanksgiving is cancelled.
    if (game.distanceM >= ESCAPE_DISTANCE_M) {
      endRun(true, 'You reached the forest gate — Thanksgiving is cancelled!');
    }
  }

  // --- The autopilot: plays the game for the screenshot modes. It times
  // each jump so the top of the jump sits over the hazard's middle — high
  // enough to clear even the oven and the low branch — and fires a second
  // jump when it is falling onto a hazard; a dash carries it through an
  // oven that is too close to jump. Sliding under a branch is the human's
  // alternative; the autopilot jumps it like a tall fence.
  function autopilot() {
    const t = game.turkey;
    const w = game.world;
    let nearest = null;
    for (const hz of w.hazards) {
      if (hz.x + hz.w < t.x - 30) continue;
      if (!nearest || hz.x < nearest.x) nearest = hz;
    }
    if (!nearest) return;
    const gap = nearest.x - (t.x + 24);
    const onGround = t.y >= GROUND_Y - 1;
    // Pumpkins roll toward the turkey, so they close the gap faster.
    const approach = w.speed * (nearest.roll ? 1.35 : 1);
    // Jump so the top of the jump sits over the hazard's middle.
    const jumpAt = Math.max(80, approach * 0.4 - nearest.w / 2);
    if (onGround && gap > 0 && gap < jumpAt) doJump();
    else if (!onGround && t.vy > 40 && t.jumps < 2 && gap < 100 && gap > -20) doJump();
    if (onGround && gap < 110 && gap > 0 && nearest.kind === 'oven' && t.dashCooldown <= 0) doDash();
  }

  // --- Screens ------------------------------------------------------------
  function drawTitle() {
    const w = game.world;
    drawSky(c, game.stage, VIEW.w, VIEW.h, game.time);
    drawClouds(c, VIEW.w, VIEW.h, game.time, 0);
    drawHills(c, game.stage, VIEW.w, GROUND_Y, 0);
    drawGround(c, game.stage, VIEW.w, GROUND_Y, VIEW.h, 0);
    // The turkey poses on the left, the farmer lurks on the right.
    drawTurkey(c, 240, GROUND_Y, game.time, { runPhase: 0 });
    drawFarmer(c, 830, GROUND_Y, game.time);

    c.textAlign = 'center';
    c.fillStyle = 'rgba(60, 20, 0, 0.55)';
    roundRect(c, 130, 66, 700, 150, 18);
    c.fill();
    c.fillStyle = '#fff3c4';
    c.font = 'bold 64px sans-serif';
    c.fillText('TURKEY RUN', 480, 128);
    c.fillStyle = '#ffd76a';
    c.font = 'bold 26px sans-serif';
    c.fillText('A Thanksgiving Escape', 480, 168);
    c.fillStyle = '#fff';
    c.font = '18px sans-serif';
    c.fillText('The farmer is coming. The oven is hot. Run 1,500 m to the forest gate.', 480, 200);

    c.font = '17px sans-serif';
    c.fillStyle = '#fff3c4';
    c.fillText('SPACE / ↑  jump (twice)      ↓  slide      SHIFT  dash', 480, 258);
    c.fillText('Dodge the carving knives, fences and ovens — slide under the branches, grab the corn.', 480, 284);
    c.fillText('Three stumbles and the farmer catches you. P pause · M sound', 480, 310);

    game.buttons = [button(380, 340, 200, 56, '▶  START RUN', 'start')];
    drawButtons();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.font = '14px sans-serif';
    c.fillText('An original game — drawn, coded and scored for make.fun', 480, 440);
  }

  function drawHud() {
    c.textAlign = 'left';
    // Top bar.
    c.fillStyle = 'rgba(40, 16, 0, 0.55)';
    roundRect(c, 14, 12, 932, 52, 12);
    c.fill();
    c.fillStyle = '#fff3c4';
    c.font = 'bold 20px sans-serif';
    c.fillText(`SCORE ${game.score}`, 30, 34);
    c.font = 'bold 20px sans-serif';
    c.fillText(`${Math.floor(game.distanceM)} m / ${ESCAPE_DISTANCE_M} m`, 250, 34);
    // Distance progress: a little forest gate at the end.
    const px = 480;
    const pw = 280;
    c.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(c, px, 22, pw, 12, 6);
    c.fill();
    c.fillStyle = '#7ed957';
    roundRect(c, px, 22, pw * Math.min(1, game.distanceM / ESCAPE_DISTANCE_M), 12, 6);
    c.fill();
    c.fillStyle = '#fff';
    drawMiniTree(c, px + pw + 6, 34);
    // Lives as drawn hearts.
    for (let i = 0; i < RUN.startLives; i++) {
      drawHeart(c, 832 + i * 34, 28, i < game.lives);
    }
    // Stage label.
    c.textAlign = 'right';
    c.fillStyle = '#ffd76a';
    c.font = 'bold 17px sans-serif';
    c.fillText(game.stage.name, 930, 56 + 18);
    c.textAlign = 'left';
    // Farmer proximity warning.
    if (game.world.farmerGap < RUN.farmerAlarmGap && game.state === 'play') {
      c.fillStyle = '#ff5a3c';
      c.font = 'bold 22px sans-serif';
      c.textAlign = 'center';
      c.fillText('! HE IS RIGHT BEHIND YOU !', 480, 104);
      c.textAlign = 'left';
    }
    // Dash cooldown pip.
    const t = game.turkey;
    c.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(c, 30, 76, 90, 8, 4);
    c.fill();
    c.fillStyle = t.dashCooldown <= 0 ? '#7ed957' : '#ffd76a';
    roundRect(c, 30, 76, 90 * (1 - t.dashCooldown / PHYSICS.dashCooldown), 8, 4);
    c.fill();
    c.fillStyle = '#fff';
    c.font = '13px sans-serif';
    c.fillText('DASH', 126, 84);
  }

  function drawEnd(escaped) {
    // Dim the field behind the panel.
    c.fillStyle = 'rgba(20, 8, 0, 0.62)';
    c.fillRect(0, 0, VIEW.w, VIEW.h);
    c.fillStyle = escaped ? '#2e7a2e' : '#8a2e1d';
    roundRect(c, 210, 110, 540, 330, 20);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.6)';
    c.lineWidth = 3;
    roundRect(c, 210, 110, 540, 330, 20);
    c.stroke();
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.font = 'bold 52px sans-serif';
    c.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 480, 180);
    c.font = '20px sans-serif';
    c.fillStyle = '#ffe9a8';
    wrapText(c, game.endReason, 480, 218, 480, 26);
    c.fillStyle = '#fff';
    c.font = 'bold 24px sans-serif';
    c.fillText(`SCORE  ${game.score}`, 480, 300);
    c.font = '20px sans-serif';
    c.fillText(`Distance  ${Math.floor(game.distanceM)} m   ·   ${game.stage.name}`, 480, 334);
    game.buttons = [
      button(330, 360, 300, 52, '↻  RUN AGAIN  (R)', 'start'),
    ];
    drawButtons();
  }

  function button(x, y, w, h, label, action) {
    return { x, y, w, h, label, action };
  }

  function drawButtons() {
    const m = input.mouse();
    for (const b of game.buttons) {
      const hover = m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;
      c.fillStyle = hover ? '#ffb43c' : '#e8721c';
      roundRect(c, b.x, b.y, b.w, b.h, 12);
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      roundRect(c, b.x, b.y, b.w, b.h, 12);
      c.stroke();
      c.fillStyle = '#fff';
      c.font = 'bold 22px sans-serif';
      c.textAlign = 'center';
      c.fillText(b.label, b.x + b.w / 2, b.y + 35);
      c.textAlign = 'left';
    }
  }

  function drawHeart(c, x, y, full) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(0, 8);
    c.bezierCurveTo(-12, -4, -7, -12, 0, -5);
    c.bezierCurveTo(7, -12, 12, -4, 0, 8);
    c.closePath();
    c.fillStyle = full ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
  }

  function drawMiniTree(c, x, y) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#2e7a2e';
    c.beginPath();
    c.moveTo(0, -14);
    c.lineTo(-9, 2);
    c.lineTo(9, 2);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(-7, 7);
    c.lineTo(7, 7);
    c.closePath();
    c.fill();
    c.fillStyle = '#6b4423';
    c.fillRect(-2, 7, 4, 5);
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrapText(c, text, x, y, maxW, lineH) {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (c.measureText(test).width > maxW && line) {
        c.fillText(line, x, yy);
        line = word;
        yy += lineH;
      } else {
        line = test;
      }
    }
    c.fillText(line, x, yy);
  }

  // --- Render ---------------------------------------------------------------
  function render() {
    const w = game.world;
    const t = game.turkey;
    c.save();
    if (w.shake > 0) {
      c.translate((Math.random() - 0.5) * w.shake * 10, (Math.random() - 0.5) * w.shake * 8);
    }
    if (game.state === 'title') {
      drawTitle();
      c.restore();
      return;
    }
    drawSky(c, game.stage, VIEW.w, VIEW.h, game.time);
    drawClouds(c, VIEW.w, VIEW.h, game.time, w.distancePx);
    drawHills(c, game.stage, VIEW.w, GROUND_Y, w.distancePx);
    if (game.stage.id === 'kitchen') drawKitchenBackdrop();
    if (game.stage.id === 'barn') drawBarnBackdrop();
    drawGround(c, game.stage, VIEW.w, GROUND_Y, VIEW.h, w.distancePx);

    // Pickups, then hazards, then the farmer, then the turkey.
    for (const pk of w.pickups) {
      if (pk.kind === 'corn') drawCorn(c, pk.x, pk.y, pk.r, game.time);
      else if (pk.kind === 'feather') drawFeather(c, pk.x, pk.y, pk.r, game.time);
      else drawPie(c, pk.x, pk.y, pk.r, game.time);
    }
    for (const hz of w.hazards) {
      if (hz.kind === 'knife') drawKnife(c, hz.x, hz.y, hz.w, hz.h, game.time);
      else if (hz.kind === 'fence') drawFence(c, hz.x, hz.y, hz.w, hz.h);
      else if (hz.kind === 'oven') drawOven(c, hz.x, hz.y, hz.w, hz.h, game.time);
      else if (hz.kind === 'branch') drawBranch(c, hz.x, hz.y, hz.w, hz.h, game.time);
      else drawPumpkin(c, hz.x, hz.y, hz.w, hz.h, game.time, hz.roll);
    }
    // The farmer runs behind the turkey, at his gap — clamped so he is
    // always at least partly on screen, pitchfork and all.
    const farmerX = Math.max(26, t.x - 52 - w.farmerGap);
    drawFarmer(c, farmerX, GROUND_Y, game.time);
    drawTurkey(c, t.x, t.y, game.time, {
      slide: t.sliding > 0,
      dash: t.dashTime > 0,
      invulnerable: t.invulnerable > 0,
      runPhase: t.runPhase,
    });

    if (game.flash > 0) {
      c.fillStyle = `rgba(217, 48, 24, ${game.flash * 0.4})`;
      c.fillRect(0, 0, VIEW.w, VIEW.h);
    }
    drawHud();
    if (game.state === 'caught') drawEnd(false);
    if (game.state === 'escaped') drawEnd(true);
    if (game.state === 'paused') {
      c.fillStyle = 'rgba(20, 8, 0, 0.55)';
      c.fillRect(0, 0, VIEW.w, VIEW.h);
      c.fillStyle = '#fff';
      c.font = 'bold 44px sans-serif';
      c.textAlign = 'center';
      c.fillText('PAUSED', 480, 280);
      c.font = '20px sans-serif';
      c.fillText('Press P to keep running', 480, 320);
      c.textAlign = 'left';
    }
    c.restore();
  }

  function drawBarnBackdrop() {
    // Timber beams across the top of a barn interior.
    c.fillStyle = 'rgba(46, 26, 8, 0.5)';
    c.fillRect(0, 0, VIEW.w, 46);
    c.fillStyle = '#2e1a08';
    for (let x = -20; x < VIEW.w; x += 160) {
      c.fillRect(x, 0, 18, 46);
    }
    c.fillStyle = 'rgba(255, 220, 150, 0.16)';
    c.beginPath();
    c.moveTo(120, 46);
    c.lineTo(260, 46);
    c.lineTo(420, GROUND_Y);
    c.lineTo(180, GROUND_Y);
    c.closePath();
    c.fill();
  }

  function drawKitchenBackdrop() {
    // A kitchen: tiled wall band, a hanging pot or two, a window with pie.
    c.fillStyle = 'rgba(42, 18, 8, 0.45)';
    c.fillRect(0, 0, VIEW.w, 120);
    c.strokeStyle = 'rgba(255, 220, 180, 0.18)';
    c.lineWidth = 2;
    for (let x = 0; x < VIEW.w; x += 48) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 120);
      c.stroke();
    }
    for (let y = 0; y <= 120; y += 40) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(VIEW.w, y);
      c.stroke();
    }
    // Hanging copper pots.
    for (const px of [180, 760]) {
      c.strokeStyle = '#8a5a2b';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(px, 0);
      c.lineTo(px, 34);
      c.stroke();
      c.fillStyle = '#b87333';
      c.beginPath();
      c.arc(px, 52, 20, 0, Math.PI);
      c.fill();
      c.fillRect(px - 20, 52, 40, 6);
    }
  }

  // --- Input handling ---------------------------------------------------------
  function handleInput() {
    const click = input.takeClick();
    if (click) {
      for (const b of game.buttons) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          if (b.action === 'start') startRun();
          return;
        }
      }
      // A click anywhere on the title starts too; in play it jumps.
      if (game.state === 'title') startRun();
      else if (game.state === 'play') doJump();
    }
    if (input.wasPressed('confirm')) {
      if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') startRun();
    }
    if (input.wasPressed('restart')) {
      if (game.state !== 'title') startRun();
    }
    if (input.wasPressed('pause')) {
      if (game.state === 'play') {
        game.state = 'paused';
        sfx.stopAlarm();
      } else if (game.state === 'paused') game.state = 'play';
    }
    if (input.wasPressed('mute')) toggleMute();
    if (game.state === 'play') {
      if (input.wasPressed('jump')) doJump();
      if (input.held('slide') && game.turkey.y >= GROUND_Y - 1) game.turkey.sliding = PHYSICS.slideTime;
      if (input.wasPressed('dash')) doDash();
    }
  }

  // --- Screenshot modes -------------------------------------------------------
  // ?shot=start   title screen
  // ?shot=play    mid-run in the farmyard (7 s simulated, fixed seed)
  // ?shot=kitchen mid-run in the kitchen (simulated to 950 m, fixed seed)
  // ?shot=end     the escaped end screen (simulated to the forest gate)
  // The simulation steps the real update loop with a fixed timestep and the
  // autopilot playing, so every screenshot is a genuine render of the game.
  function runShotMode() {
    if (!shot) return;
    if (shot === 'start') {
      game.state = 'title';
      game.time = 1.2;
      return;
    }
    startRun();
    const dt = 1 / 60;
    let steps = 0;
    const maxSteps = 60 * 330; // 5.5 minutes of game time, at most
    if (shot === 'play') {
      while (steps < 60 * 7 && game.state === 'play') {
        autopilot();
        update(dt);
        steps++;
      }
    } else if (shot === 'kitchen') {
      while (game.distanceM < 950 && game.state === 'play' && steps < maxSteps) {
        autopilot();
        update(dt);
        steps++;
      }
    } else if (shot === 'end') {
      while (game.state === 'play' && steps < maxSteps) {
        autopilot();
        update(dt);
        steps++;
      }
      // If the autopilot got caught on this seed, show the caught screen
      // instead — it is still a real end screen of the game.
    }
    // The picture is taken from whatever state the simulation reached:
    // a mid-run frame, or an end screen when the run finished.
  }

  // --- Main loop --------------------------------------------------------------
  let last = performance.now();
  let raf = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleInput();
    if (!shot) update(dt);
    render();
    input.endFrame();
    raf = requestAnimationFrame(frame);
  }

  runShotMode();
  if (!shot) {
    raf = requestAnimationFrame(frame);
  } else {
    // Screenshot mode: one still frame, no loop (the page is done).
    render();
    document.title = `shot:${shot}`;
  }

  return { game, startRun };
}
