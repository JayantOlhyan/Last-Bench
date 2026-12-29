export const names = [
  "Tara",
  "Kabir",
  "Meera",
  "Dev",
  "Isha",
  "Arjun",
  "Anya",
  "Sid",
  "Zoya",
  "Rohan",
  "You",
  "Aarav",
];
export const quiz = [
  ["7 × 8 = ?", 56],
  ["12² = ?", 144],
  ["81 ÷ 9 = ?", 9],
  ["15 + 27 = ?", 42],
];
export const id = (i) => "ABC"[i % 3] + (1 + Math.floor(i / 3));
export const lane = (c) => [c, c + 3, c + 6, c + 9];
export function start(level = 0) {
  const goal = level % 2 ? 0 : 2;
  return {
    level,
    goal,
    order: [goal, 1, 2 - goal, 1],
    step: 0,
    watch: lane(goal),
    phase: "look",
    left: 2000,
    time: 60000,
    holder: 10,
    focus: 10,
    count: 0,
    used: {},
    mode: "ready",
    question: 0,
  };
}
export function route(g) {
  const a = g.holder,
    b = g.focus,
    d = Math.abs(a - b);
  if (a === b || (a % 3 !== b % 3 && Math.floor(a / 3) !== Math.floor(b / 3)))
    return [];
  if (d === 1 || d === 3) return [a, b];
  if (d === 2 || d === 6) return [a, (a + b) / 2, b];
  return [];
}
export function warning(g) {
  if (g.phase === "turn" || g.mode === "called") return g.next;
  if (g.phase !== "turn" && g.left <= 600)
    return lane(g.order[(g.step + 1) % 4]);
  return [];
}
function check(g) {
  if (!g.flight) return;
  const seen = g.flight.path.find((i) => g.watch.includes(i));
  if (seen !== undefined) {
    g.seen = seen;
    g.message =
      "She saw the " +
      (g.flight.path.length === 3 ? "throw" : "pass") +
      " at " +
      id(seen) +
      ".";
    g.mode = "caught";
  }
}
export function act(g, key) {
  if (!["ready", "play"].includes(g.mode)) return;
  if (key === "pass" || key === "throw") {
    if (g.flight) return "Wait for the note.";
    const path = route(g);
    if (path.length !== (key === "pass" ? 2 : 3))
      return key === "pass"
        ? "Pick one desk across or forward/back."
        : "Pick two desks in a straight line.";
    const duration = key === "pass" ? 450 : 800;
    g.flight = { path, left: duration, duration };
    g.mode = "play";
    check(g);
    return;
  }
  if (g.phase !== "look") return "Wait for Ma’am to finish.";
  const source = g.focus,
    repeat = !!g.used[key];
  g.used[key] = true;
  g.trick = { key, source, repeat };
  g.next = lane(source % 3);
  if (repeat)
    for (const i of [source - 1, source + 1])
      if (Math.floor(i / 3) === Math.floor(source / 3)) g.next.push(i);
  if (key === "hand") {
    g.question = (g.answers || 0) % quiz.length;
    g.answers = (g.answers || 0) + 1;
  }
  const who =
    source === 10
      ? "Back bencher"
      : source === g.goal
        ? "Meera"
        : source === 2
          ? "Tara"
          : names[source];
  g.line =
    who +
    {
      hand: ", lovely! Now teach the chapter.",
      pen: ", is gravity still working?",
      cough: ", shall I mark your cough present?",
    }[key];
  g.mode = repeat ? "called" : "play";
  g.phase = "turn";
  g.left = 600;
}
// Split at every state boundary. Detection always precedes receipt and bell.
export function advance(g, ms) {
  while (ms > 0 && g.mode === "play") {
    const t = Math.min(ms, g.time, g.left, g.flight?.left ?? Infinity);
    g.time -= t;
    g.left -= t;
    ms -= t;
    if (g.flight) g.flight.left -= t;
    if (!g.left) {
      if (g.phase === "turn") {
        g.phase = "busy";
        g.watch = g.next;
        g.left = g.trick.repeat
          ? 4000
          : { hand: 4000, pen: 3000, cough: 2000 }[g.trick.key];
      } else {
        g.step = (g.step + 1) % 4;
        g.watch = lane(g.order[g.step]);
        g.phase = "look";
        g.left = 2000;
        if (g.trick?.key === "hand") g.question = g.answers % quiz.length;
        g.trick = null;
      }
    }
    check(g);
    if (g.mode === "caught") break;
    if (g.flight && !g.flight.left) {
      g.focus = g.holder = g.flight.path.at(-1);
      g.flight = null;
      g.count++;
      if (g.holder === g.goal) g.mode = "win";
    }
    if (!g.time && g.mode === "play") {
      g.mode = "loss";
      g.message = "The bell went. Meera’s still waiting.";
    }
  }
}
