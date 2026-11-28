// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the run's random pattern. ?shot=start|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SLIDE, createInput } from './input.js';
import { createWorld, EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIT, EVENT_KNIFE, EVENT_OVER, EVENT_PIE, EVENT_STAGE } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilot, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();
let screen = SCREEN_TITLE;
let demoPilot = true;

function announce(message) {
  status.textContent = message;
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.unlock();
  audio.startMusic();
  audio.gobble();
  announce(`Playing. ${LIVES} lives. Outrun the farmer!`);
}

function endGame() {
  screen = SCREEN_OVER;
  if (world.state.score > best) {
    best = world.state.score;
    saveBest(best);
  }
  if (world.state.over === 'escaped') {
    audio.escaped();
    announce(`Escaped! Score ${world.state.score}. Best ${best}.`);
  } else {
    audio.caught();
    announce(`Caught. Score ${world.state.score}. Best ${best}.`);
  }
}

function handleEvents(events) {
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_CORN) audio.collect();
  if (events & EVENT_FEATHER) audio.feather();
  if (events & EVENT_PIE) audio.pie();
  if (events & EVENT_KNIFE) audio.knifeThrow();
  if (events & EVENT_STAGE) audio.stageJingle();
  if (events & EVENT_OVER) endGame();
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  best = Math.max(best, scene.best);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let input = null;
  input = createInput(canvas, (x, y) => {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_PAUSED) {
      input.tapConfirm();
    } else {
      input.tapJump();
    }
    void x;
    void y;
  });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  let accumulator = 0;
  let last = performance.now();
  let titleTime = 0;

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    const actions = input.drain();
    const stepInput = { jumpPressed: false, slidePressed: false, dashPressed: false };
    for (const action of actions) {
      if (action === ACTION_MUTE) {
        const muted = audio.toggleMute();
        announce(muted ? 'Muted.' : 'Sound on.');
      } else if (action === ACTION_PAUSE) {
        if (screen === SCREEN_PLAY) {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        } else if (screen === SCREEN_PAUSED) {
          screen = SCREEN_PLAY;
          announce('Playing.');
        }
      } else if (action === ACTION_RESTART) {
        if (screen === SCREEN_OVER || screen === SCREEN_PLAY) startGame();
      } else if (action === ACTION_CONFIRM || action === ACTION_JUMP) {
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_OVER) startGame();
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
        else if (action === ACTION_JUMP) stepInput.jumpPressed = true;
      } else if (action === ACTION_SLIDE) {
        if (screen === SCREEN_PLAY) stepInput.slidePressed = true;
      } else if (action === ACTION_DASH) {
        if (screen === SCREEN_PLAY) stepInput.dashPressed = true;
      }
    }

    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      accumulator -= STEP;
      steps += 1;
      if (screen === SCREEN_TITLE) {
        // Attract mode: the turkey runs the farm on autopilot behind the title.
        titleTime += STEP;
        if (titleTime > 8 || world.state.over) {
          world.reset();
          world.state.demo = true;
          titleTime = 0;
        }
        const events = world.step(STEP, autopilot(world));
        void events;
      } else if (screen === SCREEN_PLAY) {
        const events = world.step(STEP, steps === 1 ? stepInput : { jumpPressed: false, slidePressed: false, dashPressed: false });
        handleEvents(events);
      }
    }
    if (steps === 5) accumulator = 0;

    // Debug state for automated play-testing (read by CDP, not part of the game).
    // nextObstacle/nextKnife give the bot the same information a player sees.
    let nextObstacle = null;
    let bestDist = Infinity;
    for (const o of world.state.obstacles) {
      const d = o.x - 280;
      if (o.x + o.w > 270 && d < bestDist) {
        bestDist = d;
        nextObstacle = { dist: Math.round(d), kind: o.kind, type: o.type };
      }
    }
    let nextKnife = null;
    let bestKnife = Infinity;
    for (const k of world.state.knives) {
      const d = k.x - 280;
      if (k.x > 240 && d < bestKnife) {
        bestKnife = d;
        nextKnife = { dist: Math.round(d), high: k.high };
      }
    }
    window.__turkey = {
      screen,
      score: world.state.score,
      distance: Math.floor(world.state.distance),
      lives: world.state.lives,
      gap: Number(world.state.gap.toFixed(2)),
      stage: world.state.stage,
      over: world.state.over,
      best,
      muted: audio.muted,
      dashReady: world.state.dash.cooldown <= 0,
      obstacles: world.state.obstacles.length,
      knives: world.state.knives.length,
      nextObstacle,
      nextKnife,
    };

    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }

  // The title backdrop starts as a demo run so the turkey is already moving.
  world.state.demo = true;
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
