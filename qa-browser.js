import { chromium, firefox, webkit } from "playwright";
export const engine = process.env.ENGINE || "chrome";
export async function launch() {
  const browser = await { chrome: chromium, firefox, webkit }[engine].launch(
    engine === "chrome"
      ? { channel: "chrome" }
      : engine === "firefox"
        ? { headless: false, timeout: 45000 }
        : {},
  );
  console.log(engine, browser.version());
  return browser;
}
