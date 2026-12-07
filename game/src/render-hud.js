// render-hud.js — everything on top of the game: the scoreboard with clock,
// the commentary line, stamina + shot-power meters, the event feed, the
// possession bar and the phase banners (kick-off, restart, half-time).

import { PITCH, TEAMS } from './config.js';
import { roundRect } from './render-crowd.js';

export function drawHud(ctx, game, time) {
  drawScoreboard(ctx, game);
  drawCommentary(ctx, game);
  drawMeters(ctx, game);
  drawFeed(ctx, game);
  drawPossession(ctx, game);
  drawPhaseBanner(ctx, game, time);
}

function drawScoreboard(ctx, game) {
  const m = game.match;
  const cx = 640;
  const y = 14;
  const w = 470;
  const h = 52;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,18,0.88)';
  roundRect(ctx, cx - w / 2, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - w / 2, y, w, h, 10);
  ctx.stroke();

  // Team chips.
  drawTeamChip(ctx, TEAMS.home, cx - w / 2 + 12, y + 8, 'left');
  drawTeamChip(ctx, TEAMS.away, cx + w / 2 - 12, y + 8, 'right');

  // Score in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${m.score.home}  –  ${m.score.away}`, cx, y + 21);

  // Clock + half below the score.
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  const clock = m.phase === 'fulltime' ? 'FULL TIME' : m.clockText;
  ctx.fillText(`${clock}  •  ${m.halfLabel}`, cx, y + 43);
  ctx.restore();
}

function drawTeamChip(ctx, team, x, y, align) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = team.main;
  const w = 118;
  const h = 36;
  const rx = align === 'left' ? x : x - w;
  roundRect(ctx, rx, y, w, h, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(team.short + '  ' + team.name.split(' ')[1].toUpperCase(), rx + w / 2, y + h / 2 + 0.5);
  ctx.restore();
}

function drawCommentary(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,18,0.72)';
  roundRect(ctx, 70, 678, 1140, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('▸ ' + game.commentary.line, 84, 694);
  ctx.restore();
}

function drawMeters(ctx, game) {
  const p = game.controlled;
  if (!p || game.match.phase === 'title') return;
  const x = 70;
  const y = 636;
  ctx.save();
  // Stamina bar.
  ctx.fillStyle = 'rgba(8,12,18,0.72)';
  roundRect(ctx, x, y, 220, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${p.num} ${p.role} — STAMINA`, x + 10, y + 9);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + 10, y + 19, 200, 8, 4);
  ctx.fill();
  ctx.fillStyle = p.tired ? '#ff5a3c' : '#7CFC00';
  roundRect(ctx, x + 10, y + 19, 200 * (p.stamina / 100), 8, 4);
  ctx.fill();

  // Shot power meter (only while charging).
  if (game.shotCharger.charging) {
    const pw = game.shotCharger.power;
    ctx.fillStyle = 'rgba(8,12,18,0.82)';
    roundRect(ctx, 640 - 130, 600, 260, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER', 640, 609);
    ctx.fillStyle = pw > 0.8 ? '#ff5a3c' : '#ffdf3d';
    roundRect(ctx, 640 - 120, 616, 240 * pw, 6, 3);
    ctx.fill();
  }

  // Controls hint, bottom right.
  ctx.fillStyle = 'rgba(8,12,18,0.72)';
  roundRect(ctx, 980, y, 230, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#dfe9f2';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · SHIFT sprint · SPACE pass', 1095, y + 10);
  ctx.fillText('Hold K shoot · L tackle · Q switch · P pause', 1095, y + 23);
  ctx.restore();
}

function drawFeed(ctx, game) {
  const feed = game.stats.feed;
  if (feed.length === 0) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let y = 84;
  for (const item of feed.slice(0, 4)) {
    ctx.fillStyle = 'rgba(8,12,18,0.66)';
    const w = 20 + ctx.measureText(item.text).width + 16;
    void w;
    ctx.font = '12px system-ui, sans-serif';
    const tw = ctx.measureText(item.text).width;
    roundRect(ctx, 1210 - tw - 24, y - 9, tw + 24, 18, 6);
    ctx.fill();
    ctx.fillStyle = item.team === 'home' ? '#ffb08a' : item.team === 'away' ? '#8fe3dd' : '#ffffff';
    ctx.fillText(item.text, 1210 - tw - 12, y);
    y += 22;
  }
  ctx.restore();
}

function drawPossession(ctx, game) {
  const pct = game.stats.possessionPct('home');
  const x = 70;
  const y = 82;
  const w = 150;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,18,0.66)';
  roundRect(ctx, x, y, w, 16, 6);
  ctx.fill();
  ctx.fillStyle = TEAMS.home.main;
  roundRect(ctx, x, y, (w * pct) / 100, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`POSSESSION  ${pct}% – ${100 - pct}%`, x + w / 2, y + 8);
  ctx.restore();
}

function drawPhaseBanner(ctx, game, time) {
  const m = game.match;
  if (m.phase === 'kickoff') {
    banner(ctx, 'KICK-OFF', `${m.half === 1 ? 'First' : 'Second'} half — good luck!`, time);
  } else if (m.phase === 'restart' && m.restartInfo) {
    banner(ctx, m.restartInfo.label, m.restartInfo.team === 'home' ? 'Ember Foxes to take it' : 'Harbour Herons to take it', time);
  } else if (m.phase === 'halftime') {
    banner(ctx, 'HALF-TIME', `${m.score.home} – ${m.score.away}  •  Second half coming up`, time);
  }
}

function banner(ctx, big, small, time) {
  void time;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,12,18,0.78)';
  roundRect(ctx, 640 - 190, 250, 380, 84, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 640 - 190, 250, 380, 84, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(big, 640, 278);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(small, 640, 310);
  ctx.restore();
}
