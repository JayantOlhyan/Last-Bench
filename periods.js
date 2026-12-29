// A stop counts only when the paper lands there. Flying over it does not count.
export const periods = [
  {
    title: "The first note",
    subject: "Maths",
    goal: 2,
    seconds: 60,
    stops: [],
    par: 3,
    patrol: 2000,
    order: [2, 1, 0, 1],
    brief: "When Rohan answers, use the right aisle.",
    note: "You brought the bat, right? I only brought the ball.",
  },
  {
    title: "Keep it low",
    subject: "English",
    goal: 0,
    seconds: 50,
    stops: [],
    par: 4,
    patrol: 2000,
    order: [0, 1, 2, 1],
    noThrow: true,
    brief: "No throws. Use four short passes up the left.",
    note: "The bat’s in the library. It’s studying for the test.",
  },
  {
    title: "The library key",
    subject: "Science",
    goal: 2,
    seconds: 39,
    stops: [4],
    par: 3,
    patrol: 1750,
    order: [2, 0, 1, 0],
    brief: "Land on Isha’s desk for the key, then reach Meera.",
    note: "Isha found the key. Dev’s using the bat as a ruler.",
  },
  {
    title: "Before lunch",
    subject: "Games",
    goal: 0,
    seconds: 35,
    stops: [8, 1],
    par: 5,
    patrol: 1600,
    order: [0, 2, 1, 2],
    brief: "Collect the bat from Zoya, then Kabir’s ball. Finish left.",
    note: "Bat? Check. Ball? Check. Ma’am says she’s batting first.",
  },
];
const key = "lastbench.day.1";
export function readDay(storage) {
  let data;
  try {
    data = JSON.parse((storage ?? localStorage).getItem(key));
  } catch {}
  const records = periods.map((p, i) => {
    const r = data?.records?.[i];
    // The original third period allowed 45 seconds. Its historic times still count.
    const maximum = i === 2 ? 45 : p.seconds;
    return Number.isFinite(r?.best) && r.best > 0 && r.best <= maximum
      ? { best: r.best, star: r.star === true }
      : null;
  });
  const first = records.findIndex((r) => !r);
  const unlocked = first < 0 ? periods.length - 1 : first;
  const current = Number.isInteger(data?.current)
    ? Math.max(0, Math.min(unlocked, data.current))
    : unlocked;
  return { records, current, unlocked, started: data?.started === true };
}
export function saveDay(day) {
  try {
    localStorage.setItem(key, JSON.stringify(day));
    return true;
  } catch {
    return false;
  }
}
export function complete(day, g) {
  const p = periods[g.level],
    r = day.records[g.level];
  const elapsed = (p.seconds * 1000 - g.time) / 1000;
  day.records[g.level] = {
    best: Math.min(elapsed, r?.best ?? Infinity),
    star: !!r?.star || g.count <= p.par,
  };
  day.unlocked = Math.max(
    day.unlocked,
    Math.min(g.level + 1, periods.length - 1),
  );
  day.current = Math.min(g.level + 1, day.unlocked);
  day.started = true;
  return saveDay(day);
}
