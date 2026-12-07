// render-crowd.js — the stands: the crowd model as dots, the goal wave,
// and the big GOAL banner. The crowd is drawn under the pitch furniture so
// the game stays readable.

import { PITCH } from './config.js';

export function drawCrowd(ctx, crowd, time) {
  // Stand base: dark boards behind the fans.
  ctx.fillStyle = '#22303c';
  ctx.fillRect(PITCH.left - 56, PITCH.top - 62, PITCH.w + 112, 56);
  ctx.fillRect(PITCH.left - 56, PITCH.bottom + 6, PITCH.w + 112, 56);
  ctx.fillRect(PITCH.left - 56, PITCH.top + 20, 52, PITCH.h - 40);
  ctx.fillRect(PITCH.right + 4, PITCH.top + 20, 52, PITCH.h - 40);
  // Ad boards between stands and pitch (kept clear of crowd dots).
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(PITCH.left - 8, PITCH.top - 11, PITCH.w + 16, 9);
  ctx.fillRect(PITCH.left - 8, PITCH.bottom + 2, PITCH.w + 16, 9);
  ctx.fillStyle = '#0e7c86';
  ctx.font = 'bold 7px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FIVE-A-SIDE SOCCER  •  PASS  •  PRESS  •  SHOOT', PITCH.centerX, PITCH.bottom + 6.5);

  for (const fan of crowd.fans) {
    const jump = crowd.jump(fan, time);
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawGoalBanner(ctx, game, time) {
  const m = game.match;
  if (m.phase !== 'goal' || !m.goalScorer) return;
  const team = m.goalScorer.team === 'home' ? 'EMBER FOXES' : 'HARBOUR HERONS';
  const scale = 1 + Math.sin(Math.min(1, (2.8 - m.freeze) * 4)) * 0.08;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Banner backing.
  ctx.fillStyle = 'rgba(10,14,20,0.82)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffdf3d';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${team}  •  ${m.score.home} – ${m.score.away}  •  ${m.goalScorer.minute}'`, 0, 30);
  ctx.restore();
  void time;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
