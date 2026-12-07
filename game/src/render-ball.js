// render-ball.js — the ball: a white ball with pentagon dots that reads at
// speed, a ground shadow that separates from the ball when it is in the air
// (so a rising shot is visible), and a motion streak on hard shots.

import { TUNE } from './config.js';

export function drawBall(ctx, ball) {
  const speed = ball.speed();
  const by = ball.y - ball.z; // visual height: z lifts the ball off the grass

  // Motion streak on fast balls.
  if (speed > 520 && ball.trail.length > 2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.trail[ball.trail.length - 1].x, ball.trail[ball.trail.length - 1].y);
    ctx.lineTo(ball.x, by);
    ctx.stroke();
  }

  // Ground shadow: shrinks and fades as the ball rises.
  const shadowScale = Math.max(0.45, 1 - ball.z / 260);
  ctx.fillStyle = `rgba(0,0,0,${0.32 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 6, TUNE.ballRadius * shadowScale, TUNE.ballRadius * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ball body.
  const r = TUNE.ballRadius;
  ctx.save();
  ctx.translate(ball.x, by);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Pentagon + seams, rotating with the ball so spin is visible.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  ctx.restore();
}
