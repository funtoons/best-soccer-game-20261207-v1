// render-pitch.js — draws the pitch: mowed stripes, marked lines, boxes,
// centre circle, corner arcs, and both goals with nets.

import { PITCH } from './config.js';

export function drawPitch(ctx, time) {
  const { left, top, right, bottom, centerX, centerY, goalHalf } = PITCH;

  // Grass: alternating mowed stripes.
  const stripes = 12;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#379637';
    ctx.fillRect(left + i * sw, top, sw + 1, PITCH.h);
  }

  // Subtle vignette toward the touchlines.
  const grad = ctx.createLinearGradient(left, top, left, bottom);
  grad.addColorStop(0, 'rgba(0,0,0,0.10)');
  grad.addColorStop(0.12, 'rgba(0,0,0,0)');
  grad.addColorStop(0.88, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = grad;
  ctx.fillRect(left, top, PITCH.w, PITCH.h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  // Outer boundary.
  ctx.strokeRect(left, top, PITCH.w, PITCH.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(centerX, top);
  ctx.lineTo(centerX, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes, penalty spots and arcs (both ends).
  for (const side of ['left', 'right']) {
    const dir = side === 'left' ? 1 : -1;
    const gx = side === 'left' ? left : right;
    // Penalty box.
    ctx.strokeRect(side === 'left' ? left : right - 150, centerY - 130, 150, 260);
    // Six-yard box.
    ctx.strokeRect(side === 'left' ? left : right - 70, centerY - 70, 70, 140);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(gx + dir * 105, centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(gx + dir * 105, centerY, 62, dir === 1 ? -Math.PI / 3.1 : Math.PI - Math.PI / 3.1, dir === 1 ? Math.PI / 3.1 : Math.PI + Math.PI / 3.1);
    ctx.stroke();
    // Corner arcs (quarter arcs, inside the pitch).
    const corners = [
      { x: left, y: top, a0: 0, a1: Math.PI / 2 },
      { x: right, y: top, a0: Math.PI / 2, a1: Math.PI },
      { x: left, y: bottom, a0: -Math.PI / 2, a1: 0 },
      { x: right, y: bottom, a0: Math.PI, a1: (Math.PI * 3) / 2 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 16, c.a0, c.a1);
      ctx.stroke();
    }
  }

  drawGoals(ctx, time);
}

function drawGoals(ctx, time) {
  const { left, top, right, bottom, centerY, goalHalf, goalDepth } = PITCH;
  void time;
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? left : right;
    const outward = side === 'left' ? -1 : 1;
    const x0 = gx;
    const x1 = gx + outward * goalDepth;
    // Net: translucent white with a mesh.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(Math.min(x0, x1), centerY - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const y = centerY - goalHalf + (i * goalHalf * 2) / 6;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const x = gx + outward * ((i * goalDepth) / 3);
      ctx.beginPath();
      ctx.moveTo(x, centerY - goalHalf);
      ctx.lineTo(x, centerY + goalHalf);
      ctx.stroke();
    }
    // Posts + crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x1, centerY - goalHalf);
    ctx.lineTo(x1, centerY + goalHalf);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, centerY - goalHalf);
    ctx.lineTo(x1, centerY - goalHalf);
    ctx.moveTo(gx, centerY + goalHalf);
    ctx.lineTo(x1, centerY + goalHalf);
    ctx.stroke();
    // Post caps.
    ctx.fillStyle = '#ffdf3d';
    ctx.beginPath();
    ctx.arc(gx, centerY - goalHalf, 5, 0, Math.PI * 2);
    ctx.arc(gx, centerY + goalHalf, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  void top;
  void bottom;
}
