// render-players.js — draws every footballer: shadow, kit circle with number,
// facing tick, stamina ring under the controlled player, and tackle/celebrate
// animation. Kits are readable at a glance: solid colour + white number.

import { TUNE } from './config.js';
import { TEAMS } from './config.js';

export function drawPlayers(ctx, game, time) {
  // Away first, then home, so the human's team draws on top.
  for (const tid of ['away', 'home']) {
    for (const p of game.teams[tid].players) {
      drawPlayer(ctx, p, game, time);
    }
  }
}

function drawPlayer(ctx, p, game, time) {
  const team = TEAMS[p.team];
  const r = TUNE.playerRadius;
  const isControlled = p === game.controlled;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + r * 0.75, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tackle lunge stretches the body toward the facing direction.
  const lunge = p.tackleAnim > 0 ? 1 + p.tackleAnim * 0.9 : 1;
  const stretchX = Math.cos(p.facing) * (lunge - 1) * r;
  const stretchY = Math.sin(p.facing) * (lunge - 1) * r;

  // Controlled-player ring (pulsing) + stamina arc.
  if (isControlled) {
    ctx.strokeStyle = 'rgba(255,223,61,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 7 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina arc under the player.
    ctx.strokeStyle = p.tired ? '#ff5a3c' : '#7CFC00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 12, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
    ctx.stroke();
  }

  // Body: kit colour with a darker rim and white number.
  ctx.save();
  ctx.translate(p.x + stretchX * 0.4, p.y + stretchY * 0.4);
  ctx.fillStyle = team.main;
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Shirt stripe.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, -0.6, 0.6);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 0, 0.5);
  ctx.restore();

  // Facing tick: a short nose showing running direction, outside the body.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.facing) * (r + 1), p.y + Math.sin(p.facing) * (r + 1));
  ctx.lineTo(p.x + Math.cos(p.facing) * (r + 7), p.y + Math.sin(p.facing) * (r + 7));
  ctx.stroke();

  // Goalkeeper gloves: white cuffs.
  if (p.role === 'GK') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(p.facing + 0.7) * r * 0.7, p.y + Math.sin(p.facing + 0.7) * r * 0.7, 3, 0, Math.PI * 2);
    ctx.arc(p.x + Math.cos(p.facing - 0.7) * r * 0.7, p.y + Math.sin(p.facing - 0.7) * r * 0.7, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tired puff: a small sweat drop when gassed.
  if (p.tired) {
    ctx.fillStyle = '#9be7ff';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.7, p.y - r - 4 + Math.sin(time * 6 + p.id) * 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Celebration bounce after scoring.
  if (p.celebrate > 0) {
    const bounce = Math.abs(Math.sin(time * 10)) * 8;
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', p.x, p.y - r - 12 - bounce);
  }
}
