// passing.js — pick the best receiver and play the ball to them, with a lead
// so the pass travels to where they will be, not where they are.

import { TUNE } from './config.js';
import { angleDiff, dist } from './util.js';

// Score every teammate as a pass target. Prefers teammates roughly in the
// direction the passer is moving/facing, ahead of the ball, and in space.
export function chooseReceiver(passer, teammates, ball, moveAngle) {
  let best = null;
  let bestScore = -Infinity;
  for (const t of teammates) {
    if (t === passer) continue;
    const d = dist(ball.x, ball.y, t.x, t.y);
    if (d < 30 || d > 620) continue;
    const ang = Math.atan2(t.y - ball.y, t.x - ball.x);
    const align = Math.cos(angleDiff(moveAngle, ang)); // 1 = straight ahead
    const forward = t.x * passer.teamAttackDir - ball.x * passer.teamAttackDir;
    // Openness: how far the nearest opponent is from the receiver.
    let oppDist = Infinity;
    for (const o of passer.opponents) {
      oppDist = Math.min(oppDist, dist(t.x, t.y, o.x, o.y));
    }
    const score = align * 2.2 + (forward > 0 ? 0.9 : -0.4) + Math.min(oppDist, 220) / 220 - d / 900;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

// Play the pass. Returns the receiver (or null when there was nobody to hit).
export function playPass(passer, teammates, ball, moveAngle, audio) {
  const receiver = chooseReceiver(passer, teammates, ball, moveAngle);
  const tx = receiver ? receiver.x : ball.x + Math.cos(moveAngle) * 260;
  const ty = receiver ? receiver.y : ball.y + Math.sin(moveAngle) * 260;
  // Lead the receiver by their motion.
  const leadX = receiver ? receiver.vx * TUNE.passLead : 0;
  const leadY = receiver ? receiver.vy * TUNE.passLead : 0;
  const dx = tx + leadX - ball.x;
  const dy = ty + leadY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.min(TUNE.passSpeed + d * 0.55, 860);
  ball.kick((dx / d) * speed, (dy / d) * speed, 0, passer.team);
  passer.kickTimer = 0.22;
  if (audio) audio.pass();
  return receiver;
}
