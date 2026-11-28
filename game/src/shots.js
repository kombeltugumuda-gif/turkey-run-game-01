// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the obstacle ahead, slide under a high knife, dash when the farmer
// closes in), so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 22;
const KITCHEN_SECONDS = 9;
const END_LIMIT_SECONDS = 90;

/** Look at the nearest threat and decide this step's input. */
export function autopilot(world) {
  const state = world.state;
  const p = state.player;
  const input = { jumpPressed: false, slidePressed: false, dashPressed: false };
  if (state.over) return input;

  // Nearest obstacle still ahead of the turkey.
  let obstacle = null;
  for (const o of state.obstacles) {
    if (o.x + o.w > PLAYER.x - 10 && o.x < PLAYER.x + 420) {
      if (!obstacle || o.x < obstacle.x) obstacle = o;
    }
  }
  if (obstacle && p.onGround) {
    const dist = obstacle.x - PLAYER.x;
    // Never jump for an obstacle whose left edge already passed the turkey: that
    // jump is too late for it and only throws the turkey into the next threat.
    // (The knife and dash checks below still run.)
    if (dist >= -28) {
      const lead = state.speed * (obstacle.kind === 'tall' ? 0.36 : 0.3);
      if (obstacle.kind === 'mud') {
        if (dist < 150) input.jumpPressed = true;
      } else if (dist < lead || dist < 90) {
        // Jump on the normal lead, or as an emergency when one is right on top.
        input.jumpPressed = true;
      }
    }
  }

  // Nearest thrown knife. Knives come from the farmer on the LEFT, so they approach
  // with x below the turkey's: dist is how far away the knife still is.
  let knife = null;
  for (const k of state.knives) {
    if (k.x > PLAYER.x - 340 && k.x < PLAYER.x + 40) {
      if (!knife || k.x > knife.x) knife = k;
    }
  }
  if (knife) {
    const dist = PLAYER.x - knife.x;
    // A jump and a slide in the same step fight each other (the slide slams a jump
    // down), so the knife never slides when the turkey is already jumping.
    // One jump answers a knife and a close obstacle together, so a knife is jumped
    // whenever an obstacle is near; the slide is only for a high knife on open ground.
    const blocked = obstacle && obstacle.x - PLAYER.x < 420;
    if (knife.high && !blocked) {
      // Slide under a high knife — and keep pressing while it is near, so the slide
      // lasts until the whole blade has passed, not just its tip. The blade's tail
      // still overlaps past the turkey, so sliding stays useful until dist < -78.
      if (p.onGround && dist < 200 && dist > -78 && !input.jumpPressed) input.slidePressed = true;
    } else if (p.onGround && dist > 0 && dist < 110) {
      // Jump a knife that is still approaching — timed late, so the turkey is still
      // high when the blade's tail passes, not just when its tip arrives. Never jump
      // one that already overlaps: the turkey would rise straight into its lane.
      input.jumpPressed = true;
    }
  }

  // Dash away when the farmer is about to grab the turkey.
  if (state.gap < 7 && state.dash.cooldown <= 0) input.dashPressed = true;

  return input;
}

function runFor(world, seconds, pilot) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, pilot ? autopilot(world) : { jumpPressed: false, slidePressed: false, dashPressed: false });
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen or end) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset();
    runFor(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    world.fastForwardTo(1000, 12);
    runFor(world, KITCHEN_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // First try: a near-escape run the autopilot should finish.
    for (const attempt of [
      { distance: 1420, gap: 12 },
      { distance: 1470, gap: 18 },
    ]) {
      world.fastForwardTo(attempt.distance, attempt.gap);
      runFor(world, END_LIMIT_SECONDS, true);
      if (world.state.over === 'escaped') break;
    }
    // Last resort: nudge the turkey over the line so the escaped screen still shows.
    if (world.state.over !== 'escaped') {
      world.fastForwardTo(1496, 25);
      world.state.lives = 2;
      runFor(world, 5, true);
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // start (and anything else): a lively title backdrop, turkey running on autopilot.
  world.reset();
  world.state.demo = true;
  runFor(world, START_SECONDS, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
