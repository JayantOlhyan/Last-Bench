# Last Bench

Get a folded note to Meera before the bell. Ma’am watches the striped desks and remembers each distraction. A classmate can raise a hand to answer the TeacherSathi quiz, but try it twice and Ma’am will watch the neighbours too.

[Play Last Bench](https://last-bench-jayant.netlify.app/)

Start immediately or watch the 12-second silent setup and try untimed practice. The timetable unlocks a passes-only round, a library key handoff and a two-stop finale. Progress resumes at the start of a period in the same browser. Finish in the target number of transfers to earn a route star. Stars are optional.

Use arrows or WASD to select a classmate. Space passes one desk, T throws two, Q raises a hand, C coughs and P drops a pen. H selects the holder. Press Escape for pause, sound and gentle mode. On touchscreens, tap a desk and choose an illustrated action.

## Run locally

Use Node.js 22.12 or newer with npm and a WebGL 2 browser.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

Run `npm test` for the simulation tests and `npm run build` for the static site in `dist/`. With Chrome installed and the local server running, `npm run check` and `node edges.js` exercise keyboard, touch and viewport behaviour. Run `node journey.test.js` for the film, practice, full day and fallback paths.

The game uses Three.js and locally bundled Plus Jakarta Sans. Their licence notices are included under public/. Best times stay in the browser.
