import { launch } from "./qa-browser.js";
import assert from "node:assert/strict";
import boards from "./boards.json" with { type: "json" };
import paths from "./solutions.json" with { type: "json" };
import { kids } from "./campaign.js";
const b = await launch();
const url = process.env.GAME_URL || "http://127.0.0.1:4178/";
const errors = [];
try {
  for (const n of (process.env.LEVELS || "5,8,20,41,52,200")
    .split(",")
    .map(Number)) {
    const touch = n !== 5 && n !== 41;
    const [width, height] =
      n === 20 ? [568, 320] : touch ? [390, 844] : [1366, 768];
    const p = await b.newPage({ viewport: { width, height }, hasTouch: touch });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log("Error", e.message);
    });
    await p.addInitScript((n) => {
      if (localStorage.getItem("lastbench.day.1")) return;
      localStorage.setItem(
        "lastbench.day.1",
        JSON.stringify({
          records: Array(4).fill({ best: 5 }),
          current: 3,
          started: true,
        }),
      );
      if (n !== 5)
        localStorage.setItem(
          "lastbench.class.2",
          JSON.stringify({
            current: n,
            records: Array(n - 1).fill({ best: 5 }),
            coins: n === 8 ? 70 : n === 52 ? 0 : 300,
            ranks: n === 8 || n === 52 ? [0, 0, 0] : [3, 3, 3],
            squad: n === 8 || n === 52 ? [] : [1, 2],
          }),
        );
    }, n);
    const key = (k) => p.keyboard.press(k);
    const tap = (t) =>
      p
        .locator(t.startsWith("Continue") ? "main" : "#camp")
        .getByRole("button", { name: t })
        .first()
        .tap();
    const snap = async (f) => {
      if (process.env.CAPTURE) {
        await p.waitForTimeout(210);
        await p.screenshot({ path: "design/" + f + ".jpg", quality: 92 });
      }
    };
    const stored = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("lastbench.class.2")));
    await p.goto(url);
    await p.waitForSelector("main[data-view=home]");
    if (touch) await tap("Continue · Level " + n);
    else await key("Enter");
    const run = async (level) => {
      const def = boards[level - 5],
        path = paths[level - 5];
      await p.waitForSelector("#camp[data-page=play] .tile");
      assert.equal(await p.locator(".tile").count(), def.cols * def.rows);
      const dims = await p.locator(".tile").first().boundingBox();
      assert(dims.width >= 44 && dims.height >= 44);
      let prev = def.start,
        used = false;
      if (level === 200) {
        await tap("Overview");
        await snap("campaign-room");
        await tap("Zoom in");
        await snap("campaign-zoom");
        await p.evaluate(() => {
          window.intervals = [];
          let prior = performance.now();
          function sample(t) {
            window.intervals.push(t - prior);
            prior = t;
            requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        });
      }
      if (level === 20) {
        await snap("campaign-rail");
        await tap("Sneeze");
        assert(await p.locator('[data-k="2"]').isDisabled());
        await tap("Pause");
        await tap("Retry");
      }
      if (level === 5) {
        await key("Escape");
        await p.waitForSelector("#camp[data-page=pause]");
        await key("Escape");
      }
      for (const [i, dest] of path.entries()) {
        if (def.gate && dest === def.stops[0] && !used) {
          const skill = kids[def.gate.kid];
          if (touch) await tap(skill.title);
          else await key(skill.key);
          used = true;
        }
        if (dest === prev) {
          if (touch) await tap("Wait");
          else await key("f");
        } else {
          const d = dest - prev,
            vertical = Math.abs(d) >= def.cols,
            len = Math.abs(d) / (vertical ? def.cols : 1);
          if (touch) {
            await p.locator(".tile").nth(dest).tap();
            await p
              .locator(".moves button")
              .nth(len - 1)
              .tap();
          } else {
            for (let j = 0; j < len; j++)
              await key(
                vertical
                  ? d > 0
                    ? "ArrowDown"
                    : "ArrowUp"
                  : d > 0
                    ? "ArrowRight"
                    : "ArrowLeft",
              );
            await key(len === 1 ? "Space" : "t");
          }
        }
        await p
          .waitForFunction(
            ([i, dest]) =>
              document.querySelector("#camp[data-page=result]") ||
              (document
                .querySelector(".topline span")
                ?.textContent.startsWith(i + " beat") &&
                document
                  .querySelectorAll(".tile")
                  [dest]?.ariaLabel.includes("holds note")),
            [def.limit - i - 1, dest],
            { timeout: 5000 },
          )
          .catch(async (e) => {
            console.log(level, i, dest, await p.locator("#camp").innerText());
            throw e;
          });
        prev = dest;
      }
      await p.waitForSelector("#camp[data-page=result]");
      assert.match(
        await p.locator("#camp article").innerText(),
        /Delivered!|Last bell!/,
      );
      if (level === 200) {
        await snap("campaign-finish");
        const a = await p.evaluate(() =>
          window.intervals.slice(1).sort((a, b) => a - b),
        );
        console.log(
          "100 students",
          a.length,
          "frames",
          a.reduce((s, t) => s + t, 0) / 1000,
          "s",
          a[Math.floor(a.length * 0.95)],
          "ms p95",
          a.at(-1),
          "max",
        );
      }
      console.log(
        level,
        "won via",
        touch ? "touch" : "keyboard",
        path.length,
        "beats",
      );
    };
    if (n === 8) {
      await tap("Squad");
      await tap("Aarav");
      await tap("Stationery");
      await tap("Blue kite");
      await tap("Rose stamp");
      await tap("Squad");
      await snap("campaign-shop");
      await tap("Back to 8");
      assert.match(
        await p.locator("#camp article").innerText(),
        /Short 6 coins/,
      );
      await snap("campaign-recovery");
      await tap("Replay 7");
      await run(7);
      assert.equal((await stored()).coins, 22);
      await tap("Return to 8");
      await tap("Upgrade & equip");
      assert.equal((await stored()).coins, 4);
    }
    if (n === 52) {
      for (const [left, reward, total] of [
        [2, 40, 40],
        [1, 20, 60],
      ]) {
        assert.match(
          await p.locator("#camp article").innerText(),
          new RegExp("Win " + left + " × level 51"),
        );
        await tap("Replay 51 · +" + reward);
        await run(51);
        assert.equal((await stored()).coins, total);
        await tap("Return to 52");
      }
      await tap("Upgrade & equip");
      assert.equal((await stored()).coins, 10);
      assert.equal((await stored()).ranks[1], 2);
    }
    if (touch) await tap("Play level " + n);
    else await key("Enter");
    await run(n);
    const book = await stored();
    assert.equal(book.unlocked, Math.min(n + 1, 200));
    if (n === 8) {
      await tap("Map");
      await snap("campaign-map");
    }
    await p.reload();
    await p.waitForSelector("main[data-view=home]");
    assert.equal((await stored()).coins, book.coins);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
