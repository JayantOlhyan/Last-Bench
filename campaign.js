// The timetable uses one-based numbers. The original four boards use zero-based indices.
export const kids = [
  {
    name: "Aarav",
    title: "Drop pen",
    key: "p",
    effect: "Draw column and diagonal patrols away",
  },
  {
    name: "Zoya",
    title: "Sneeze",
    key: "c",
    effect: "Draw row and corner patrols away",
  },
  {
    name: "Isha",
    title: "Lookout",
    key: "q",
    effect: "Shield the sender and the middle desk",
  },
];
export const papers = ["Cream", "Blue kite", "Rose stamp", "Mint grid"];
export const grades = [18, 32, 46];
// Purchased ranks from an older save always work, even before these shop milestones.
export const training = [1, 31, 91];
export const durationFor = (kid, rank) => rank + Number(kid !== 2);
export const quietBeats = 2;
export const payout = (n) => 10 + Math.floor((n - 1) / 10) * 2;
export const coord = (p, i) =>
  String.fromCharCode(65 + (i % p.cols)) + (Math.floor(i / p.cols) + 1);
export const address = (p, i) => [i % p.cols, Math.floor(i / p.cols)];
export const skills = (book) =>
  book.ranks.map((r, i) => (book.squad.includes(i) ? r : 0));
export function missing(book, p) {
  if (!p?.gate) return 0;
  const { kid, rank } = p.gate;
  return grades.slice(book.ranks[kid], rank).reduce((sum, v) => sum + v, 0);
}
export function qualified(p, ranks) {
  return !p.gate || ranks[p.gate.kid] >= p.gate.rank;
}
export function equip(book, k) {
  if (!book.ranks[k]) return false;
  book.squad = book.squad
    .filter((i) => i !== k)
    .slice(-1)
    .concat(k);
  return true;
}
export function buy(book, k) {
  const cost = grades[book.ranks[k]];
  if (!cost || book.coins < cost || book.unlocked < training[book.ranks[k]])
    return false;
  book.coins -= cost;
  book.ranks[k]++;
  equip(book, k);
  return true;
}
export function paper(book, i) {
  if (!papers[i]) return false;
  if (!book.papers.includes(i)) {
    if (book.coins < 20) return false;
    book.coins -= 20;
    book.papers.push(i);
  }
  book.paper = i;
  return true;
}
const key = "lastbench.class.2";
export function loadBook(day, storage) {
  let s;
  try {
    s = JSON.parse((storage ?? localStorage).getItem(key));
  } catch {}
  const integer = (n, max) =>
    Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0;
  const records = [];
  for (let i = 0; i < 200; i++) {
    const r = s?.records?.[i] ?? day.records[i];
    if (!Number.isFinite(r?.best) || r.best <= 0) break;
    records.push({ best: r.best, star: r.star === true });
  }
  const ranks = kids.map((_, i) => integer(s?.ranks?.[i], 3));
  const valid = (list, max) =>
    Array.isArray(list)
      ? [
          ...new Set(
            list.filter((v) => Number.isInteger(v) && v >= 0 && v < max),
          ),
        ]
      : [];
  const squad = valid(s?.squad, 3)
    .filter((k) => ranks[k])
    .slice(-2);
  const owned = [...new Set([0, ...valid(s?.papers, papers.length)])];
  const unlocked = Math.min(200, records.length + 1);
  return {
    records,
    ranks,
    squad,
    coins: s ? integer(s.coins, 1e9) : records.length * 10,
    papers: owned,
    paper: owned.includes(s?.paper) ? s.paper : 0,
    current: Math.min(
      unlocked,
      integer(s?.current, 200) || (records.length === 4 ? 5 : day.current + 1),
    ),
    returnTo: Math.min(unlocked, integer(s?.returnTo, 200)),
    unlocked,
  };
}
export function saveBook(b, storage) {
  try {
    (storage ?? localStorage).setItem(key, JSON.stringify(b));
    return true;
  } catch {
    return false;
  }
}
// A directed replay can pay up to twice the standard reward, only to
// bridge the next skill shortfall. Never create a surplus from the bonus.
export function recovery(book, target) {
  const base = payout(target.n - 1);
  const short = Math.max(0, missing(book, target) - book.coins);
  return {
    reward: Math.min(2 * base, Math.max(short, base)),
    wins: Math.ceil(short / (2 * base)),
  };
}
export function settle(b, round, n, elapsed, star, target) {
  if (
    round.mode !== "win" ||
    round.settled ||
    round.practice ||
    n > b.unlocked ||
    n < 1 ||
    n > 200 ||
    !Number.isInteger(n) ||
    !Number.isFinite(elapsed) ||
    elapsed <= 0
  )
    return 0;
  round.settled = true;
  const old = b.records[n - 1];
  b.records[n - 1] = {
    best: Math.min(old?.best ?? Infinity, elapsed),
    star: !!old?.star || star,
  };
  const reward =
    old && b.returnTo === n + 1 && target?.n === n + 1 && target.n <= b.unlocked
      ? recovery(b, target).reward
      : payout(n);
  b.coins += reward;
  b.unlocked = Math.min(200, b.records.length + 1);
  b.current = b.returnTo || Math.min(n + 1, b.unlocked);
  return reward;
}
export const patrolNames = ["Columns", "Rows", "Diagonal", "Corners"];
export function sights(p, t) {
  const { rows: r, cols: c } = p;
  const lines = [];
  for (let j = 0; j < p.staff; j++) {
    const kind = p.kinds[j],
      phase = (p.offsets[j] + t * (j % 2 ? -1 : 1) + 24) % 12;
    const sweep = phase < 6 ? phase : 11 - phase;
    const cells = [];
    for (let i = 0; i < c * r; i++) {
      const [x, y] = address(p, i);
      if (
        [
          x === (phase + p.offsets[j]) % c,
          y === Math.round((sweep * (r - 1)) / 5),
          (x + y + phase) % c === 0,
          Math.abs(x - (phase < 6 ? 0 : c - 1)) +
            Math.abs(y - Math.round((sweep * (r - 1)) / 5)) <
            3,
        ][kind]
      )
        cells.push(i);
    }
    lines.push({ kind, cells });
  }
  return lines;
}
export function trail(p, a, b) {
  const [x, y] = address(p, a),
    [u, v] = address(p, b);
  if (a === b || (x !== u && y !== v) || b < 0 || b >= p.cols * p.rows)
    return [];
  const d = Math.abs(x - u) + Math.abs(y - v);
  return d === 1 ? [a, b] : d === 2 && !p.noThrow ? [a, (a + b) / 2, b] : [];
}
// Even perfect cover cannot beat this optimistic distance. Ignore blocks
// and patrols, so a warning never rules out a possible skill-assisted save.
export function tooFar(g, b) {
  const { p } = g;
  let from = b,
    left = p.limit - g.turn - 1;
  const stride = p.noThrow ? 1 : 2;
  for (let i = g.stop; i <= p.stops.length; i++) {
    const end = p.stops[i] ?? p.goal;
    const [x, y] = address(p, from),
      [u, v] = address(p, end);
    left -=
      Math.ceil(Math.abs(x - u) / stride) + Math.ceil(Math.abs(y - v) / stride);
    from = end;
  }
  return left < 0;
}
export function risk(g, path, delta = 0) {
  const { p } = g;
  for (const { kind, cells } of p.patrol[(g.turn + delta) % 12]) {
    if (g.effects[kind % 2] > delta) continue;
    const seen = path.find(
      (i) => cells.includes(i) && !(g.effects[2] > delta && i !== path.at(-1)),
    );
    if (seen !== undefined) return { seen, kind };
  }
}
export function begin(p, ranks) {
  if (!qualified(p, ranks)) return null;
  return {
    p,
    ranks,
    mode: "ready",
    turn: 0,
    holder: p.start,
    focus: p.start,
    stop: 0,
    effects: [0, 0, 0],
    cool: [0, 0, 0],
    uses: [0, 0, 0],
    time: p.seconds * 1000,
  };
}
export function use(g, k) {
  if (!g || !["ready", "play"].includes(g.mode) || !g.ranks[k] || g.cool[k])
    return false;
  const duration = durationFor(k, g.ranks[k]);
  // A second distraction replaces cover, never stacks with it.
  g.effects.fill(0);
  g.effects[k] = duration;
  // End the alternating-ability loop. Even a fresh teammate needs two
  // exposed beats before taking over. The original kid rests one more.
  for (let j = 0; j < 3; j++)
    g.cool[j] = Math.max(g.cool[j], duration + quietBeats);
  g.cool[k] = duration + quietBeats + 1;
  g.uses[k]++;
  g.mode = "play";
  return true;
}
export function legal(g, b) {
  const { p } = g;
  if (b === g.holder) return "";
  const path = trail(p, g.holder, b);
  if (!path.length)
    return p.noThrow
      ? "Short passes only"
      : "Move one or two desks in a straight line";
  if (path.some((i) => p.blocks.includes(i)))
    return "A closed desk blocks this route";
  if (b === p.goal && g.stop < p.stops.length)
    return "Visit " + coord(p, p.stops[g.stop]) + " first";
  if (
    p.gate &&
    !g.stop &&
    b === p.stops[0] &&
    (!qualified(p, g.ranks) || !g.effects[p.gate.kid])
  )
    return "Use " + kids[p.gate.kid].title + " before landing here";
  return "";
}
// A turn resolves against the current sight lines. The next patrol cannot catch a stationary note.
export function step(g, b) {
  if (!g || !["ready", "play"].includes(g.mode)) return false;
  const error = legal(g, b);
  if (error) return false;
  const hit = risk(g, trail(g.p, g.holder, b));
  if (hit) {
    g.mode = "loss";
    g.reason =
      patrolNames[hit.kind] +
      " caught the note at " +
      coord(g.p, hit.seen) +
      ". Wait a beat or use cover.";
    return true;
  }
  g.turn++;
  g.holder = g.focus = b;
  g.mode = "play";
  if (b === g.p.stops[g.stop]) g.stop++;
  for (const a of [g.effects, g.cool])
    for (let i = 0; i < 3; i++) a[i] = Math.max(0, a[i] - 1);
  if (b === g.p.goal) g.mode = "win";
  else if (g.turn >= g.p.limit) {
    g.mode = "loss";
    g.reason = g.p.noThrow
      ? "No beats left. Use cover to make short passes without waiting."
      : "No beats left. Throw across clear desks or use cover to avoid waiting.";
  }
  return true;
}
export function tick(g, dt) {
  if (g.mode !== "play") return;
  g.time = Math.max(0, g.time - dt);
  if (!g.time) {
    g.mode = "loss";
    g.reason =
      "The bell rang. Plan before your first move, then follow the gold desk.";
  }
}
