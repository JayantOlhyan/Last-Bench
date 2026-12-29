// Deterministic, offline balance bench. All actions use the shipped rule engines.
import {
  begin,
  step,
  use,
  risk,
  trail,
  qualified,
  tick,
  loadBook,
  buy,
  paper,
  settle,
  payout,
  missing,
  equip,
  grades,
  skills,
} from "./campaign.js";
import { periods } from "./periods.js";
import { start, act, advance, route } from "./rules.js";
import { inflate } from "./lessons.js";
import boards from "./boards.json" with { type: "json" };
import paths from "./solutions.json" with { type: "json" };
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const rows = [];
const ratio = (a, b) => +(a / Math.max(1, b)).toFixed(4);
const builds = [];
for (let i = 0; i < 64; i++) {
  const r = [i % 4, (i >> 2) % 4, i >> 4];
  if (r.filter(Boolean).length <= 2) builds.push(r);
}
const base = (p) => [0, 1, 2].map((i) => (p.gate?.kid === i ? p.gate.rank : 0));
const fork = (g) => ({
  ...g,
  effects: g.effects.slice(),
  cool: g.cool.slice(),
  uses: g.uses.slice(),
});
function graph(p) {
  const size = p.rows * p.cols;
  const edges = Array.from({ length: size }, (_, a) =>
    [0, 1, -1, p.cols, -p.cols, 2, -2, 2 * p.cols, -2 * p.cols]
      .map((d) => a + d)
      .filter((b) => {
        const line = trail(p, a, b);
        return (
          b === a || (line.length && !line.some((i) => p.blocks.includes(i)))
        );
      }),
  );
  const targets = [...p.stops, p.goal],
    dist = [];
  for (let k = targets.length - 1; k >= 0; k--) {
    const q = [targets[k]],
      d = Array(size).fill(999);
    d[q[0]] = dist[k + 1]?.[q[0]] ?? 0;
    for (let i = 0; i < q.length; i++)
      for (const b of edges[q[i]])
        if (d[b] === 999 && b !== p.goal) {
          d[b] = 1 + d[q[i]];
          q.push(b);
        }
    dist[k] = d;
  }
  return { edges, dist };
}
// Exact route counts (capped) under a policy that uses only mandatory cover on arrival.
function explore(p, edges, dist) {
  const memo = new Map();
  function children(g) {
    const out = [];
    for (const b of edges[g.holder]) {
      const v = fork(g);
      if (p.gate && !g.stop && b === p.stops[0]) assert(use(v, p.gate.kid));
      if (!risk(v, trail(p, g.holder, b)) && step(v, b)) out.push(v);
    }
    return out;
  }
  function count(g) {
    if (g.mode === "win") return 1;
    if (g.mode === "loss" || dist[g.stop][g.holder] + g.turn > p.limit)
      return 0;
    const id =
      ((g.turn * 8 + g.stop) * 100 + g.holder) * 5 +
      (g.effects[p.gate?.kid] || 0);
    if (memo.has(id)) return memo.get(id);
    let total = 0;
    for (const v of children(g)) total = Math.min(1e9, total + count(v));
    memo.set(id, total);
    return total;
  }
  const g = begin(p, base(p)),
    routes = count(g);
  const samples = [];
  for (let i = 0; i < 12; i++) {
    let v = g,
      seed = i + 101 * p.n;
    const sample = [];
    while (v.mode !== "win") {
      const safe = children(v),
        options = safe.filter((x) => count(x));
      assert(options.length);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const best = options.sort(
        (a, b) =>
          (dist[a.stop]?.[a.holder] ?? 0) - (dist[b.stop]?.[b.holder] ?? 0),
      );
      const next = i === 0 ? best[0] : best[seed % options.length];
      sample.push({
        b: next.holder,
        safe: safe.length,
        viable: options.length,
        skill: !!p.gate && v.stop === 0 && next.stop > 0,
      });
      v = next;
    }
    samples.push(sample);
  }
  const decisions = samples.flat();
  const times = [];
  for (const delay of [1.2, 2.45, 3.35]) {
    let won = 0;
    for (const sample of samples) {
      const x = begin(p, base(p));
      for (const m of sample) {
        if (x.mode === "play")
          tick(x, 1000 * (delay + 0.13 * (m.safe - 1) + (m.skill ? 0.55 : 0)));
        if (x.mode === "loss") break;
        if (m.skill) assert(use(x, p.gate.kid));
        assert(step(x, m.b));
      }
      won += Number(x.mode === "win");
    }
    times.push(won);
  }
  return {
    routes,
    trap: ratio(
      decisions.filter((m) => m.safe > m.viable).length,
      decisions.length,
    ),
    forced: ratio(
      decisions.filter((m) => m.viable === 1).length,
      decisions.length,
    ),
    ...speeds(times),
  };
}
const speeds = ([fast, medium, slow]) => ({ fast, medium, slow });
// Beam search is a lower bound on attainable shortcuts. Preserve the verified route as a fallback.
function probe(p, edges, dist, ranks) {
  const start = begin(p, ranks);
  if (!start) return null;
  let frontier = [start];
  for (let t = 0; t < p.par - 1; t++) {
    const seen = new Map();
    for (const g of frontier) {
      for (const b of edges[g.holder]) {
        const needsGate =
          p.gate && !g.stop && b === p.stops[0] && !g.effects[p.gate.kid];
        const path = trail(p, g.holder, b);
        const danger = !!risk(g, path);
        const options = needsGate ? [p.gate.kid] : danger ? [0, 1, 2] : [-1];
        for (const power of options) {
          if (power >= 0 && (!ranks[power] || g.cool[power])) continue;
          const v = fork(g);
          if (power >= 0 && !use(v, power)) continue;
          if (!step(v, b) || v.mode === "loss") continue;
          if (v.mode === "win") return v.turn;
          const left = dist[v.stop][b];
          if (v.turn + left >= p.par) continue;
          const key =
            (v.stop * 100 + b) * 4 + (v.effects.findIndex(Boolean) + 1);
          const score =
            left * 10 +
            v.cool.reduce((a, x) => a + x, 0) * 0.24 -
            v.effects.reduce((a, x) => a + x, 0) * 0.5;
          if (!seen.has(key) || seen.get(key).score > score)
            seen.set(key, { score, v });
        }
      }
    }
    frontier = Array.from(seen.values())
      .sort((a, b) => a.score - b.score)
      .slice(0, 12)
      .map((x) => x.v);
    if (!frontier.length) break;
  }
  return p.par;
}
function spam(p, ranks, edges) {
  const g = begin(p, ranks);
  if (!g) return null;
  let on = 0,
    longest = 0,
    run = 0,
    hits = 0,
    blocked = 0;
  const naked = begin(p, ranks);
  for (let t = 0; t < Math.min(p.limit, 24); t++) {
    if (!g.effects.some(Boolean))
      for (let k = 0; k < 3; k++) if (use(g, k)) break;
    if (g.effects.some(Boolean)) {
      on++;
      longest = Math.max(longest, ++run);
    } else run = 0;
    naked.turn = t;
    for (const b of edges[g.holder]) {
      const line = trail(p, g.holder, b);
      if (risk(naked, line)) {
        hits++;
        if (!risk(g, line)) blocked++;
      }
    }
    step(g, g.holder);
  }
  return { uptime: ratio(on, g.turn), longest, shield: ratio(blocked, hits) };
}
function tactical(p) {
  const { edges, dist } = graph(p),
    minimum = dist[0][p.start];
  const result = explore(p, edges, dist);
  const buildsRow = {};
  let best = p.par,
    streak = 0,
    shield = 0;
  for (const ranks of builds) {
    if (!qualified(p, ranks)) {
      assert.equal(begin(p, ranks), null);
      continue;
    }
    const beats = probe(p, edges, dist, ranks);
    const s = spam(p, ranks, edges);
    buildsRow[ranks.join("")] = { beats, ...s };
    best = Math.min(beats, best);
    streak = Math.max(streak, s.longest);
    shield = Math.max(shield, s.shield);
  }
  const paid = p.gate
    ? grades.slice(0, p.gate.rank).reduce((a, b) => a + b)
    : 0;
  let rebuild = 0;
  if (p.gate) {
    const empty = loadBook(
      { records: [], current: 0 },
      { getItem: () => null },
    );
    const n = p.n - 1;
    empty.records = Array.from({ length: n }, () => ({ best: 15 }));
    empty.unlocked = empty.returnTo = p.n;
    const prev = boards[n - 5];
    while (empty.coins < paid) {
      const r = begin(prev, [0, 0, 0]);
      for (const b of paths[n - 5]) assert(step(r, b));
      assert.equal(r.mode, "win");
      assert(settle(empty, r, n, 12, false, p) >= payout(n));
      assert(++rebuild < 10);
    }
  }
  const row = {
    n: p.n,
    par: p.par,
    limit: p.limit,
    seconds: p.seconds,
    minimum,
    best,
    streak,
    shield,
    waits: paths[p.n - 5].filter((b, i, a) => b === (a[i - 1] ?? p.start))
      .length,
    ...result,
    gate: p.gate ? base(p).join("") : "",
    rebuild,
    builds: buildsRow,
  };
  return row;
}
const openers = [
  [
    [9, "hand"],
    [11, "pass"],
    [5, "throw"],
    [2, "pass"],
  ],
  [
    [11, "hand"],
    [9, "pass"],
    [6, "pass"],
    [3, "pass"],
    [0, "pass"],
  ],
  [
    [9, "hand"],
    [4, "throw"],
    [5, "pass"],
    [2, "pass"],
  ],
  [
    [11, "pass"],
    [8, "pass"],
    [2, "throw"],
    [1, "pass"],
    [11, "pen"],
    [0, "pass"],
  ],
];
function timed(i) {
  const p = periods[i],
    wins = [0, 0, 0],
    alts = new Set();
  for (const [j, delay] of [350, 850, 1450].entries()) {
    for (let k = 0; k < 12; k++) {
      const g = start(i);
      for (const [b, key] of openers[i]) {
        if (g.mode === "play") advance(g, delay + (k - 5.5) * 19);
        g.focus = b;
        if (act(g, key)) break;
        advance(g, g.flight?.duration ?? 600);
      }
      if (g.mode === "win") wins[j]++;
    }
    // Enumerate independent transfers within one extra move following each possible opening lure.
    for (const move of ["hand", "cough", "pen", "none"])
      for (const a of [9, 10, 11]) {
        const g = start(i);
        g.focus = a;
        if (move !== "none") {
          act(g, move);
          advance(g, 600);
        }
        function walk(x, path) {
          if (x.mode === "win") {
            alts.add(path.join("."));
            return;
          }
          if (path.length > p.par) return;
          for (let b = 0; b < 12; b++) {
            const y = { ...x, focus: b };
            const line = route(y);
            if (!line.length) continue;
            if (y.mode === "play") advance(y, delay);
            if (act(y, line.length === 3 ? "throw" : "pass")) continue;
            advance(y, y.flight?.duration ?? 0);
            if (["win", "play"].includes(y.mode)) walk(y, [...path, b]);
          }
        }
        walk(g, []);
      }
  }
  return {
    n: i + 1,
    par: p.par,
    seconds: p.seconds,
    routes: alts.size,
    ...speeds(wins),
  };
}
for (let i = 0; i < 4; i++) rows.push(timed(i));
for (const board of boards) rows.push(tactical(inflate(board)));
function journey(type) {
  const b = loadBook({ current: 0, records: [] }, { getItem: () => null });
  function win(n) {
    let g;
    if (n < 5) {
      g = start(n - 1);
      for (const [i, a] of openers[n - 1]) {
        g.focus = i;
        act(g, a);
        advance(g, g.flight?.duration ?? 600);
      }
    } else {
      const p = boards[n - 5];
      if (p.gate) equip(b, p.gate.kid);
      g = begin(p, skills(b));
      for (const dest of paths[n - 5]) {
        if (p.gate && !g.stop && dest === p.stops[0]) use(g, p.gate.kid);
        assert(step(g, dest));
      }
    }
    assert.equal(g.mode, "win");
    assert(settle(b, g, n, 12, false, boards[b.returnTo - 5]) >= payout(n));
    assert.equal(settle(b, g, n, 12, false), 0);
  }
  for (const row of rows) {
    const n = row.n,
      p = boards[n - 5];
    const before = b.coins;
    if (type === "wrong" && n === 8) {
      buy(b, 0);
      paper(b, 1);
      paper(b, 2);
    }
    if (type === "cosmetics" || type === "spend")
      for (const j of [1, 2, 3]) paper(b, j);
    if (type === "spend") for (const j of [0, 1, 2]) while (buy(b, j)) {}
    const spent = before - b.coins;
    const cost = missing(b, p);
    let repeats = 0;
    while (b.coins < cost) {
      if (++repeats > 10) throw Error("grind " + n);
      b.returnTo = n;
      win(n - 1);
      b.returnTo = 0;
    }
    if (cost)
      while (b.ranks[p.gate.kid] < p.gate.rank) assert(buy(b, p.gate.kid));
    win(n);
    row[type] = {
      before,
      spent,
      cost,
      repeats,
      coins: b.coins,
      ranks: b.ranks.join(""),
    };
  }
}
for (const type of ["focus", "wrong", "cosmetics", "spend"]) journey(type);
if (process.argv.includes("--check")) {
  assert.equal(rows.length, 200);
  for (const [i, row] of rows.entries()) {
    const label = "Level " + row.n;
    assert.equal(row.n, i + 1);
    assert(
      row.routes >= 2 && row.slow > 0 && row.medium === 12 && row.fast === 12,
      label,
    );
    assert.equal(row.focus.repeats, 0, label);
    for (const plan of ["wrong", "cosmetics", "spend"])
      assert(row[plan].repeats <= 1, label);
    if (i < 4) continue;
    assert(Math.abs(row.par - rows[i - 1].par) <= 5, label);
    assert(row.streak <= 4 && row.rebuild <= 2, label);
  }
  assert(rows.slice(4).filter((row) => row.best <= 0.7 * row.par).length <= 10);
}
const file = process.argv.slice(2).find((arg) => arg !== "--check");
if (file || !process.argv.includes("--check"))
  writeFileSync(file || "balance.json", JSON.stringify(rows));
console.log("Audited", rows.length);
