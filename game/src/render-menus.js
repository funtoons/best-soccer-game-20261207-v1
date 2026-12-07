// render-menus.js — title, difficulty / length select, pause (with formation
// and live stats), and the full-time screen with the match report.

import { DIFFICULTY, MATCH_LENGTHS, PITCH, TEAMS } from './config.js';
import { roundRect } from './render-crowd.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,20,0.92)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function optionRow(ctx, items, selected, x, y, w, label) {
  ctx.fillStyle = '#9fb4c4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 14);
  const bw = (w - (items.length - 1) * 10) / items.length;
  items.forEach((it, i) => {
    const bx = x + i * (bw + 10);
    const sel = i === selected;
    ctx.fillStyle = sel ? '#ffdf3d' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, bx, y, bw, 34, 8);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = '#ffdf3d';
      ctx.lineWidth = 2;
      roundRect(ctx, bx, y, bw, 34, 8);
      ctx.stroke();
    }
    ctx.fillStyle = sel ? '#101418' : '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(it, bx + bw / 2, y + 17);
  });
}

export function drawTitle(ctx, game, time) {
  // Dim the pitch behind the panel so the attract-mode game still shows.
  ctx.fillStyle = 'rgba(6,10,14,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const cx = 640;
  panel(ctx, cx - 330, 92, 660, 536);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('RIVERSIDE PARK  •  FIVE-A-SIDE  •  5 v 5', cx, 126);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('RIVERSIDE CUP', cx, 178);
  ctx.fillStyle = '#ffb08a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Harbour Herons', cx, 216);

  ctx.fillStyle = '#dfe9f2';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Pass, press and shoot your way through a full match.', cx, 248);
  ctx.fillText('Sprint costs stamina — shape the move, then finish it.', cx, 270);

  const diffKeys = Object.keys(DIFFICULTY);
  const diffLabels = diffKeys.map((k) => DIFFICULTY[k].label);
  optionRow(ctx, diffLabels, game.menu.difficultyIdx, cx - 280, 330, 560, 'DIFFICULTY  (← →)');
  const lenLabels = MATCH_LENGTHS.map((l) => l.label);
  optionRow(ctx, lenLabels, game.menu.lengthIdx, cx - 280, 400, 560, 'MATCH LENGTH  (↑ ↓)');

  // Controls.
  ctx.fillStyle = '#9fb4c4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move      SHIFT — sprint      SPACE — pass', cx, 462);
  ctx.fillText('Hold K — charge a shot, release to shoot      L — tackle      Q — switch player', cx, 484);
  ctx.fillText('Click the pitch to shoot toward the mouse      P — pause      M — mute', cx, 506);

  // Start button, pulsing.
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save();
  ctx.translate(cx, 566);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8491d';
  roundRect(ctx, -150, -24, 300, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('▶  KICK OFF  (ENTER)', 0, 1);
  ctx.restore();

  ctx.fillStyle = '#7d93a5';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('A complete 5-a-side soccer game: two halves, a clock, restarts, stamina and a crowd that erupts.', cx, 610);
}

export function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(6,10,14,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  const cx = 640;
  panel(ctx, cx - 330, 90, 660, 540);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('PAUSED', cx, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  ${game.match.score.home} – ${game.match.score.away}  ${TEAMS.away.name}`, cx, 162);
  ctx.fillStyle = '#9fb4c4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${game.match.clockText}  •  ${game.match.halfLabel}`, cx, 188);

  // Mini formation board.
  drawFormationBoard(ctx, game, cx - 250, 214, 500, 200);

  // Live stats.
  const s = game.stats;
  ctx.fillStyle = '#dfe9f2';
  ctx.font = '14px system-ui, sans-serif';
  const rows = [
    `Shots        ${s.shots.home}  –  ${s.shots.away}`,
    `On target    ${s.onTarget.home}  –  ${s.onTarget.away}`,
    `Possession   ${s.possessionPct('home')}%  –  ${s.possessionPct('away')}%`,
    `Pass accuracy ${s.passAccuracy('home')}%  –  ${s.passAccuracy('away')}%`,
    `Tackles      ${s.tackles.home}  –  ${s.tackles.away}`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, cx, 448 + i * 22));

  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('P — resume    R — restart match    T — quit to title', cx, 590);
}

function drawFormationBoard(ctx, game, x, y, w, h) {
  ctx.fillStyle = '#2f7a33';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 8);
  ctx.lineTo(x + w / 2, y + h - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 26, 0, Math.PI * 2);
  ctx.stroke();
  // Dots: home on the left half, away on the right half.
  for (const tid of ['home', 'away']) {
    const team = TEAMS[tid];
    for (const p of game.teams[tid].players) {
      const fx = tid === 'home' ? (p.homeX - PITCH.left) / PITCH.w : 1 - (p.homeX - PITCH.left) / PITCH.w;
      const dx = x + 16 + fx * (w - 32) * 0.5 + (tid === 'away' ? w / 2 : 0);
      const dy = y + 16 + ((p.homeY - PITCH.top) / PITCH.h) * (h - 32);
      ctx.fillStyle = team.main;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dx, dy, p === game.controlled ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (p === game.controlled) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('YOU', dx, dy - 14);
      }
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FORMATION — YOU ARE THE RINGED PLAYER', x + w / 2, y + h - 14);
}

export function drawFullTime(ctx, game) {
  ctx.fillStyle = 'rgba(6,10,14,0.68)';
  ctx.fillRect(0, 0, 1280, 720);
  const cx = 640;
  panel(ctx, cx - 340, 84, 680, 552);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const m = game.match;
  const winnerText =
    m.winner === 'home'
      ? 'EMBER FOXES WIN!'
      : m.winner === 'away'
        ? 'HARBOUR HERONS WIN!'
        : 'IT ENDS ALL SQUARE';
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FULL-TIME  •  RIVERSIDE PARK', cx, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(winnerText, cx, 164);
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${m.score.home} – ${m.score.away}  ${TEAMS.away.short}`, cx, 228);
  ctx.fillStyle = '#dfe9f2';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}`, cx, 268);

  // Match report table.
  const s = game.stats;
  const rows = [
    ['Shots', s.shots.home, s.shots.away],
    ['On target', s.onTarget.home, s.onTarget.away],
    ['Possession', s.possessionPct('home') + '%', s.possessionPct('away') + '%'],
    ['Passes', s.passes.home, s.passes.away],
    ['Pass accuracy', s.passAccuracy('home') + '%', s.passAccuracy('away') + '%'],
    ['Tackles', s.tackles.home, s.tackles.away],
  ];
  ctx.font = '15px system-ui, sans-serif';
  let y = 306;
  ctx.fillStyle = '#9fb4c4';
  ctx.fillText('MATCH REPORT', cx, y);
  y += 26;
  for (const [label, h, a] of rows) {
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(String(h), cx - 90, y);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb4c4';
    ctx.fillText(label, cx, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(String(a), cx + 90, y);
    y += 24;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('R — rematch    T — back to title', cx, 592);
  ctx.fillStyle = '#7d93a5';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Thanks for playing Riverside Cup — pass, press, shoot, and mind your stamina.', cx, 616);
}
