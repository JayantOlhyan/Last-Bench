import { launch } from "./qa-browser.js";
import assert from "node:assert/strict";
const browser = await launch();
try {
  const p = await browser.newPage({
    viewport: { width: 568, height: 320 },
    hasTouch: true,
  });
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5178");
  await p.locator("article button").first().click();
  await p.waitForSelector(".seat.watch");
  let minGap = Infinity;
  for (const height of [320, 338, 345, 346, 348, 350, 352, 360, 375]) {
    await p.setViewportSize({ width: 568, height });
    await p.waitForTimeout(200);
    const gap = await p.evaluate(() => {
      const desks = [...document.querySelectorAll(".seat")].map((d) =>
        d.getBoundingClientRect(),
      );
      return Math.min(...desks.slice(3).map((d, i) => d.top - desks[i].bottom));
    });
    minGap = Math.min(gap, minGap);
    console.log(height, gap);
  }
  assert(minGap >= 0);
  await p.setViewportSize({ width: 568, height: 320 });
  await p.waitForTimeout(200);
  const seat = (i) => p.tap(".seat:nth-child(" + i + ")");
  const action = (i) => p.tap("nav button:nth-child(" + i + ")");
  await seat(10);
  await action(3);
  await p.waitForSelector(".seat.watch:nth-child(10)");
  for (const [target, button] of [
    [12, 1],
    [6, 2],
    [3, 1],
  ]) {
    await seat(target);
    await action(button);
    await p.waitForSelector(
      ".seat:nth-child(" + target + ')[aria-label*="holds note"]',
      { timeout: 4000 },
    );
  }
  await p.waitForSelector('h1:has-text("Meera got")', { timeout: 3000 });
  console.log("568x320 touch route complete");
} finally {
  await browser.close();
}
