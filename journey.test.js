import { launch } from "./qa-browser.js";
import assert from "node:assert/strict";
const b = await launch();
const url = process.env.GAME_URL || "http://127.0.0.1:5178/";
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8500);
  const view = (v) => p.waitForSelector('main[data-view="' + v + '"]');
  const click = (label) =>
    p.getByRole("button", { name: label, exact: false }).first().tap();
  const seat = (i) => p.locator(".seat").nth(i).tap();
  const action = (k) => p.locator('button[data-action="' + k + '"]').tap();
  // Sample the actual landing each animation frame during short patrol windows.
  const hold = (i) =>
    p.waitForFunction(
      (index) =>
        document
          .querySelectorAll(".seat")
          [index]?.ariaLabel?.includes("holds note"),
      i,
    );
  const go = async (i, k) => {
    await seat(i);
    await action(k);
    await hold(i);
  };
  const draw = async (i) => {
    await seat(i);
    await action("hand");
    await p.waitForSelector(".seat.watch:nth-child(" + (i + 1) + ")");
  };
  const shot = async (file) => {
    if (!process.env.CAPTURE) return;
    await p.waitForTimeout(400);
    await p.screenshot({ path: "design/" + file + ".jpg", quality: 91 });
  };
  await p.goto(url);
  await view("home");
  await shot("welcome");
  await click("Timetable");
  await view("levels");
  assert.equal(await p.locator("article button:disabled").count(), 3);
  await click("Home");
  await click("Watch setup");
  await p.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.2,
  );
  await shot("film");
  await click("Pause film");
  await click("Resume film");
  await p.evaluate(() => (document.querySelector("video").currentTime = 6.05));
  await click("Replay");
  await p.waitForFunction(() => !document.querySelector("video").paused);
  await click("Skip to practice");
  await p.waitForSelector("main.training");
  await shot("practice");
  await action("pass");
  await p.waitForSelector('[role=status]:has-text("Try again")');
  await draw(9);
  await p.waitForTimeout(4300);
  assert.equal(await p.locator("time").innerText(), "∞");
  await go(11, "pass");
  await go(5, "throw");
  await go(2, "pass");
  await view("win");
  await click("Practise again");
  await p.tap("#skipPractice");
  await p.waitForSelector("main:not(.training)");
  console.log(
    "First visit, film playback, replay, safe practice, practice replay and skip passed",
  );
  await draw(9);
  await go(11, "pass");
  await go(5, "throw");
  await go(2, "pass");
  await view("win");
  await p.reload();
  await view("home");
  await click("Continue · Keep it low");
  assert(await p.locator("[data-action=throw]").isDisabled());
  await draw(11);
  for (const i of [9, 6, 3, 0]) await go(i, "pass");
  await view("win");
  await click("Next · The library key");
  await draw(9);
  await go(4, "throw");
  await go(5, "pass");
  await go(2, "pass");
  await view("win");
  await click("Next · Before lunch");
  await go(11, "pass");
  await go(8, "pass");
  await go(2, "throw");
  await go(1, "pass");
  await seat(11);
  await action("pen");
  await p.waitForSelector(".seat.watch:nth-child(12)");
  await go(0, "pass");
  await view("win");
  await click("Day recap");
  await view("recap");
  await shot("recap");
  assert.match(await p.locator("article").innerText(), /4 \/ 4 route stars/);
  await click("Choose a period");
  await shot("timetable");
  assert.equal(await p.locator("article button:disabled").count(), 0);
  await click("The first note");
  await seat(11);
  await action("pass");
  await view("loss");
  assert.match(await p.locator("article").innerText(), /Keep the note still/);
  await click("Retry");
  await hold(10);
  await p.reload();
  await view("home");
  await click("Day recap");
  await view("recap");
  await click("Play again");
  await hold(10);
  assert.deepEqual(errors, []);
  console.log(
    "Four wins, reload continuation, all stars, timetable, retry, recap and replay passed",
  );
  await p.close();
  const d = await b.newPage({ viewport: { width: 1366, height: 768 } });
  await d.goto(url);
  await d.waitForSelector("main[data-view=home]");
  if (process.env.CAPTURE) {
    await d.waitForTimeout(600);
    await d.screenshot({ path: "design/start.jpg", quality: 90 });
  }
  const keys = async (...list) => {
    for (const k of list) await d.keyboard.press(k);
  };
  await keys("Tab", "Enter");
  await d.waitForSelector("main.training");
  await keys("ArrowLeft", "q");
  await d.waitForSelector(".seat.watch:nth-child(10)");
  for (const [i, list] of [
    [11, ["d", "d", "Space"]],
    [5, ["w", "w", "t"]],
    [2, ["w", "Space"]],
  ]) {
    await keys(...list);
    await d.waitForSelector(
      ".seat:nth-child(" + (i + 1) + ')[aria-label*="holds note"]',
      { timeout: 5000 },
    );
  }
  await d.waitForSelector("main[data-view=win]");
  await keys("Enter", "Escape");
  await d.waitForSelector("main[data-view=pause]");
  await keys("Tab", "Tab", "Enter");
  await d.waitForSelector("video");
  await keys("Escape");
  await d.waitForSelector("main[data-view=pause]");
  await keys("Escape");
  await d.waitForSelector("main:not(.training) #pause");
  await d.close();
  console.log("Keyboard practice, help and resume passed");
  const q = await b.newPage({
    viewport: { width: 568, height: 320 },
    hasTouch: true,
  });
  await q.route("**/how-to-play.mp4", (r) => r.abort());
  await q.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("denied");
      },
    }),
  );
  await q.goto(url);
  await q.getByText(/Watch setup/).tap();
  await q.waitForSelector('button:has-text("Try video again")', {
    timeout: 6000,
  });
  await q.getByText("Play now").tap();
  await q.tap("#pause");
  assert.match(await q.locator("article").innerText(), /only for this session/);
  console.log("Blocked storage and video fallback passed");
} finally {
  await b.close();
}
