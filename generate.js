// Build-time puzzle authoring. Search for playable patrol phases, not random runtime boards.
import { inflate, dimensions } from "./lessons.js";
import { trail } from "./campaign.js";
import { writeFileSync } from "node:fs";
function solve(p) {
  const { cols: c, start, goal, stops, blocks, patrol } = p;
  const q = [[start, 0, []]],
    seen = new Set();
  const watches = patrol.map((lines) => new Set(lines.flatMap((l) => l.cells)));
  for (let h = 0; h < q.length; h++) {
    const [a, k, path] = q[h],
      t = path.length % 12,
      id = (k * 12 + t) * 100 + a;
    if (seen.has(id)) continue;
    seen.add(id);
    if (a === goal) return path;
    for (const d of [-2 * c, -c, 2, -2, 1, -1, c, 2 * c, 0]) {
      const b = a + d;
      if (b === goal && k < stops.length) continue;
      const line = trail(p, a, b);
      if (
        d &&
        (!line.length ||
          line.some((i) => blocks.includes(i) || watches[t].has(i)))
      )
        continue;
      q.push([b, k + Number(b === stops[k]), [...path, b]]);
    }
  }
}
const specs = [],
  paths = [],
  used = new Set();
for (const n of process.argv[2] === "pilot"
  ? [...Array.from({ length: 16 }, (_, i) => i + 5), 200]
  : Array.from({ length: 196 }, (_, i) => i + 5)) {
  const [rows, cols, staff] = dimensions(n),
    size = rows * cols;
  const pattern = (n - 1) % 10;
  const noThrow = [1, 4].includes(pattern);
  const stopCount = Math.min(
    6,
    1 + Math.floor((n - 1) / 45) + Number([3, 7, 9].includes(pattern)),
  );
  const gate =
    n >= 8 && (n % 4 === 0 || (n % 10 === 6 && n % 4 === 2))
      ? { kid: Math.floor(n / 4) % 3, rank: n < 50 ? 1 : n < 120 ? 2 : 3 }
      : null;
  let seed = 593 * n;
  const rand = (m) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed * m) / 2 ** 32);
  };
  for (let attempt = 0; ; attempt++) {
    if (attempt > 1600) throw Error("No route " + n);
    const start = size - cols + rand(cols),
      goal = pattern === 0 ? cols - 1 : rand(cols);
    const pool = Array.from({ length: size }, (_, i) => i).filter(
      (i) => i !== start && i !== goal,
    );
    function take(fn) {
      const opts = pool.filter(fn);
      const i = opts.length ? opts[rand(opts.length)] : pool[rand(pool.length)];
      pool.splice(pool.indexOf(i), 1);
      return i;
    }
    const stops = Array.from({ length: stopCount }, (_, k) =>
      take((i) => {
        const x = i % cols,
          y = Math.floor(i / cols);
        if ([3, 6, 7].includes(pattern)) return x === (k % 2 ? 0 : cols - 1);
        if (pattern === 2 || pattern === 9)
          return k % 2 ? y === rows - 1 : y === 1;
        return y > 0 && y < rows - 1;
      }),
    );
    const blocks = Array.from(
      {
        length:
          Math.floor(
            size * (pattern === 8 ? 0.14 : pattern === 4 ? 0.08 : 0.04),
          ) + Number(pattern === 8),
      },
      () => take(() => true),
    );
    const kinds = Array.from(
      { length: staff },
      (_, i) =>
        (i + (n <= 6 ? 0 : Math.floor(n / 2) + Math.floor(attempt / 8))) % 4,
    );
    if (gate && gate.kid !== 2 && !kinds.some((k) => k % 2 === gate.kid))
      kinds[0] = (kinds[0] + 1) % 4;
    const offsets = kinds.map(() => rand(12));
    const sig = JSON.stringify([
      size,
      start,
      goal,
      stops,
      blocks,
      kinds,
      noThrow,
    ]);
    if (used.has(sig)) continue;
    const data = {
      n,
      rows,
      cols,
      staff,
      start,
      goal,
      stops,
      blocks,
      noThrow,
      kinds,
      offsets,
      gate,
    };
    const p = inflate({ ...data }),
      path = solve(p);
    if (
      !path ||
      path.length < Math.max(4, Math.floor(rows * 0.8)) ||
      path.length > rows * 5 + 8
    )
      continue;
    let waits = 0,
      streak = 0,
      longest = 0,
      last = start;
    for (const dest of path) {
      if (last === dest) {
        waits++;
        longest = Math.max(longest, ++streak);
      } else streak = 0;
      last = dest;
    }
    if (longest > 2 || waits > path.length * 0.4) continue;
    const par = path.length;
    // Decrease the available time for each shortest-route beat across the campaign.
    const limit = par + Math.ceil(5 - n / 55);
    const seconds = Number(((par + 1) * (5.6 - n * 0.011)).toFixed(3));
    specs.push({ ...data, par, limit, seconds });
    paths.push(path);
    used.add(sig);
    break;
  }
}
writeFileSync("boards.json", JSON.stringify(specs));
writeFileSync("solutions.json", JSON.stringify(paths));
console.log(
  specs.length,
  "levels",
  Math.max(...paths.map((a) => a.length)),
  "longest route",
);
