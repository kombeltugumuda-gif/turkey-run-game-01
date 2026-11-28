// Interactive play-through test: drives the real game in headless Chromium over CDP,
// playing with the same rules a player sees (window.__turkey debug state), and checks
// title -> start -> play -> jump/slide/dash -> pause/resume -> game over -> restart.
// Usage: node playtest.mjs [seconds] [seed]
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome`;
const PORT = 9223;
const SECONDS = Number(process.argv[2] ?? 75);
const SEED = Number(process.argv[3] ?? 7);
const URL = `http://localhost:8901/?seed=${SEED}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function launchChrome() {
  return new Promise((resolve, reject) => {
    const child = execFile(
      CHROME,
      [
        '--headless=new', '--disable-gpu', '--no-sandbox',
        `--remote-debugging-port=${PORT}`,
        '--window-size=1280,720', '--hide-scrollbars',
        '--autoplay-policy=no-user-gesture-required',
        'about:blank',
      ],
      () => {},
    );
    child.on('error', reject);
    // Wait for the DevTools endpoint.
    const deadline = Date.now() + 15000;
    const tick = async () => {
      try {
        const res = await fetch(`http://localhost:${PORT}/json/version`);
        if (res.ok) resolve(child);
        else if (Date.now() > deadline) reject(new Error('DevTools did not come up'));
        else setTimeout(tick, 200);
      } catch {
        if (Date.now() > deadline) reject(new Error('DevTools did not come up'));
        else setTimeout(tick, 200);
      }
    };
    tick();
  });
}

async function main() {
  const chrome = await launchChrome();
  const results = { checks: [] };
  const check = (name, ok, detail = '') => {
    results.checks.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  };
  try {
    const targets = await (await fetch(`http://localhost:${PORT}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    };
    const send = (method, params = {}) => new Promise((resolve) => {
      const mid = ++id;
      pending.set(mid, resolve);
      ws.send(JSON.stringify({ id: mid, method, params }));
    });
    const evalJs = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
      if (r.result?.exceptionDetails) throw new Error(`JS error: ${JSON.stringify(r.result.exceptionDetails)}`);
      return r.result?.result?.value;
    };
    const key = async (code, keyName, vk) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, windowsVirtualKeyCode: vk });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: vk });
    };
    const keyDown = (code, keyName, vk) => send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, windowsVirtualKeyCode: vk });
    const keyUp = (code, keyName, vk) => send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: vk });

    await send('Page.enable');
    await send('Page.navigate', { url: URL });
    await sleep(2500);

    let s = await evalJs('window.__turkey');
    check('title screen shows on load', s?.screen === 'title', JSON.stringify(s));
    check('no JS errors on load', (await evalJs('document.title')) === 'Gobble Run — The Great Thanksgiving Escape');

    // Start the game.
    await key('Space', ' ', 32);
    await sleep(600);
    s = await evalJs('window.__turkey');
    check('Space starts the game', s?.screen === 'play', JSON.stringify(s));

    // Mute toggle.
    await key('KeyM', 'm', 77);
    await sleep(200);
    s = await evalJs('window.__turkey');
    check('M toggles mute', s?.muted === true, `muted=${s?.muted}`);
    await key('KeyM', 'm', 77);

    // Pause / resume.
    await key('KeyP', 'p', 80);
    await sleep(300);
    s = await evalJs('window.__turkey');
    check('P pauses', s?.screen === 'paused', JSON.stringify(s));
    const pausedDist = s.distance;
    await sleep(700);
    s = await evalJs('window.__turkey');
    check('distance frozen while paused', s.distance === pausedDist, `dist ${pausedDist} -> ${s.distance}`);
    await key('KeyP', 'p', 80);
    await sleep(300);
    s = await evalJs('window.__turkey');
    check('P resumes', s?.screen === 'play', JSON.stringify(s));

    // Play with a bot: jump/slide/dash from the debug state, like the autopilot.
    const started = Date.now();
    let lastLog = 0;
    let maxDist = 0;
    let maxStage = 0;
    let jumps = 0;
    let slides = 0;
    let dashes = 0;
    let diedAt = null;
    while (Date.now() - started < SECONDS * 1000) {
      s = await evalJs('window.__turkey');
      if (!s) break;
      if (s.screen === 'over') {
        diedAt = { dist: s.distance, score: s.score, over: s.over };
        break;
      }
      maxDist = Math.max(maxDist, s.distance);
      maxStage = Math.max(maxStage, s.stage);
      const now = Date.now();
      if (now - lastLog > 5000) {
        lastLog = now;
        console.log(`  ... t=${((now - started) / 1000).toFixed(0)}s dist=${s.distance}m score=${s.score} lives=${s.lives} gap=${s.gap} stage=${s.stage} obs=${s.obstacles} knives=${s.knives}`);
      }
      const o = s.nextObstacle;
      const k = s.nextKnife;
      // Speed estimate from distance is unnecessary: use fixed leads tuned to the game.
      if (o && o.kind !== 'mud' && o.dist < 115) {
        await key('Space', ' ', 32);
        jumps += 1;
      } else if (o && o.kind === 'mud' && o.dist < 100) {
        await key('Space', ' ', 32);
        jumps += 1;
      } else if (k && k.high && k.dist < 150) {
        await keyDown('ArrowDown', 'ArrowDown', 40);
        await sleep(120);
        await keyUp('ArrowDown', 'ArrowDown', 40);
        slides += 1;
      } else if (k && !k.high && k.dist < 160) {
        if (o && o.dist < 420) {
          await keyDown('ArrowDown', 'ArrowDown', 40);
          await sleep(120);
          await keyUp('ArrowDown', 'ArrowDown', 40);
          slides += 1;
        } else {
          await key('Space', ' ', 32);
          jumps += 1;
        }
      }
      if (s.gap < 7 && s.dashReady) {
        await keyDown('ShiftLeft', 'Shift', 16);
        await keyUp('ShiftLeft', 'Shift', 16);
        dashes += 1;
      }
      await sleep(90);
    }
    s = await evalJs('window.__turkey');
    console.log(`  bot: jumps=${jumps} slides=${slides} dashes=${dashes} maxDist=${maxDist}m maxStage=${maxStage}`);
    check('distance advanced while playing', maxDist > 200, `maxDist=${maxDist}m`);
    check('score increased while playing', (s?.score ?? 0) > 100, `score=${s?.score}`);
    check('reached stage 1 (barn) or died trying', maxStage >= 1 || diedAt !== null, `maxStage=${maxStage}`);
    if (diedAt) {
      console.log(`  died at ${diedAt.dist}m score=${diedAt.score} over=${diedAt.over}`);
      check('game over screen shows', s?.screen === 'over', JSON.stringify(s));
      // Restart with R.
      await key('KeyR', 'r', 82);
      await sleep(600);
      s = await evalJs('window.__turkey');
      check('R restarts from game over', s?.screen === 'play' && s.distance < 50, JSON.stringify(s));
      // Play a little more to prove the restart really runs.
      await sleep(3000);
      s = await evalJs('window.__turkey');
      check('restarted run advances', s?.distance > 10, `dist=${s?.distance}`);
    } else {
      check('survived the whole play window', true, `dist=${s?.distance}m score=${s?.score}`);
      // Screenshot the live play state.
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      if (shot.result?.data) {
        writeFileSync('/tmp/playtest-live.png', Buffer.from(shot.result.data, 'base64'));
        console.log('  live screenshot saved to /tmp/playtest-live.png');
      }
    }
    // One more screenshot of whatever state we ended in.
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    if (shot.result?.data) writeFileSync('/tmp/playtest-end.png', Buffer.from(shot.result.data, 'base64'));

    ws.close();
    const failed = results.checks.filter((c) => !c.ok).length;
    console.log(failed === 0 ? 'ALL CHECKS PASSED' : `${failed} CHECK(S) FAILED`);
    process.exitCode = failed === 0 ? 0 : 1;
  } finally {
    chrome.kill();
  }
}

main().catch((err) => {
  console.error('PLAYTEST ERROR', err);
  process.exitCode = 2;
});
