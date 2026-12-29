import { launch } from "./qa-browser.js";
import assert from "node:assert/strict";
const b = await launch();
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7000);
  await p.addInitScript(() => {
    localStorage.setItem(
      "lastbench.day.1",
      JSON.stringify({
        records: [5, 5, 44, 5].map((best) => ({ best })),
        current: 3,
        started: true,
      }),
    );
    localStorage.setItem(
      "lastbench.class.2",
      JSON.stringify({
        current: 200,
        records: Array(199).fill({ best: 5 }),
        coins: 100,
        ranks: [3, 3, 3],
        squad: [1, 2],
      }),
    );
  });
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5178/");
  const tap = (name) =>
    p.locator("#camp").getByRole("button", { name }).first().tap();
  await p.getByText("Continue · Level 200").tap();
  await tap("Play level 200");
  await p.waitForSelector(".tile");
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [2560, 1080],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(440);
    if (await p.locator("#camp article").isVisible()) await tap("Resume");
    await p.waitForTimeout(150);
    const stats = await p.evaluate(() => {
      const bound = (e) => e.getBoundingClientRect();
      const controls = [
        ...document.querySelectorAll(".arena button:not(.tile)"),
      ].map(bound);
      const tiles = [...document.querySelectorAll(".tile")].map(bound);
      const clipped = controls.filter(
        (r) =>
          r.left < 0 ||
          r.bottom > innerHeight ||
          r.top < 0 ||
          r.right > innerWidth ||
          r.height < 44 ||
          r.width < 44,
      );
      return [
        clipped.length,
        tiles.length,
        tiles[0].width,
        tiles[0].height,
        controls.map((c) => [c.width, c.height]),
      ];
    });
    console.log(width, height, stats.slice(0, 4));
    if (stats[0]) console.log(stats[4]);
    assert(
      stats[0] === 0 && stats[1] === 100 && stats[2] >= 44 && stats[3] >= 44,
    );
    await tap("Target");
    await tap("Note");
  }
  await tap("Pause");
  await tap("Home");
  await p.waitForSelector("main[data-view=home]");
  await p.getByText("Class map", { exact: false }).first().tap();
  await tap("← 10");
  await tap("Home");
  await p.getByText("Timetable", { exact: true }).first().tap();
  await p.getByText("The first note", { exact: false }).first().tap();
  await p.waitForSelector('main[data-view=""]');
  await p.tap(".seat:nth-child(12)");
  await p.tap("nav button:first-child");
  await p.waitForSelector("main[data-view=loss]");
  assert.deepEqual(errors, []);
  console.log("Returned from 100 seats to original room and triggered catch.");
} finally {
  await b.close();
}
