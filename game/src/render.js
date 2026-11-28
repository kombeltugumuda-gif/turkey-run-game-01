// All drawing: the farm, the barn, the kitchen, the turkey, the farmer, the hazards,
// the HUD and the screens. Everything is drawn from code — no image files — in a
// warm autumn palette, so the game reads at a glance even shrunk to a contact sheet.
import { ESCAPE_DISTANCE, FARMER, FIELD, FONT, KNIFE_THROW, PALETTE, PLAYER } from './config.js';
import { STAGES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function stageSky(stage) {
  if (stage === 0) return [PALETTE.skyFarmTop, PALETTE.skyFarmBottom];
  if (stage === 1) return [PALETTE.skyBarnTop, PALETTE.skyBarnBottom];
  return [PALETTE.skyKitchenTop, PALETTE.skyKitchenBottom];
}

function stageGround(stage) {
  if (stage === 0) return [PALETTE.groundFarm, PALETTE.groundFarmDark];
  if (stage === 1) return [PALETTE.groundBarn, PALETTE.groundBarnDark];
  return [PALETTE.groundKitchen, PALETTE.groundKitchenDark];
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  function fit() {
    const scale = Math.min(canvas.width / W, canvas.height / H);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSky(state) {
    const [top, bottom] = stageSky(state.stage);
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(1050, 130, 52, 52);
    ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
    ellipse(1050, 130, 78, 78);
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 243, 224, 0.5)';
    const cx = (state.travelledPx * 0.08) % 1500;
    for (let i = 0; i < 3; i += 1) {
      const x = ((i * 520 - cx) % 1500 + 1500) % 1500 - 110;
      ellipse(x, 90 + i * 46, 70, 20);
      ellipse(x + 44, 96 + i * 46, 52, 16);
    }
  }

  function drawHills(state) {
    const off = state.travelledPx * 0.2;
    ctx.fillStyle = PALETTE.hillFar;
    for (let i = -1; i < 4; i += 1) {
      const x = i * 420 - (off % 420);
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY);
      ctx.quadraticCurveTo(x + 210, FIELD.groundY - 190, x + 420, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hillNear;
    const off2 = state.travelledPx * 0.45;
    for (let i = -1; i < 5; i += 1) {
      const x = i * 300 - (off2 % 300);
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY);
      ctx.quadraticCurveTo(x + 150, FIELD.groundY - 110, x + 300, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFarmhouse(state) {
    const off = state.travelledPx * 0.5;
    // Smaller than the playfield's actors, sitting on the ground line behind the run.
    ctx.save();
    ctx.translate(0, FIELD.groundY);
    ctx.scale(0.78, 0.78);
    ctx.translate(0, -FIELD.groundY);
    // A little farmhouse and a red barn pass by in the midground.
    for (let i = -1; i < 3; i += 1) {
      const x = i * 900 - (off % 900) + 120;
      ctx.fillStyle = '#f3e2c2';
      ctx.fillRect(x, FIELD.groundY - 150, 150, 150);
      ctx.fillStyle = '#a03d2d';
      ctx.beginPath();
      ctx.moveTo(x - 14, FIELD.groundY - 150);
      ctx.lineTo(x + 75, FIELD.groundY - 210);
      ctx.lineTo(x + 164, FIELD.groundY - 150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d4126';
      ctx.fillRect(x + 60, FIELD.groundY - 70, 30, 70);
      ctx.fillStyle = '#7ddc6a';
      ctx.fillRect(x + 18, FIELD.groundY - 120, 26, 26);
      ctx.fillRect(x + 106, FIELD.groundY - 120, 26, 26);
      // Fence posts along the field.
      ctx.fillStyle = PALETTE.fence;
      for (let p = 0; p < 8; p += 1) {
        ctx.fillRect(x + 200 + p * 46, FIELD.groundY - 44, 8, 44);
      }
      ctx.fillRect(x + 200, FIELD.groundY - 40, 8 * 46, 5);
      ctx.fillRect(x + 200, FIELD.groundY - 24, 8 * 46, 5);
    }
    ctx.restore();
  }

  function drawBarnInterior(state) {
    // Barn walls: vertical planks, a big door, hanging lanterns.
    const off = state.travelledPx * 0.5;
    ctx.fillStyle = '#5d3a22';
    ctx.fillRect(0, 0, W, FIELD.groundY);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = -((off) % 90); x < W; x += 90) ctx.fillRect(x, 0, 4, FIELD.groundY);
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(0, 120, W, 10);
    // Round barn window with evening light.
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(640, 90, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d3a22';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(594, 90);
    ctx.lineTo(686, 90);
    ctx.moveTo(640, 44);
    ctx.lineTo(640, 136);
    ctx.stroke();
    // Hanging lanterns.
    for (let i = 0; i < 4; i += 1) {
      const x = ((i * 340 - off) % 1360 + 1360) % 1360;
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 130);
      ctx.lineTo(x, 168);
      ctx.stroke();
      ctx.fillStyle = '#ff9a3c';
      roundRect(x - 12, 168, 24, 30, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 154, 60, 0.25)';
      ellipse(x, 183, 26, 22);
    }
    // Hay bales stacked at the back.
    ctx.fillStyle = PALETTE.hay;
    ellipse(180, FIELD.groundY - 26, 70, 26);
    ellipse(1060, FIELD.groundY - 26, 80, 26);
  }

  function drawKitchenInterior(state) {
    // Kitchen wall: tiles, a window on the night, hanging pans, a dresser.
    ctx.fillStyle = '#6b4a63';
    ctx.fillRect(0, 0, W, FIELD.groundY);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let y = 0; y < FIELD.groundY; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let x = 0; x < W; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FIELD.groundY);
      ctx.stroke();
    }
    // Window: night outside, the woods the turkey is running to.
    ctx.fillStyle = '#2e2233';
    roundRect(520, 60, 240, 170, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ellipse(700, 100, 22, 22);
    ctx.fillStyle = '#1d2f1d';
    ctx.beginPath();
    ctx.moveTo(520, 230);
    ctx.lineTo(580, 150);
    ctx.lineTo(640, 230);
    ctx.lineTo(700, 140);
    ctx.lineTo(760, 230);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 8;
    ctx.strokeRect(520, 60, 240, 170);
    // Hanging copper pans.
    const off = state.travelledPx * 0.3;
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 260 - off) % 1300 + 1300) % 1300 - 40;
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 76);
      ctx.stroke();
      ctx.fillStyle = '#b5763c';
      ellipse(x, 108, 26, 30);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ellipse(x - 8, 100, 8, 10);
    }
    // The dreaded oven, built into the wall at the back.
    ctx.fillStyle = '#2b2e35';
    ctx.fillRect(60, FIELD.groundY - 190, 150, 190);
    ctx.fillStyle = PALETTE.ovenGlow;
    roundRect(84, FIELD.groundY - 150, 102, 80, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(60,20,0,0.35)';
    ctx.fillRect(84, FIELD.groundY - 150, 102, 14);
  }

  function drawGround(state) {
    const [top, dark] = stageGround(state.stage);
    ctx.fillStyle = top;
    ctx.fillRect(0, FIELD.groundY, W, H - FIELD.groundY);
    ctx.fillStyle = dark;
    ctx.fillRect(0, FIELD.groundY, W, 8);
    // Moving ground texture.
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    const off = state.travelledPx % 90;
    for (let x = -off; x < W; x += 90) {
      ctx.fillRect(x, FIELD.groundY + 30, 46, 5);
      ctx.fillRect(x + 20, FIELD.groundY + 70, 30, 5);
    }
    // Grass tufts on the farm, straw in the barn, crumbs in the kitchen.
    ctx.fillStyle = state.stage === 2 ? 'rgba(255,220,160,0.5)' : '#7da05c';
    for (let x = -((state.travelledPx * 0.9) % 130); x < W; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY);
      ctx.lineTo(x + 4, FIELD.groundY - 12);
      ctx.lineTo(x + 8, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawLeaves(state) {
    for (const leaf of state.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.angle);
      ctx.fillStyle = leaf.color;
      ellipse(0, 0, leaf.size, leaf.size * 0.55, 0.4);
      ctx.restore();
    }
  }

  function drawCorn(pk, t) {
    const bob = Math.sin(t * 3 + pk.x * 0.05) * 3;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    ctx.rotate(-0.25);
    ctx.fillStyle = PALETTE.corn;
    ellipse(0, 0, 9, 16);
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.lineTo(-14, 22);
    ctx.lineTo(-2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, 8);
    ctx.lineTo(14, 22);
    ctx.lineTo(2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFeatherPickup(pk, t) {
    const bob = Math.sin(t * 4 + pk.x * 0.05) * 5;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    ctx.rotate(Math.sin(t * 2) * 0.3);
    ctx.fillStyle = PALETTE.feather;
    ellipse(0, 0, 7, 16, 0.5);
    ctx.fillStyle = '#fff3e0';
    ellipse(-3, -6, 3, 8, 0.5);
    ctx.restore();
  }

  function drawPie(pk, t) {
    const bob = Math.sin(t * 3 + pk.x * 0.05) * 3;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    ctx.fillStyle = PALETTE.pie;
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.lineTo(16, 6);
    ctx.lineTo(10, -10);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8a33c';
    ctx.fillRect(-14, 2, 28, 5);
    ctx.fillStyle = '#fff3e0';
    ellipse(0, -12, 8, 5);
    ctx.restore();
  }

  function drawObstacle(o, t) {
    const x = o.x;
    const y = o.y;
    if (o.type === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      ellipse(x + o.w / 2, y + o.h - 18, o.w / 2, 20);
      ellipse(x + o.w / 2, y + o.h - 34, o.w / 2 - 8, 18);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + o.w / 2, y + o.h - 18, o.w / 2 - 4, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 8, y + o.h - 18);
      ctx.lineTo(x + o.w - 8, y + o.h - 18);
      ctx.stroke();
    } else if (o.type === 'fence') {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x + 4, y, 8, o.h);
      ctx.fillRect(x + o.w - 12, y, 8, o.h);
      ctx.fillRect(x, y + 8, o.w, 7);
      ctx.fillRect(x, y + 30, o.w, 7);
      ctx.fillStyle = '#8a5f38';
      ctx.beginPath();
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 8, y - 8);
      ctx.lineTo(x + 12, y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + o.w - 12, y);
      ctx.lineTo(x + o.w - 8, y - 8);
      ctx.lineTo(x + o.w - 4, y);
      ctx.closePath();
      ctx.fill();
    } else if (o.type === 'mud') {
      ctx.fillStyle = PALETTE.mud;
      ellipse(x + o.w / 2, y + 6, o.w / 2, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ellipse(x + o.w / 2 - 18, y + 3, 16, 3);
      ellipse(x + o.w / 2 + 22, y + 7, 12, 2);
    } else if (o.type === 'crate' || o.type === 'crateStack') {
      const rows = o.type === 'crateStack' ? 2 : 1;
      const cw = o.w;
      for (let r = 0; r < rows; r += 1) {
        const cy = y + o.h - (r + 1) * 56;
        ctx.fillStyle = PALETTE.crate;
        ctx.fillRect(x, cy, cw, 56);
        ctx.strokeStyle = '#7a5230';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, cy + 2, cw - 4, 52);
        ctx.beginPath();
        ctx.moveTo(x + 2, cy + 2);
        ctx.lineTo(x + cw - 2, cy + 54);
        ctx.moveTo(x + cw - 2, cy + 2);
        ctx.lineTo(x + 2, cy + 54);
        ctx.stroke();
      }
    } else if (o.type === 'pitchfork') {
      ctx.strokeStyle = '#8a8f96';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + o.w / 2, y + o.h);
      ctx.lineTo(x + o.w / 2, y + 14);
      ctx.stroke();
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + o.w / 2 + i * 10, y + 14);
        ctx.lineTo(x + o.w / 2 + i * 10, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(x + o.w / 2 - 4, y + o.h - 26, 8, 26);
    } else if (o.type === 'oven') {
      ctx.fillStyle = PALETTE.oven;
      roundRect(x, y, o.w, o.h, 8);
      ctx.fill();
      ctx.fillStyle = '#23262c';
      ctx.fillRect(x + 8, y + 8, o.w - 16, 10);
      ctx.fillStyle = PALETTE.ovenGlow;
      roundRect(x + 14, y + 30, o.w - 28, 44, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(60,20,0,0.4)';
      ctx.fillRect(x + 14, y + 30, o.w - 28, 10);
      // Flames licking out of the top.
      const flick = Math.sin(t * 11 + x) * 4;
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = PALETTE.flame[i];
        ctx.beginPath();
        ctx.moveTo(x + 20 + i * 26, y + 4);
        ctx.quadraticCurveTo(x + 26 + i * 26, y - 22 - flick - i * 4, x + 34 + i * 26, y + 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#c9ced6';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + o.w / 2, y + o.h - 12);
    } else if (o.type === 'pot') {
      ctx.fillStyle = '#4a4e57';
      ellipse(x + o.w / 2, y + o.h - 8, o.w / 2, 10);
      ctx.fillRect(x + 4, y + 12, o.w - 8, o.h - 22);
      ctx.fillStyle = '#6a6e77';
      ctx.fillRect(x, y, o.w, 12);
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + o.w / 2 - 14, y - 8, 28, 8);
    } else if (o.type === 'knifeRack') {
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(x, y + o.h - 14, o.w, 14);
      ctx.fillRect(x + 6, y, 6, o.h - 14);
      ctx.fillRect(x + o.w - 12, y, 6, o.h - 14);
      for (let i = 0; i < 3; i += 1) {
        const kx = x + 12 + i * 15;
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(kx, y + 6);
        ctx.lineTo(kx + 9, y + 16);
        ctx.lineTo(kx + 9, y + 62);
        ctx.lineTo(kx, y + 62);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(kx - 1, y + 62, 11, 18);
      }
    } else if (o.type === 'rollingPin') {
      ctx.save();
      ctx.translate(x + o.w / 2, y + o.h / 2);
      ctx.rotate(Math.sin(t * 6 + x) * 0.06);
      ctx.fillStyle = '#d9b36a';
      roundRect(-o.w / 2, -14, o.w, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#b5812e';
      ctx.fillRect(-o.w / 2 - 8, -8, 10, 16);
      ctx.fillRect(o.w / 2 - 2, -8, 10, 16);
      ctx.restore();
    }
  }

  function drawKnife(k) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(8, -5);
    ctx.lineTo(22, 0);
    ctx.lineTo(8, 5);
    ctx.lineTo(-22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-30, -4, 12, 8);
    ctx.restore();
  }

  function drawTurkey(state, x, feetY, opts = {}) {
    const p = state.player;
    const t = state.time;
    const sliding = opts.sliding ?? p.sliding;
    const invuln = opts.invuln ?? p.invulnerable > 0;
    const runPhase = opts.runPhase ?? p.runPhase;
    const airborne = opts.airborne ?? !p.onGround;
    ctx.save();
    if (invuln && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45; // blink while invulnerable, never fully vanish
    ctx.translate(x, feetY);
    ctx.scale(1.3, 1.3); // drawn bigger than its hitbox: reads clearly, forgiving to play
    if (sliding) ctx.scale(1.25, 0.62);
    else if (airborne) ctx.scale(1.05, 0.95);
    else ctx.scale(1, 1 + Math.sin(runPhase * 2) * 0.03);
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45 + (airborne ? -0.25 : Math.sin(runPhase * 2) * 0.05);
      ctx.save();
      ctx.translate(-16, -34);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i];
      ellipse(-16, 0, 10, 26);
      ctx.fillStyle = 'rgba(255,243,224,0.85)';
      ellipse(-16, -16, 3.5, 6);
      ctx.restore();
    }
    // Legs.
    const legSwing = airborne ? 0.5 : Math.sin(runPhase) * 0.9;
    ctx.strokeStyle = '#f2a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 + Math.sin(runPhase) * 14, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - Math.sin(runPhase) * 14, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(6, -34, 30, 24);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(12, -26, 18, 13);
    // Wing.
    ctx.fillStyle = '#6e3d20';
    ctx.save();
    ctx.translate(2, -36);
    ctx.rotate(airborne ? -0.7 : Math.sin(runPhase) * 0.35);
    ellipse(-2, 0, 18, 10, -0.3);
    ctx.restore();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(28, -62, 10, 22);
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(36, -64, 13, 12);
    // Beak.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(46, -66);
    ctx.lineTo(58, -61);
    ctx.lineTo(46, -58);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.moveTo(44, -58);
    ctx.quadraticCurveTo(50, -46, 42, -46);
    ctx.quadraticCurveTo(40, -54, 44, -58);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1d1d1d';
    ellipse(40, -67, 2.6, 3.4);
    ctx.fillStyle = '#fff';
    ellipse(41, -68, 1, 1.4);
    ctx.restore();
    void legSwing;
  }

  function drawFarmer(state) {
    const fx = PLAYER.x - state.gap * FARMER.pxPerMetre;
    if (fx < -140) return;
    const t = state.time;
    const runPhase = state.player.runPhase * 1.15;
    const armUp = state.farmer.armUp > 0;
    const x = Math.max(-60, fx);
    const feetY = FIELD.groundY;
    ctx.save();
    ctx.translate(x, feetY);
    const bob = Math.abs(Math.sin(runPhase)) * 4;
    ctx.translate(0, -bob);
    // Legs (overalls).
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + Math.sin(runPhase) * 18, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -52);
    ctx.lineTo(10 - Math.sin(runPhase) * 18, 0);
    ctx.stroke();
    // Torso (red shirt + overalls bib).
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(-16, -108, 46, 58, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-10, -108, 34, 30);
    // Arm + pitchfork (raised while telegraphing a knife).
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (armUp) {
      ctx.moveTo(24, -96);
      ctx.lineTo(52, -128);
    } else {
      ctx.moveTo(24, -96);
      ctx.lineTo(48, -66);
    }
    ctx.stroke();
    // Pitchfork in hand.
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 4;
    const px = armUp ? 52 : 48;
    const py = armUp ? -128 : -66;
    ctx.beginPath();
    ctx.moveTo(px, py + 40);
    ctx.lineTo(px, py - 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - 8, py - 26);
    ctx.lineTo(px - 8, py - 12);
    ctx.moveTo(px, py - 26);
    ctx.lineTo(px, py - 12);
    ctx.moveTo(px + 8, py - 26);
    ctx.lineTo(px + 8, py - 12);
    ctx.stroke();
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(10, -124, 17, 16);
    ctx.fillStyle = PALETTE.farmerBeard;
    ellipse(14, -112, 12, 9);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(8, -138, 24, 7);
    ctx.fillRect(-12, -156, 40, 20);
    ctx.fillStyle = '#a03d2d';
    ctx.fillRect(-12, -140, 40, 5);
    // Angry eye.
    ctx.fillStyle = '#1d1d1d';
    ellipse(20, -127, 2.5, 3);
    // Telegraph "!" when a knife is coming.
    if (state.farmer.telegraph > 0) {
      const flash = Math.floor(t * 10) % 2 === 0;
      ctx.fillStyle = flash ? '#ff5a4b' : '#fff3e0';
      ctx.font = `bold 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', 10, -178);
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'feather') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.life * 6);
        ellipse(0, 0, pt.size * 0.5, pt.size);
        ctx.restore();
      } else {
        ellipse(pt.x, pt.y, pt.size, pt.size * 0.7);
      }
    }
    ctx.globalAlpha = 1;
  }

  function heart(x, y, filled, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 20, size / 20);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
    ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5a4b' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawHUD(state, best) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Top bar panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(14, 12, 1252, 64, 12);
    ctx.fill();
    // Score.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 30, 40);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 30, 62);
    // Distance progress, centre.
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m  —  THE WOODS ${ESCAPE_DISTANCE} m`, 640, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(440, 40, 400, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    roundRect(440, 40, 400 * progress, 16, 8);
    ctx.fill();
    // Little turkey on the progress bar.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(440 + 400 * progress, 48, 9, 7);
    // A little pine for the woods at the end of the progress bar.
    ctx.fillStyle = '#1d5c2e';
    ctx.beginPath();
    ctx.moveTo(852, 34);
    ctx.lineTo(844, 50);
    ctx.lineTo(860, 50);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(852, 42);
    ctx.lineTo(843, 58);
    ctx.lineTo(861, 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4126';
    ctx.fillRect(850, 58, 4, 6);
    // Lives + stage, right.
    for (let i = 0; i < 3; i += 1) heart(1120 + i * 34, 36, i < state.lives, 26);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(STAGES[state.stage].name, 1246, 62);
    ctx.textAlign = 'left';
    // Farmer gap meter, bottom-left.
    const gapFrac = Math.max(0, Math.min(1, state.gap / 30));
    ctx.fillStyle = PALETTE.panel;
    roundRect(14, 648, 300, 56, 12);
    ctx.fill();
    ctx.fillStyle = state.gap < 6 ? PALETTE.danger : PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(state.gap < 6 ? 'FARMER RIGHT BEHIND YOU!' : 'FARMER', 28, 672);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(28, 680, 240, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.gap < 6 ? PALETTE.danger : '#ff9a3c';
    roundRect(28, 680, 240 * gapFrac, 10, 5);
    ctx.fill();
    // Dash + mute, bottom-right.
    ctx.fillStyle = PALETTE.panel;
    roundRect(1000, 648, 266, 56, 12);
    ctx.fill();
    ctx.fillStyle = state.dash.cooldown <= 0 ? PALETTE.good : PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(state.dash.cooldown <= 0 ? 'DASH READY  [SHIFT]' : `DASH ${state.dash.cooldown.toFixed(1)}s`, 1016, 672);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('SPACE jump · ↓ slide · M mute', 1016, 694);
    // Knife lane warning at the right edge while the farmer telegraphs.
    if (state.farmer.telegraph > 0) {
      const high = state.farmer.throwingHigh;
      const y = FIELD.groundY - (high ? KNIFE_THROW.highY : KNIFE_THROW.lowY);
      const flash = Math.floor(state.time * 10) % 2 === 0;
      ctx.fillStyle = flash ? PALETTE.danger : '#fff3e0';
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(high ? '▲ KNIFE HIGH — SLIDE!' : '▼ KNIFE LOW — JUMP!', 1266, y - 14);
      ctx.beginPath();
      ctx.moveTo(1252, y - 8);
      ctx.lineTo(1266, y);
      ctx.lineTo(1252, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.textAlign = 'left';
    }
    // Stage banner.
    if (state.stageFlash > 0) {
      const alpha = Math.min(1, state.stageFlash);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 54px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 12;
      ctx.fillText(STAGES[state.stage].name, 640, 220);
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(state.stage === 2 ? 'Dodge the oven — the woods are close!' : state.stage === 1 ? 'Through the barn — keep running!' : '', 640, 256);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 8, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 96px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 16;
    ctx.fillText('GOBBLE RUN', 640, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('THE GREAT THANKSGIVING ESCAPE', 640, 238);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('The farmer wants you for dinner. Outrun him from the farmyard,', 640, 300);
    ctx.fillText('through the barn and past the kitchen oven — to the woods!', 640, 330);
    // Controls card.
    ctx.fillStyle = PALETTE.panel;
    roundRect(420, 360, 440, 132, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('SPACE / ↑  —  JUMP', 640, 396);
    ctx.fillText('↓  —  SLIDE UNDER HIGH KNIVES', 640, 426);
    ctx.fillText('SHIFT  —  DASH AWAY FROM THE FARMER', 640, 456);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Grab corn to pull ahead · P pauses · M mutes', 640, 480);
    // Start prompt, pulsing.
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', 640, 556);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best}`, 640, 596);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 8, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = `24px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or click to keep running', 640, 386);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    const escaped = state.over === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(20, 50, 20, 0.55)' : 'rgba(50, 10, 8, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#7ddc6a' : '#ff5a4b';
    ctx.font = `bold 84px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 14;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 220);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `26px ${FONT}`;
    ctx.fillText(
      escaped
        ? 'You made it to the woods — no Thanksgiving dinner today!'
        : 'The farmer got you... but the farmyard remembers a brave turkey.',
      640,
      268,
    );
    // Stats card.
    ctx.fillStyle = PALETTE.panel;
    roundRect(440, 300, 400, 190, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    const rows = [
      ['SCORE', `${state.score}`],
      ['DISTANCE', `${Math.floor(state.distance)} m`],
      ['CORN', `${state.corn}  ·  FEATHERS ${state.feathers}`],
      ['BEST', `${Math.max(best, state.score)}`],
    ];
    rows.forEach(([label, value], i) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText(label, 470, 340 + i * 38);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(value, 810, 340 + i * 38);
    });
    ctx.textAlign = 'center';
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', 640, 556);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    fit();
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 22, (Math.random() - 0.5) * state.shake * 22);
    }
    if (state.stage === 0) {
      drawSky(state);
      drawHills(state);
      drawFarmhouse(state);
    } else if (state.stage === 1) {
      drawBarnInterior(state);
    } else {
      drawKitchenInterior(state);
    }
    drawGround(state);
    drawLeaves(state);
    for (const pk of state.pickups) {
      if (pk.kind === 'corn') drawCorn(pk, state.time);
      else if (pk.kind === 'feather') drawFeatherPickup(pk, state.time);
      else drawPie(pk, state.time);
    }
    for (const o of state.obstacles) drawObstacle(o, state.time);
    for (const k of state.knives) drawKnife(k);
    drawFarmer(state);
    drawTurkey(state, PLAYER.x, state.player.y);
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHUD(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
  }

  return { draw };
}
