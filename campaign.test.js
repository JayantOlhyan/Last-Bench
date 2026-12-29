import test from "node:test";
import assert from "node:assert/strict";
import boards from "./boards.json" with { type: "json" };
import paths from "./solutions.json" with { type: "json" };
import { inflate } from "./lessons.js";
import {
  begin,
  step,
  tick,
  use,
  settle,
  loadBook,
  saveBook,
  skills,
  buy,
  missing,
  recovery,
  training,
  payout,
  paper,
  equip,
  legal,
  tooFar,
} from "./campaign.js";
import { start, advance, act } from "./rules.js";
const day = {
  records: Array.from({ length: 4 }, () => ({ best: 3.5, star: true })),
  current: 3,
};
const fresh = () => loadBook(day, { getItem: () => null });
function finish(p, path, ranks) {
  const g = begin(p, ranks);
  assert(g);
  for (const b of path) {
    if (p.gate && g.stop === 0 && b === p.stops[0]) {
      assert(legal(g, b));
      assert(use(g, p.gate.kid));
    }
    assert(!tooFar(g, b));
    assert(step(g, b), p.n + " " + g.reason);
    tick(g, 2300);
  }
  assert.equal(g.mode, "win", p.n + " " + g.reason);
  assert.equal(g.turn, p.par);
  return g;
}
test("First four legacy routes still win", () => {
  for (const [i, route] of [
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
  ].entries()) {
    const g = start(i);
    for (const [focus, k] of route) {
      g.focus = focus;
      act(g, k);
      advance(g, g.flight?.duration ?? 600);
    }
    assert.equal(g.mode, "win");
  }
});
test("Each board, decreasing clock allowance, active gates and minimal squad", () => {
  let prev = Infinity,
    checks = 0;
  for (const [idx, data] of boards.entries()) {
    const p = inflate({ ...data }),
      r = [0, 0, 0];
    assert(p.seconds / (p.par + 1) < prev);
    prev = p.seconds / (p.par + 1);
    if (p.gate) {
      checks++;
      const { kid, rank } = p.gate;
      r[kid] = rank - 1;
      assert.equal(begin(p, r), null);
      r[kid] = rank;
    }
    finish(p, paths[idx], r);
  }
  console.log(boards.length, "routes,", checks, "negative gates");
});
test("Save migration, wrong spend, previous wins, re-entry and reload", () => {
  const b = fresh();
  assert.equal(b.coins, 40);
  assert.equal(b.unlocked, 5);
  for (const [idx, d] of boards.entries()) {
    const p = inflate({ ...d });
    if (p.n !== b.unlocked) break;
    if (p.gate) {
      const { kid, rank } = p.gate;
      if (b.ranks[kid] < rank) {
        if (p.n === 8) {
          assert(buy(b, 0));
          assert(paper(b, 1));
          assert(paper(b, 2));
        }
        if (missing(b, p) > b.coins) {
          const prev = inflate({ ...boards[idx - 1] });
          b.returnTo = p.n;
          if (prev.gate) equip(b, prev.gate.kid);
          const wins = Math.ceil((missing(b, p) - b.coins) / payout(prev.n));
          assert(wins <= 3);
          for (let j = 0; j < wins; j++) {
            const r = finish(prev, paths[idx - 1], skills(b));
            assert.equal(settle(b, r, prev.n, 15, false), payout(prev.n));
            assert.equal(settle(b, r, prev.n, 15, false), 0);
            assert.equal(b.current, p.n);
          }
          b.returnTo = 0;
        }
        while (b.ranks[kid] < rank) assert(buy(b, kid));
      }
      equip(b, kid);
    }
    const g = finish(p, paths[idx], skills(b));
    const before = b.coins;
    assert.equal(settle(b, { mode: "loss" }, p.n, 10, false), 0);
    assert.equal(settle(b, g, p.n, 12, true), payout(p.n));
    let value;
    const storage = { setItem: (_, v) => (value = v), getItem: () => value };
    saveBook(b, storage);
    const reloaded = loadBook(day, storage);
    assert.equal(reloaded.coins, before + payout(p.n));
    assert.deepEqual(reloaded, b);
  }
});
test("All gates recover even after emptying the wallet", () => {
  let maximum = 0;
  for (const [idx, d] of boards.entries()) {
    if (!d.gate) continue;
    const prev = inflate({ ...boards[idx - 1] });
    assert(!prev.gate);
    const b = fresh();
    b.records = Array.from({ length: d.n - 1 }, () => ({
      best: 20,
      star: false,
    }));
    b.unlocked = b.current = b.returnTo = d.n;
    b.coins = 0;
    const needed = recovery(b, d).wins;
    maximum = Math.max(maximum, needed);
    assert(needed <= 2);
    for (let j = 0; j < needed; j++) {
      const g = finish(prev, paths[idx - 1], skills(b));
      const { reward } = recovery(b, d);
      assert(reward >= payout(prev.n) && reward <= 2 * payout(prev.n));
      assert.equal(settle(b, g, prev.n, 10, false, d), reward);
      assert.equal(settle(b, g, prev.n, 10, false, d), 0);
      assert.equal(b.current, d.n);
    }
    for (let i = 0; i < d.gate.rank; i++) assert(buy(b, d.gate.kid));
    finish(inflate({ ...d }), paths[idx], skills(b));
  }
  console.log("Maximum previous wins even from zero ranks and coins", maximum);
});
test("Old boards pay each new win exactly once, never practice or a timeout", () => {
  const b = fresh();
  for (const n of [1, 1, 2, 3, 4]) {
    const g = { mode: "win" };
    assert.equal(settle(b, g, n, 5, true), 10);
    assert.equal(settle(b, g, n, 5, true), 0);
  }
  assert.equal(settle(b, { mode: "win", practice: true }, 1, 5, true), 0);
  assert.equal(settle(b, { mode: "loss" }, 1, 5, true), 0);
  assert.equal(b.coins, 90);
});
test("Skills have different windows, capped ranks and recharging. Optional boards become safer.", () => {
  const b = fresh();
  b.coins = 500;
  b.unlocked = 200;
  for (let k = 0; k < 3; k++) {
    for (let r = 1; r <= 3; r++) {
      assert(buy(b, k));
      const g = begin(inflate({ ...boards[5] }), skills(b));
      assert(use(g, k));
      assert(!use(g, k));
      assert.equal(g.effects[k], r + Number(k !== 2));
      const rest = g.cool[k];
      for (let i = 0; i < rest; i++) {
        assert(!use(g, k));
        step(g, g.holder);
      }
      assert(use(g, k));
    }
    assert(!buy(b, k));
  }
  assert.deepEqual(b.squad, [1, 2]);
  for (const k of [0, 1, 2]) {
    let helped = 0;
    for (const p of boards.filter((x) => !x.gate)) {
      for (const delta of [-1, 1, -p.cols]) {
        const a = begin(inflate({ ...p }), [0, 0, 0]),
          b = begin(a.p, [1, 1, 1]);
        use(b, k);
        step(a, p.start + delta);
        step(b, p.start + delta);
        if (a.mode === "loss" && b.mode === "play") helped++;
      }
    }
    assert(helped > 0);
    console.log(kidsForTest(k), helped, "extra safe openings");
  }
});
function kidsForTest(i) {
  return ["Pen", "Sneeze", "Lookout"][i];
}
test("All 200 board numbers, unique routes and clock curve", () => {
  assert.equal(boards.length, 196);
  const distinct = new Set();
  let prev = Infinity;
  for (const [i, b] of [...periods, ...boards].entries()) {
    const pressure = b.seconds / (b.par + 1);
    assert(pressure < prev);
    prev = pressure;
    if (i < 4) continue;
    assert(Math.abs(b.par - (i === 4 ? periods[3] : boards[i - 5]).par) <= 5);
    assert.equal(i + 1, b.n);
    assert.equal(b.rows * b.cols <= 100, true);
    const key = JSON.stringify([
      b.cols,
      b.rows,
      b.start,
      b.goal,
      b.blocks,
      b.stops,
      b.noThrow,
      b.kinds,
      b.offsets,
    ]);
    assert(!distinct.has(key));
    distinct.add(key);
    let last = b.start,
      streak = 0;
    for (const step of paths[i - 4]) {
      streak = last === step ? streak + 1 : 0;
      last = step;
      assert(streak <= 2);
    }
  }
});
import { periods, readDay } from "./periods.js";
test("A 44-second historic third period stays unlocked and cannot mint coins on reload", () => {
  const legacy = readDay({
    getItem: () =>
      JSON.stringify({
        records: [5, 5, 44, 15].map((best) => ({ best, star: true })),
        current: 3,
      }),
  });
  const s = { getItem: () => null };
  const b = loadBook(legacy, s);
  assert.equal(b.current, 5);
  assert.equal(b.records[2].best, 44);
  assert.equal(b.coins, 40);
  buy(b, 1);
  s.setItem = (_, v) => (s.getItem = () => v);
  saveBook(b, s);
  assert.equal(loadBook(legacy, s).coins, 22);
});
test("Timeout, advice, closed desks, premature delivery and ordered stops", () => {
  const p = inflate({ ...boards.at(-1) });
  const g = begin(p, [3, 3, 3]);
  assert.match(legal(g, p.goal), /Visit|straight line/);
  assert(step(g, g.holder));
  tick(g, g.time);
  assert.equal(g.mode, "loss");
  assert(!step(g, g.holder));
  const x = begin(p, [3, 3, 3]);
  x.holder = p.blocks[0] + p.cols;
  assert.match(legal(x, p.blocks[0]), /closed/);
  assert(!step(x, p.blocks[0]));
});
test("Two equipped abilities cannot turn off every patrol together", () => {
  const p = inflate({ ...boards.at(-1) }),
    g = begin(p, [3, 3, 3]);
  assert(use(g, 0));
  for (let i = 0; i < 6; i++) {
    assert(!use(g, 1));
    assert(step(g, g.holder));
  }
  assert(use(g, 1));
  assert.deepEqual(g.effects, [0, 4, 0]);
  assert(!use(g, 0));
});

test("Training milestones apply to purchases, never to owned ranks", () => {
  const b = fresh();
  b.coins = 500;
  for (let i = 0; i < 3; i++) {
    b.unlocked = training[i];
    assert(buy(b, 0));
    const balance = b.coins;
    assert(!buy(b, 0));
    assert.equal(b.coins, balance);
  }
  const restored = loadBook(day, { getItem: () => JSON.stringify(b) });
  assert.equal(restored.unlocked, 5);
  assert.equal(skills(restored)[0], 3);
  assert(use(begin(inflate({ ...boards[0] }), skills(restored)), 0));
});
test("A recovery supplement cannot pay twice, exceed the gap or follow a normal replay", () => {
  const b = fresh(),
    target = boards[3];
  b.records = Array(7).fill({ best: 5, star: false });
  b.unlocked = b.current = b.returnTo = 8;
  b.coins = 0;
  assert.equal(recovery(b, target).reward, 18);
  const win = { mode: "win" };
  assert.equal(settle(b, win, 7, 5, false, target), 18);
  assert.equal(settle(b, win, 7, 5, false, target), 0);
  assert.equal(settle(b, { mode: "win" }, 7, 5, false, target), 10);
  b.returnTo = 0;
  b.coins = 0;
  assert.equal(settle(b, { mode: "win" }, 7, 5, false, target), 10);
});
