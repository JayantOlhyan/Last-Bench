import { launch, engine } from "./qa-browser.js";
import assert from "node:assert/strict";
const browser = await launch();
try {
  for (const touch of engine === "firefox" ? [false] : [false, true]) {
    const p = await browser.newPage({
      hasTouch: touch,
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:5178");
    await p.waitForSelector("article button");
    if (touch) await p.tap("article button:first-child");
    else await p.keyboard.press("Enter");
    await p.waitForSelector(".seat.watch", { timeout: 8000 });
    const key = (k) => p.keyboard.press(k);
    const hit = (s, k) => (touch ? p.tap(s) : key(k));
    const pick = async (i, ...keys) => {
      if (touch) await p.locator(".seat").nth(i).tap();
      else for (const k of keys) await key(k);
    };
    const wait = (s) => p.waitForSelector(s, { timeout: 6000 });
    const button = (i) => "nav button:nth-child(" + i + ")";
    await pick(11, "ArrowRight");
    await hit(button(1), "Space");
    await wait('h1:has-text("Caught")');
    await hit("article button:first-child", "r");
    await pick(9, "ArrowLeft");
    await hit(button(3), "q");
    await wait(".seat.watch:nth-child(10)");
    await hit("#pause", "Escape");
    await wait('h1:has-text("Paused")');
    await hit("article button:first-child", "Escape");
    await pick(11, "ArrowRight", "ArrowRight");
    await hit(button(1), "Space");
    await wait("nav button:first-child:enabled");
    await pick(5, "ArrowUp", "ArrowUp");
    await hit(button(2), "t");
    await wait("nav button:first-child:enabled");
    await pick(2, "ArrowUp");
    await hit(button(1), "Space");
    await wait('h1:has-text("Meera got")');
    console.log(
      touch ? "Touch" : "Keyboard",
      await p.locator("article").innerText(),
    );
    await hit("article button:first-child", "Enter");
    await wait(".goal:nth-child(1)");
    for (const [width, height] of touch
      ? [
          [320, 568],
          [568, 320],
          [390, 844],
          [844, 390],
          [412, 915],
          [915, 412],
          [768, 1024],
        ]
      : [
          [1440, 900],
          [2560, 1080],
        ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(400);
      if (await p.locator("#modal").isVisible())
        await p.tap("article button:first-child");
      const dims = await p.evaluate(() => {
        const rect = (s) =>
          Array.from(document.querySelectorAll(s), (e) =>
            e.getBoundingClientRect(),
          );
        const desks = rect(".seat"),
          buttons = rect("nav button");
        const field = rect("section")[0];
        const badge = rect("#nl-badge-frame")[0];
        if (
          badge &&
          buttons.some((b) => b.bottom > badge.top && b.right > badge.left)
        )
          throw Error("Host badge overlaps the action tray");
        for (const [i, d] of desks.entries()) {
          if (
            d.left < field.left ||
            d.right > field.right ||
            d.top < field.top ||
            d.bottom > field.bottom
          )
            throw Error("clipped desk " + i);
          for (const other of desks.slice(i + 1)) {
            if (
              d.right > other.left &&
              d.left < other.right &&
              d.bottom > other.top &&
              d.top < other.bottom
            )
              throw Error("overlapping desks " + i);
          }
        }
        return [
          desks[0].width,
          desks[0].height,
          desks[3].top - desks[0].bottom,
          Math.min(...buttons.map((b) => b.height)),
          Math.max(...buttons.map((b) => b.bottom)),
          document.body.scrollWidth,
        ];
      });
      console.log(width, dims);
      assert(
        dims[0] >= 44 &&
          dims[1] >= 44 &&
          dims[2] >= 0 &&
          dims[3] >= 48 &&
          dims[4] <= height &&
          dims[5] <= width,
      );
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
