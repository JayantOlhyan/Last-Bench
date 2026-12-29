# Last Bench

Get a folded note to Meera before the bell. Ma’am watches the striped desks and remembers each distraction. A classmate can raise a hand to answer the TeacherSathi quiz, but try it twice and Ma’am will watch the neighbours too.

[Play Last Bench](https://last-bench-jayant.netlify.app/)

Start immediately or watch the 12-second silent setup and try untimed practice. The first four real-time notes lead to a 200-level class map. Progress resumes at the start of a period in the same browser. Finish in the target number of transfers to earn a route star. Stars are optional.

Use arrows or WASD to select a classmate. Space passes one desk, T throws two, Q raises a hand, C coughs and P drops a pen. H selects the holder. Press Escape for pause, sound and gentle mode. On touchscreens, tap a desk and choose an illustrated action.

## After lunch

From level 5, deliver to each gold desk in order. Stripes mark danger now. Dashes forecast the next patrol. Each landing or Wait (F) advances one beat. The bell starts on your first action. Use Note (H), Target (G) and Overview (Z) to navigate. Select a desk in the overview to zoom back in.

Choose two classmates. Aarav (P) distracts column and diagonal patrols, Zoya (C) distracts row and corner patrols, and Isha (Q) shields the sender and middle desk. After cover ends, allow two uncovered beats for a teammate or three for the same kid. New purchases of ranks 2 and 3 open at levels 31 and 91. Previously bought ranks stay available. Some deliveries require active cover at the first stop.

Every successful replay earns coins again. A blocked level shows the shortfall, replay payout and number of wins needed. Returning directly to the previous level from a blocked delivery can earn up to double the regular reward to cover the missing coins. Stationery is cosmetic. There is no real money. Progress, coins and squad stay in local browser storage.

## Run locally

Use Node.js 22.12 or newer with npm and a WebGL 2 browser.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

Run `npm test` for the simulation tests and `npm run build` for the static site in `dist/`. With Chrome installed and the local server running, `npm run check` and `node edges.js` exercise keyboard, touch and viewport behaviour. Run `node journey.test.js` for the film, practice, full day and fallback paths.

The game uses Three.js and locally bundled Plus Jakarta Sans. Their licence notices are included under public/. Best times stay in the browser.


For the campaign browser checks, serve the build with `npx vite preview --host 127.0.0.1 --port 4178` and run `npm run campaign`. Set GAME_URL to test another preview. The browser tests use isolated profiles and seeded saves to reach late boards. Run `node c-layout.js` with the development server for the 100-desk viewport matrix.

The first four boards use periods.js. The other 196 fixed layouts come from deterministic rules and a path search in generate.js. Run `node generate.js` to reproduce boards.json and solutions.json. The game loads only the boards. Tests replay the reference routes with the normal rules.

Run `npm run balance -- --check` for deterministic timing, route, squad and spending checks across all 200 deliveries. Use `npm run balance -- balance.json --check` to save the measurements. Route counts include waits and stop at one billion. The skill search samples promising moves and does not prove optimal play.
