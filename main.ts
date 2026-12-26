// Deterministic BotArena bidding strategy.
//
// Note on how it chooses a bid: cost is 3 points per capacity unit, so a
// valid bid must be above 3*size, at most the ceiling, and the size must fit
// the capacity left; otherwise pass. When a valid bid exists it bids a
// margin over cost that grows when capacity is scarce relative to the
// orders left (save units for later, fatter orders) and shrinks late in the
// duel or with capacity to spare (win volume). Seat 2, which loses ties,
// bids one point lower than seat 1 would. The result is always clamped
// into the valid range, so every bid written is valid and the same input
// always produces the same output.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

function bidFor(order: number, size: number, ceiling: number, capacity: number, seat: number): number | null {
  const cost = 3 * size;
  if (size > capacity || ceiling <= cost) return null;
  const ordersLeft = Math.max(1, 31 - order);
  // Scarcity: capacity per remaining order. 24 units / 30 orders starts
  // below 1; if we still hold most of it late, capacity is plentiful.
  const perOrder = capacity / ordersLeft;
  let marginFrac: number;
  if (perOrder >= 1.6) marginFrac = 0.12; // plenty: bid keen, win volume
  else if (perOrder >= 1.0) marginFrac = 0.28;
  else if (perOrder >= 0.6) marginFrac = 0.45;
  else marginFrac = 0.6; // scarce: only win if paid well
  // Large orders are worth more capacity discipline; small ones fill gaps.
  if (size >= 4) marginFrac += 0.06;
  if (size === 1) marginFrac -= 0.05;
  const room = ceiling - cost;
  let bid = cost + 1 + Math.floor(room * marginFrac);
  if (seat === 2) bid -= 1; // seat 1 wins ties, so undercut by one
  if (bid <= cost) bid = cost + 1;
  if (bid > ceiling) bid = ceiling;
  return bid;
}

const inputDir = '/input';
const outputDir = '/output';
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(inputDir)) {
  if (!name.endsWith('.in')) continue;
  const text = readFileSync(`${inputDir}/${name}`, 'utf8');
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  const n = Number.parseInt(lines[0], 10);
  const answers: string[] = [];
  for (let i = 0; i < n; i++) {
    const parts = (lines[i + 1] ?? '').trim().split(/\s+/).map((x) => Number.parseInt(x, 10));
    const [order, size, ceiling, capacity, seat] = parts;
    const bid = bidFor(order, size, ceiling, capacity, seat);
    answers.push(bid === null ? 'pass' : String(bid));
  }
  writeFileSync(`${outputDir}/${name.slice(0, -3)}.out`, answers.join('\n') + '\n');
}
