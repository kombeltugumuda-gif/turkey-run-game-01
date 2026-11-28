// The game world: the turkey, the chasing farmer, obstacles, knives, pickups and the
// three stages of the escape. Pure simulation — no drawing, no sound — stepped at a
// fixed 1/60 s so a replayed seed always gives the same run.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  KNIFE_THROW,
  LIVES,
  PICKUP,
  PLAYER,
  POOL_SIZE,
  SPAWN,
  SPEED,
  STAGES,
  STEP,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_CORN = 16;
export const EVENT_FEATHER = 32;
export const EVENT_PIE = 64;
export const EVENT_KNIFE = 128;

const OBSTACLES = {
  hay: { w: 70, h: 56, kind: 'jump' },
  fence: { w: 44, h: 60, kind: 'jump' },
  mud: { w: 120, h: 14, kind: 'mud' },
  crate: { w: 64, h: 60, kind: 'jump' },
  crateStack: { w: 56, h: 112, kind: 'tall' },
  pitchfork: { w: 40, h: 64, kind: 'jump' },
  oven: { w: 80, h: 112, kind: 'tall' },
  pot: { w: 70, h: 58, kind: 'jump' },
  knifeRack: { w: 52, h: 112, kind: 'tall' },
  rollingPin: { w: 90, h: 40, kind: 'jump' },
};

const STAGE_OBSTACLES = [
  ['hay', 'fence', 'mud'],
  ['crate', 'crateStack', 'pitchfork', 'mud'],
  ['oven', 'pot', 'knifeRack', 'rollingPin'],
];

function stageIndexFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    travelledPx: 0,
    speed: SPEED.base,
    score: 0,
    corn: 0,
    feathers: 0,
    lives: LIVES,
    gap: FARMER.startGap,
    stage: 0,
    stageFlash: 0,
    over: null,
    demo: false,
    player: {
      y: FIELD.groundY,
      vy: 0,
      onGround: true,
      sliding: false,
      slideTimer: 0,
      invulnerable: 0,
      coyote: 0,
      jumpBuffer: 0,
      runPhase: 0,
      wasAirborne: false,
    },
    dash: { active: 0, cooldown: 0 },
    stumble: 0,
    mud: 0,
    farmer: { throwTimer: 4, telegraph: 0, throwingHigh: false, armUp: 0 },
    spawnIn: 420,
    obstacles: [],
    pickups: [],
    knives: [],
    particles: [],
    leaves: [],
    leafTimer: 0,
    shake: 0,
  };

  function speedNow() {
    let speed = Math.min(SPEED.max, SPEED.base + state.distance * SPEED.perMetre);
    if (state.dash.active > 0) speed *= SPEED.dashMultiplier;
    if (state.stumble > 0) speed *= SPEED.stumbleMultiplier;
    if (state.mud > 0) speed *= SPEED.mudMultiplier;
    return speed;
  }

  function spawnParticles(x, y, count, color, spread, up) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL_SIZE) return;
      state.particles.push({
        x,
        y,
        vx: random.range(-spread, spread),
        vy: random.range(-up, up * 0.4),
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        size: random.range(3, 7),
        color,
        kind: 'dot',
      });
    }
  }

  function spawnFeathers(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL_SIZE) return;
      state.particles.push({
        x,
        y,
        vx: random.range(-120, 40),
        vy: random.range(-160, -40),
        life: random.range(0.7, 1.3),
        maxLife: 1.3,
        size: random.range(6, 11),
        color: random.pick(['#b5541e', '#d2691e', '#e8a33c', '#fff3e0']),
        kind: 'feather',
      });
    }
  }

  function pickObstacleType() {
    const table = STAGE_OBSTACLES[state.stage];
    return random.pick(table);
  }

  function spawnPattern() {
    const x = FIELD.width + 80;
    const roll = random.next();
    const type = pickObstacleType();
    const def = OBSTACLES[type];
    state.obstacles.push({
      type,
      kind: def.kind,
      x,
      y: FIELD.groundY - def.h,
      w: def.w,
      h: def.h,
      passed: false,
      touched: false,
    });
    // How far right of the spawn point this pattern reaches; the next pattern waits
    // until the whole of this one has had room, so patterns never overlap.
    let extent = def.w;
    // A second obstacle close behind, sometimes, so the player must keep moving.
    // It stays at least one jump's travel behind the first, so both can be cleared.
    if (roll < 0.3) {
      const type2 = pickObstacleType();
      const def2 = OBSTACLES[type2];
      if (def2.kind !== 'mud') {
        const gap2 = Math.max(300, state.speed * 0.85);
        state.obstacles.push({
          type: type2,
          kind: def2.kind,
          x: x + def.w + gap2,
          y: FIELD.groundY - def2.h,
          w: def2.w,
          h: def2.h,
          passed: false,
          touched: false,
        });
        extent = def.w + gap2 + def2.w;
      }
    }
    // Corn over a jumpable obstacle rewards the jump; corn lines reward the run.
    if (def.kind !== 'mud' && random.next() < PICKUP.cornChance) {
      const arc = def.kind === 'tall' ? 150 : 110;
      for (let i = -1; i <= 1; i += 1) {
        state.pickups.push({
          kind: 'corn',
          x: x + def.w / 2 + i * 34,
          y: FIELD.groundY - arc + Math.abs(i) * 18 - (i === 0 ? 26 : 0),
          taken: false,
        });
      }
    } else if (random.next() < 0.5) {
      const n = random.int(3, 5);
      const y = FIELD.groundY - random.pick([50, 90, 130]);
      for (let i = 0; i < n; i += 1) {
        state.pickups.push({ kind: 'corn', x: x + 40 + i * 36, y, taken: false });
      }
    }
    if (random.next() < PICKUP.featherChance) {
      state.pickups.push({ kind: 'feather', x: x + random.range(120, 260), y: FIELD.groundY - random.range(140, 220), taken: false });
    }
    if (random.next() < PICKUP.pieChance) {
      state.pickups.push({ kind: 'pie', x: x + random.range(80, 200), y: FIELD.groundY - 70, taken: false });
    }
    return extent;
  }

  function farmerX() {
    return PLAYER.x - state.gap * FARMER.pxPerMetre;
  }

  function throwKnife() {
    const high = state.farmer.throwingHigh;
    const y = FIELD.groundY - (high ? KNIFE_THROW.highY : KNIFE_THROW.lowY);
    // Always give the turkey at least ~0.9 s of knife travel to react to.
    const x = Math.min(Math.max(30, farmerX() + 40), PLAYER.x - 260);
    state.knives.push({
      x,
      y,
      high,
      angle: 0,
      // Screen speed, constant: the knife crosses the screen at extraSpeed whatever
      // the turkey's speed does (mud, stumble, dash), so its arrival time — and
      // every timing the player and the autopilot rely on — never drifts.
      speed: KNIFE_THROW.extraSpeed,
    });
    state.farmer.telegraph = 0;
    return EVENT_KNIFE;
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function playerRect() {
    const p = state.player;
    const h = p.sliding ? PLAYER.slideHeight : PLAYER.height;
    return { x: PLAYER.x, y: p.y - h, w: PLAYER.width, h };
  }

  function step(dt, input) {
    let events = 0;
    const p = state.player;
    state.time += dt;

    // --- Timers ---
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.coyote > 0) p.coyote -= dt;
    if (p.jumpBuffer > 0) p.jumpBuffer -= dt;
    if (p.slideTimer > 0) p.slideTimer -= dt;
    if (state.dash.cooldown > 0) state.dash.cooldown -= dt;
    if (state.dash.active > 0) state.dash.active -= dt;
    if (state.stumble > 0) state.stumble -= dt;
    if (state.mud > 0) state.mud -= dt;
    if (state.stageFlash > 0) state.stageFlash -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.farmer.armUp > 0) state.farmer.armUp -= dt;

    // --- Input: jump with buffer + coyote time, slide, dash ---
    if (input.jumpPressed) p.jumpBuffer = PLAYER.jumpBuffer;
    if (p.jumpBuffer > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = PLAYER.jumpVelocity;
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.sliding = false;
      spawnParticles(PLAYER.x + 28, FIELD.groundY, 5, '#c9a06a', 60, 60);
    }
    if (input.slidePressed) {
      if (p.onGround) {
        p.sliding = true;
        p.slideTimer = PLAYER.slideTime;
      } else {
        p.vy += 1500 * dt * 10; // slam down out of the air
      }
    }
    if (p.slideTimer <= 0) p.sliding = false;
    if (input.dashPressed && state.dash.cooldown <= 0 && state.dash.active <= 0) {
      state.dash.active = SPEED.dashTime;
      state.dash.cooldown = SPEED.dashCooldown;
      state.gap = Math.min(24, state.gap + FARMER.dashGain);
      spawnParticles(PLAYER.x, FIELD.groundY - 20, 8, '#ffd97a', 120, 40);
    }

    // --- Vertical physics ---
    const wasAirborne = !p.onGround;
    p.vy += PLAYER.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= FIELD.groundY) {
      p.y = FIELD.groundY;
      if (wasAirborne && p.vy > 500) spawnParticles(PLAYER.x + 28, FIELD.groundY, 6, '#c9a06a', 70, 50);
      p.vy = 0;
      if (!p.onGround) p.coyote = PLAYER.coyote;
      p.onGround = true;
    } else {
      p.onGround = false;
    }
    p.wasAirborne = wasAirborne;

    // --- Forward motion ---
    const speed = speedNow();
    state.speed = speed;
    const dx = speed * dt;
    state.travelledPx += dx;
    state.distance += dx / 30;
    p.runPhase += dt * (speed / 28);

    // The farmer never stops gaining while the turkey runs.
    if (!state.demo) state.gap = Math.max(0, state.gap - FARMER.creep * dt);

    // --- Stage ---
    const stage = stageIndexFor(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      state.stageFlash = 2.2;
      events |= EVENT_STAGE;
    }

    // --- Spawning ---
    state.spawnIn -= dx;
    if (state.spawnIn <= 0) {
      const extent = spawnPattern();
      const early = state.distance < 120 ? SPAWN.earlyBonus : 0;
      // Never spawn the next pattern closer than one jump's travel plus room to land,
      // measured from the far edge of the pattern just placed.
      const minGap = Math.max(SPAWN.minGap, state.speed * 0.85 + 100);
      state.spawnIn = extent + random.range(minGap, Math.max(SPAWN.maxGap, minGap + 120)) + early;
    }

    // --- Farmer throws knives ---
    if (!state.demo) {
      if (state.farmer.telegraph > 0) {
        state.farmer.telegraph -= dt;
        if (state.farmer.telegraph <= 0) events |= throwKnife();
      } else {
        state.farmer.throwTimer -= dt;
        if (state.farmer.throwTimer <= 0) {
          // The knife needs telegraph + travel (~1.6 s) to reach the turkey. Only
          // block the throw when an obstacle would arrive in the same window as
          // the knife — then the turkey could not answer both. Arrival times use
          // the base speed, not the current one: a stumble right now must not make
          // the gate think an obstacle arrives later than it will. The window runs
          // to 2.4 s: the turkey jumps the knife at ~1.2 s, lands at ~2.0 s, and
          // needs a beat after landing before the next obstacle reaches it.
          const baseSpeed = Math.min(SPEED.max, SPEED.base + state.distance * SPEED.perMetre);
          const blocked = state.obstacles.some((o) => {
            const tArrive = (o.x - PLAYER.x) / baseSpeed;
            return tArrive > 1.0 && tArrive < 2.4;
          });
          if (state.gap < 8 || blocked) {
            // Too close to throw, or the turkey is busy with an obstacle: the farmer
            // waits — a knife during a jump would be a cheap hit, not a fair one.
            state.farmer.throwTimer = 0.8;
          } else {
            state.farmer.telegraph = KNIFE_THROW.telegraph;
            state.farmer.throwingHigh = random.next() < 0.5;
            state.farmer.armUp = KNIFE_THROW.telegraph + 0.3;
            const scale = [1, 0.9, 0.8][state.stage];
            state.farmer.throwTimer = random.range(KNIFE_THROW.minInterval, KNIFE_THROW.maxInterval) * scale;
          }
        }
      }
    }

    // --- Move obstacles, pickups, knives ---
    for (const o of state.obstacles) o.x -= dx;
    for (const pk of state.pickups) pk.x -= dx;
    for (const k of state.knives) {
      k.x += k.speed * dt;
      k.angle += dt * 14;
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80);
    state.pickups = state.pickups.filter((pk) => !pk.taken && pk.x > -60);
    state.knives = state.knives.filter((k) => k.x < FIELD.width + 120);

    // --- Collisions ---
    const rect = playerRect();
    if (!state.demo) {
      for (const o of state.obstacles) {
        if (o.kind === 'mud') {
          if (!o.touched && rectsOverlap(rect.x, FIELD.groundY - 10, rect.w, 10, o.x, o.y, o.w, o.h)) {
            o.touched = true;
            state.mud = SPEED.mudTime;
            state.gap = Math.max(0, state.gap - FARMER.mudLoss);
            spawnParticles(PLAYER.x + 28, FIELD.groundY, 8, '#5d4126', 90, 60);
          }
          continue;
        }
        if (p.invulnerable <= 0 && rectsOverlap(rect.x, rect.y, rect.w, rect.h, o.x, o.y, o.w, o.h)) {
          o.touched = true;
          state.lives -= 1;
          state.gap = Math.max(0, state.gap - FARMER.stumbleLoss);
          p.invulnerable = PLAYER.invulnerable;
          state.stumble = SPEED.stumbleTime;
          state.shake = 0.35;
          spawnFeathers(PLAYER.x + 28, FIELD.groundY - 40, 10);
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.over = 'caught';
            events |= EVENT_OVER;
          }
          break;
        }
      }
      for (const k of state.knives) {
        if (p.invulnerable <= 0 && rectsOverlap(rect.x, rect.y, rect.w, rect.h, k.x - 22, k.y - 6, 44, 12)) {
          state.lives -= 1;
          state.gap = Math.max(0, state.gap - FARMER.knifeHitLoss);
          p.invulnerable = PLAYER.invulnerable;
          state.stumble = SPEED.stumbleTime;
          state.shake = 0.35;
          spawnFeathers(PLAYER.x + 28, FIELD.groundY - 40, 10);
          events |= EVENT_HIT;
          k.x = FIELD.width + 200; // spent
          if (state.lives <= 0) {
            state.over = 'caught';
            events |= EVENT_OVER;
          }
          break;
        }
      }
    }
    for (const pk of state.pickups) {
      if (pk.taken) continue;
      const size = pk.kind === 'corn' ? 26 : 34;
      if (rectsOverlap(rect.x, rect.y, rect.w, rect.h, pk.x - size / 2, pk.y - size / 2, size, size)) {
        pk.taken = true;
        if (pk.kind === 'corn') {
          state.corn += 1;
          state.gap = Math.min(24, state.gap + FARMER.cornGain);
          spawnParticles(pk.x, pk.y, 6, '#f2c94c', 60, 80);
          events |= EVENT_CORN;
        } else if (pk.kind === 'feather') {
          state.feathers += 1;
          state.gap = Math.min(24, state.gap + FARMER.featherGain);
          spawnParticles(pk.x, pk.y, 10, '#ffd97a', 80, 120);
          events |= EVENT_FEATHER;
        } else if (pk.kind === 'pie') {
          state.lives = Math.min(LIVES, state.lives + 1);
          spawnParticles(pk.x, pk.y, 10, '#ff9a3c', 80, 120);
          events |= EVENT_PIE;
        }
      }
    }

    // --- Caught by the farmer, or escaped to the woods ---
    if (!state.demo && !state.over && state.gap <= 0) {
      state.over = 'caught';
      events |= EVENT_OVER;
    }
    if (!state.over && state.distance >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      events |= EVENT_OVER | EVENT_ESCAPED;
    }

    // --- Score ---
    state.score = Math.floor(state.distance) + state.corn * PICKUP.cornPoints + state.feathers * PICKUP.featherPoints;

    // --- Particles and drifting leaves ---
    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt - dx * 0.4;
      pt.y += pt.vy * dt;
      if (pt.kind === 'feather') pt.vy += 220 * dt;
      else pt.vy += 500 * dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      state.leafTimer = random.range(0.25, 0.6);
      state.leaves.push({
        x: random.range(0, FIELD.width),
        y: -12,
        vx: random.range(-30, -10),
        vy: random.range(40, 90),
        size: random.range(6, 12),
        color: random.pick(['#d2691e', '#e8a33c', '#a03d2d', '#c97b2d']),
        spin: random.range(-2, 2),
        angle: 0,
      });
    }
    for (const leaf of state.leaves) {
      leaf.x += (leaf.vx - dx * 0.15) * dt;
      leaf.y += leaf.vy * dt;
      leaf.angle += leaf.spin * dt;
    }
    state.leaves = state.leaves.filter((leaf) => leaf.y < FIELD.height + 20);

    // Running dust.
    if (p.onGround && Math.floor(state.time * 12) !== Math.floor((state.time - dt) * 12)) {
      state.particles.push({
        x: PLAYER.x + 6,
        y: FIELD.groundY - 2,
        vx: random.range(-40, -10),
        vy: random.range(-30, -5),
        life: 0.4,
        maxLife: 0.4,
        size: random.range(3, 5),
        color: '#c9a06a',
        kind: 'dot',
      });
    }

    return events;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.travelledPx = 0;
    state.speed = SPEED.base;
    state.score = 0;
    state.corn = 0;
    state.feathers = 0;
    state.lives = LIVES;
    state.gap = FARMER.startGap;
    state.stage = 0;
    state.stageFlash = 0;
    state.over = null;
    state.demo = false;
    const p = state.player;
    p.y = FIELD.groundY;
    p.vy = 0;
    p.onGround = true;
    p.sliding = false;
    p.slideTimer = 0;
    p.invulnerable = 0;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.runPhase = 0;
    p.wasAirborne = false;
    state.dash.active = 0;
    state.dash.cooldown = 0;
    state.stumble = 0;
    state.mud = 0;
    state.farmer.throwTimer = 4;
    state.farmer.telegraph = 0;
    state.farmer.armUp = 0;
    state.spawnIn = 420;
    state.obstacles = [];
    state.pickups = [];
    state.knives = [];
    state.particles = [];
    state.leaves = [];
    state.leafTimer = 0;
    state.shake = 0;
  }

  /** Jump the world to a distance so a staged scene can start mid-escape. */
  function fastForwardTo(distance, gap = 12) {
    reset();
    state.distance = distance;
    state.travelledPx = distance * 30;
    state.stage = stageIndexFor(distance);
    state.gap = gap;
    state.spawnIn = 200;
    // A few obstacles already on screen, from this stage's table.
    const table = STAGE_OBSTACLES[state.stage];
    let x = FIELD.width - 260;
    for (let i = 0; i < 3; i += 1) {
      const type = table[i % table.length];
      const def = OBSTACLES[type];
      if (def.kind === 'mud') continue;
      state.obstacles.push({ type, kind: def.kind, x, y: FIELD.groundY - def.h, w: def.w, h: def.h, passed: false, touched: false });
      x += 260;
    }
    for (let i = 0; i < 4; i += 1) {
      state.pickups.push({ kind: 'corn', x: 620 + i * 36, y: FIELD.groundY - 90, taken: false });
    }
  }

  return {
    state,
    step,
    reset,
    fastForwardTo,
    farmerX,
    stageName() {
      return STAGES[state.stage].name;
    },
  };
}

export { STEP };
