import { launch, engine } from "./qa-browser.js";
import assert from "node:assert/strict";
const browser = await launch();
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5178");
  await p.locator("article button").first().click();
  const tap = (s) => p.tap(s, { timeout: 7000 });
  const wait = (s) => p.waitForSelector(s, { timeout: 7000 });
  await wait(".seat");
  await tap("#pause");
  await wait('button:has-text("Gentle mode on")');
  await tap('button:has-text("Sound on")');
  await tap("article button:first-child");
  await tap(".seat:nth-child(10)");
  await tap("nav button:nth-child(3)");
  await wait("nav button:nth-child(3):enabled");
  await tap("nav button:nth-child(3)");
  await wait('h1:has-text("Rohan")');
  await tap("article button:first-child");
  await wait(".seat.watch:nth-child(10)");
  assert.equal(await p.locator(".seat.watch").count(), 5);
  await tap("#pause");
  await tap('button:has-text("Retry")');
  await tap(".seat:nth-child(12)");
  await tap("nav button:first-child");
  await wait('article button:has-text("Skip")');
  assert.equal(await p.locator(".scare").count(), 0);
  await tap("article button:first-child");
  await wait('h1:has-text("Caught")');
  await tap("article button:first-child");
  // Throw straight up from B4, rotate before it lands.
  await tap(".seat:nth-child(5)");
  await tap("nav button:nth-child(2)");
  await p.setViewportSize({ width: 844, height: 390 });
  await wait('h1:has-text("Paused")');
  assert(await p.locator("nav button:first-child").isDisabled());
  const clock = await p.locator("time").innerText();
  await p.waitForTimeout(1200);
  assert.equal(await p.locator("time").innerText(), clock);
  await tap("article button:first-child");
  await wait('.seat:nth-child(5)[aria-label*="holds note"]');
  console.log(
    "Repeated hand, adjacent watch, gentle mode, mute control, skip and mid-throw rotation passed.",
  );
} finally {
  await browser.close();
}
