// Headless autopilot simulation of the real world rules (Node only, no browser):
// how far does the autopilot get, how many lives does it lose, can it escape?
import { createRandom } from './game/src/random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_ESCAPED, EVENT_STAGE } from './game/src/world.js';
import { autopilot } from './game/src/shots.js';
import { STEP } from './game/src/config.js';

const seed = Number(process.argv[2] ?? 1);
const maxSeconds = Number(process.argv[3] ?? 200);

const world = createWorld(createRandom(seed));
world.reset();
let hits = 0;
let stages = 0;
let knives = 0;
let t = 0;
let lastLog = -10;
for (; t < maxSeconds; t += STEP) {
  const events = world.step(STEP, autopilot(world));
  if (events & EVENT_HIT) {
    hits += 1;
    const s2 = world.state;
    const near = s2.obstacles
      .filter((o) => o.x > 100 && o.x < 700)
      .map((o) => `${o.type}@${Math.round(o.x)}${o.touched ? '*' : ''}`)
      .join(' ');
    console.log(
      `HIT t=${t.toFixed(1)}s dist=${Math.floor(s2.distance)}m lives=${s2.lives} y=${Math.round(s2.player.y)} ground=${s2.player.onGround} sliding=${s2.player.sliding} invuln=${s2.player.invulnerable.toFixed(2)} near:[${near}]`,
    );
  }
  if (events & EVENT_STAGE) stages += 1;
  if (events & EVENT_OVER) break;
  if (t - lastLog >= 10) {
    lastLog = t;
    const s = world.state;
    console.log(
      `t=${t.toFixed(0)}s dist=${Math.floor(s.distance)}m score=${s.score} lives=${s.lives} gap=${s.gap.toFixed(1)} stage=${s.stage} corn=${s.corn} obs=${s.obstacles.length} knives=${s.knives.length}`,
    );
  }
}
const s = world.state;
console.log(`FINAL t=${t.toFixed(1)}s dist=${Math.floor(s.distance)}m score=${s.score} lives=${s.lives} gap=${s.gap.toFixed(1)} corn=${s.corn} feathers=${s.feathers} hits=${hits} stages=${stages} over=${s.over}`);
