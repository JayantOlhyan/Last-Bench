import test from "node:test";
import assert from "node:assert/strict";
import { act, advance, start, warning } from "./rules.js";
test("opening, middle interception and invalid input", () => {
  const g = start();
  act(g, "throw");
  assert.equal(g.mode, "ready");
  g.focus = 11;
  act(g, "pass");
  assert.equal(g.seen, 11);
  const h = start();
  h.holder = 9;
  h.focus = 11;
  h.watch = [10];
  act(h, "throw");
  assert.equal(h.seen, 10);
});
for (const fps of [30, 60])
  test("quiz route " + fps, () => {
    const g = start();
    g.focus = 9;
    act(g, "hand");
    const tick = (t) => {
      for (let i = 0; i < t * fps; i++) advance(g, 1000 / fps);
    };
    tick(1);
    for (const [i, k] of [
      [11, "pass"],
      [5, "throw"],
      [2, "pass"],
    ]) {
      g.focus = i;
      act(g, k);
      tick(1);
    }
    assert.equal(g.mode, "win");
  });
test("recognition across pupils and cooldown", () => {
  const g = start();
  g.focus = 9;
  act(g, "cough");
  advance(g, 600);
  act(g, "pen");
  assert(!g.used.pen);
  advance(g, 2000);
  g.focus = 4;
  act(g, "cough");
  assert.equal(g.mode, "called");
  assert.deepEqual(warning(g), [1, 4, 7, 10, 3, 5]);
});
test("bell tie and turn tie", () => {
  for (const left of [450, 451]) {
    const g = start();
    Object.assign(g, {
      time: 450,
      left,
      holder: 5,
      focus: 2,
      watch: [0],
      order: [0, 2],
    });
    act(g, "pass");
    advance(g, 500);
    assert.equal(g.mode, left === 450 ? "caught" : "win");
  }
});
test("timeout and restart clear memory", () => {
  const g = start();
  act(g, "pen");
  advance(g, 60000);
  assert.equal(g.mode, "loss");
  assert.deepEqual(start().used, {});
});
test("repeated answer freezes, then watches adjacent desks", () => {
  const g = start();
  g.focus = 9;
  act(g, "hand");
  advance(g, 4600);
  act(g, "hand");
  assert.match(g.line, /Rohan/);
  advance(g, 1000);
  assert.equal(g.time, 55400);
  g.mode = "play";
  advance(g, 600);
  assert.deepEqual(g.watch, [0, 3, 6, 9, 10]);
});
for (const [level, steps] of [
  [
    0,
    [
      [9, "hand"],
      [11, "pass"],
      [5, "throw"],
      [2, "pass"],
    ],
  ],
  [
    1,
    [
      [11, "hand"],
      [9, "pass"],
      [6, "pass"],
      [3, "pass"],
      [0, "pass"],
    ],
  ],
  [
    2,
    [
      [9, "hand"],
      [4, "throw"],
      [5, "pass"],
      [2, "pass"],
    ],
  ],
  [
    3,
    [
      [11, "pass"],
      [8, "pass"],
      [2, "throw"],
      [1, "pass"],
      [11, "pen"],
      [0, "pass"],
    ],
  ],
])
  test("period " + (level + 1) + " mastery path", () => {
    const g = start(level);
    for (const [i, k] of steps) {
      g.focus = i;
      assert.equal(act(g, k), undefined);
      advance(g, g.flight?.duration ?? 600);
    }
    assert.equal(g.mode, "win");
  });
test("period restrictions and practice clock", () => {
  const g = start(1);
  g.focus = 4;
  assert.match(act(g, "throw"), /Pass only/);
  const h = start(2);
  h.focus = 2;
  assert.match(act(h, "pass"), /Isha/);
  const a = start();
  a.practice = true;
  a.focus = 9;
  act(a, "hand");
  advance(a, 120000);
  assert.equal(a.time, 60000);
  assert.equal(a.phase, "busy");
});
