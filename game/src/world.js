// The scrolling world: hazards, pickups, the farmer and the stage the run
// is in. The world knows nothing about screens or menus — game.js drives it.
import { GROUND_Y, HAZARDS, PICKUPS, PX_PER_METER, RUN, STAGES, VIEW } from './config.js';
import { pick, range } from './rng.js';

export function stageFor(distanceM) {
  let stage = STAGES[0];
  for (const s of STAGES) if (distanceM >= s.fromM) stage = s;
  return stage;
}

export function createWorld(rng) {
  return {
    rng,
    distancePx: 0, // total scrolled pixels
    speed: 0,
    spawnIn: 1.2, // seconds until the next hazard group
    hazards: [], // {kind, x, y, w, h, passed}
    pickups: [], // {kind, x, y, r, taken}
    farmerGap: 0, // px between turkey and farmer; <= 0 means caught
    shake: 0, // screen shake, decays
  };
}

function spawnGroup(world, stage) {
  const rng = world.rng;
  const kind = pick(rng, stage.hazards);
  const x = VIEW.w + 60;
  if (kind === 'corn') {
    // An arc of corn to jump through, sometimes over a knife.
    const n = 3 + Math.floor(rng() * 3);
    const withKnife = rng() < 0.35;
    for (let i = 0; i < n; i++) {
      const cx = x + i * 34;
      const cy = GROUND_Y - 74 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 66;
      world.pickups.push({ kind: 'corn', x: cx, y: cy, r: PICKUPS.corn.r, taken: false });
    }
    if (withKnife) {
      const spec = HAZARDS.knife;
      world.hazards.push({ kind: 'knife', x: x + ((n - 1) * 34) / 2 - 20, y: spec.y, w: spec.w, h: spec.h, passed: false });
    }
    return;
  }
  const spec = HAZARDS[kind];
  world.hazards.push({ kind, x, y: spec.y, w: spec.w, h: spec.h, passed: false, roll: spec.roll });
  // A low branch is jumped or slid under, never doubled up with a second
  // hazard right behind it: the turkey needs room to land.
  if (kind === 'branch') return;
  // A second hazard close behind, sometimes, once the run gets going —
  // always far enough back to land and jump again.
  if (world.distancePx / PX_PER_METER > 250 && rng() < 0.3) {
    const kind2 = pick(rng, ['knife', 'fence', 'pumpkin']);
    const spec2 = HAZARDS[kind2];
    world.hazards.push({
      kind: kind2,
      x: x + 190 + rng() * 90,
      y: spec2.y,
      w: spec2.w,
      h: spec2.h,
      passed: false,
      roll: spec2.roll,
    });
  }
  // Rare treats: a golden feather, or a pie slice that heals a heart.
  const treat = rng();
  if (treat < 0.05) {
    world.pickups.push({ kind: 'feather', x: x + 90, y: GROUND_Y - 150, r: PICKUPS.feather.r, taken: false });
  } else if (treat < 0.09) {
    world.pickups.push({ kind: 'pie', x: x + 90, y: GROUND_Y - 90, r: PICKUPS.pie.r, taken: false });
  }
}

// The turkey's hitbox. Sliding halves its height; the feet stay on the
// ground (or in the air, while jumping).
export function turkeyBox(turkey) {
  const sliding = turkey.sliding > 0;
  const h = sliding ? 34 : 62;
  return { x: turkey.x - 22, y: turkey.y - h, w: 46, h };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function updateWorld(world, dt, turkey, stage, events) {
  const rng = world.rng;
  world.distancePx += world.speed * dt;
  const distanceM = world.distancePx / PX_PER_METER;

  // Spawn hazard groups on the stage's rhythm.
  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    spawnGroup(world, stage);
    const [lo, hi] = stage.spawnEvery;
    world.spawnIn = range(rng, lo, hi) * (540 / Math.max(300, world.speed));
  }

  // Move everything left at the run speed; pumpkins roll as they go.
  const dx = world.speed * dt;
  for (const hz of world.hazards) {
    hz.x -= dx;
    if (hz.roll) hz.x -= dx * 0.35;
  }
  for (const pk of world.pickups) pk.x -= dx;

  // Clean up what scrolled off the left edge.
  world.hazards = world.hazards.filter((hz) => hz.x + hz.w > -80);
  world.pickups = world.pickups.filter((pk) => pk.x + pk.r > -40);

  // Passing a hazard cleanly is worth a point of pride (and a little score).
  for (const hz of world.hazards) {
    if (!hz.passed && hz.x + hz.w < turkey.x - 22) {
      hz.passed = true;
      events.passed = (events.passed || 0) + 1;
    }
  }

  // Pickups: a generous circle test around the turkey's chest.
  const tb = turkeyBox(turkey);
  const cx = tb.x + tb.w / 2;
  const cy = tb.y + tb.h / 2;
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const ddx = pk.x - cx;
    const ddy = pk.y - cy;
    if (ddx * ddx + ddy * ddy < (pk.r + 24) * (pk.r + 24)) {
      pk.taken = true;
      events.pickup = pk.kind;
    }
  }
  world.pickups = world.pickups.filter((pk) => !pk.taken);

  // Hazards: a hit unless dashing or briefly invulnerable.
  if (turkey.invulnerable <= 0 && turkey.dashTime <= 0) {
    for (const hz of world.hazards) {
      if (boxesOverlap(tb, hz)) {
        events.hit = hz.kind;
        break;
      }
    }
  }

  // The farmer recovers ground whenever the turkey runs clean.
  if (!events.hit) world.farmerGap = Math.min(160, world.farmerGap + RUN.farmerRecover * dt);
  world.shake = Math.max(0, world.shake - dt * 3);

  return distanceM;
}
