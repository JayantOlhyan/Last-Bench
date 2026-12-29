// Build-time puzzle authoring. Search for playable patrol phases, not random runtime boards.
import { inflate, dimensions } from "./lessons.js";
import { trail } from "./campaign.js";
import { writeFileSync } from "node:fs";
function solve(p) {
  const { cols: c, start, goal, stops, blocks, patrol } = p;
  // Search by patrol phase and ordered stop. Store parents instead of copying paths.
  const size = p.rows * c,
    total = size * 12 * (stops.length + 1);
  const parent = new Int32Array(total).fill(-2),
    queue = new Int32Array(total);
  const moves = Array.from({ length: size }, (_, a) =>
    [-2 * c, -c, 2, -2, 1, -1, c, 2 * c, 0].flatMap((d) => {
      const b = a + d,
        line = trail(p, a, b);
      if (d && (!line.length || line.some((i) => blocks.includes(i))))
        return [];
      return [{ b, line }];
    }),
  );
  const watches = patrol.map((lines) => new Set(lines.flatMap((l) => l.cells)));
  const safe = watches.map((w) =>
    moves.map((m) =>
      m.filter(({ line }) => !line.some((i) => w.has(i))).map((x) => x.b),
    ),
  );
  let tail = 1;
  queue[0] = start;
  parent[start] = -1;
  for (let head = 0; head < tail; head++) {
    const id = queue[head],
      a = id % size,
      phase = Math.floor(id / size) % 12,
      k = Math.floor(id / (size * 12));
    if (a === goal) {
      const path = [];
      for (let i = id; parent[i] !== -1; i = parent[i]) path.push(i % size);
      return path.reverse();
    }
    for (const b of safe[phase][a]) {
      if (b === goal && k < stops.length) continue;
      const next =
        ((k + Number(b === stops[k])) * 12 + ((phase + 1) % 12)) * size + b;
      if (parent[next] !== -2) continue;
      parent[next] = id;
      queue[tail++] = next;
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
  const target = Math.round(5 + (n - 5) * 0.231);
  const noThrow = [1, 4].includes(pattern);
  const stopCount = Math.min(
    6,
    1 + Math.floor((n - 1) / 45) + Number([3, 7, 9].includes(pattern)),
  );
  const gate =
    n >= 8 && (n % 4 === 0 || (n % 10 === 6 && n % 4 === 2))
      ? { kid: Math.floor(n / 4) % 3, rank: n < 50 ? 1 : n < 120 ? 2 : 3 }
      : null;
  // Alternate deterministic seeds for forced routes and high shortcut outliers.
  const alternate = [
    14, 19, 28, 39, 60, 63, 69, 70, 116, 119, 149, 190, 194,
  ].includes(n);
  let seed =
    593 * n + (alternate ? 97 : 0) + ([163, 180].includes(n) ? 113 : 0);
  const rand = (m) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed * m) / 2 ** 32);
  };
  for (let attempt = 0; ; attempt++) {
    if (attempt > 8000) throw Error("No route " + n);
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
    const stops = Array.from(
      {
        length:
          attempt < 160
            ? stopCount
            : Math.min(6, Math.max(1, stopCount + (attempt % 5) - 2)),
      },
      (_, k) =>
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
    let lastDesk = start,
      minimum = 0;
    for (const dest of [...stops, goal]) {
      const stride = noThrow ? 1 : 2;
      minimum +=
        Math.ceil(Math.abs((lastDesk % cols) - (dest % cols)) / stride) +
        Math.ceil(
          Math.abs(Math.floor(lastDesk / cols) - Math.floor(dest / cols)) /
            stride,
        );
      lastDesk = dest;
    }
    const margin = n < 21 ? 2 : 3;
    if (
      minimum > target + margin ||
      minimum < Math.max(3, Math.floor(target * (attempt < 160 ? 0.72 : 0.55)))
    )
      continue;
    const p = inflate({ ...data }),
      path = solve(p);
    if (
      !path ||
      path.length < Math.max(4, Math.floor(rows * 0.8)) ||
      Math.abs(path.length - target) > margin ||
      (specs.at(-1)?.n === n - 1 &&
        Math.abs(path.length - specs.at(-1).par) > 5) ||
      path.length > minimum * (attempt < 160 ? 1.38 : 1.5)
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
    if (longest > 2 || waits > path.length * 0.32) continue;
    const par = path.length;
    // Decrease the available time for each shortest-route beat across the campaign.
    // Allow a detour on long routes without giving short boards more slack than play.
    const limit =
      par + Math.min(Math.ceil(par * 0.66), 5 + Math.floor(par / 12));
    const seconds = Number(((par + 1) * (5.6 - n * 0.0061)).toFixed(3));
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
