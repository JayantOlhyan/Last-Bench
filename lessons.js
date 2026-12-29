import { sights, coord, kids } from "./campaign.js";
export const themes = [
  "Lunch duty",
  "The missing tiffin",
  "Rainy recess",
  "Library whispers",
  "Paper planes",
  "Class photo",
  "The chalk trail",
  "Quiz relay",
  "The seating plan",
  "Lost and found",
  "The final over",
  "Monsoon mail",
  "The science fair",
  "Debate club",
  "Exam patrol",
  "The picnic list",
  "The autograph book",
  "Last rehearsal",
  "The farewell card",
  "One last note",
];
const goals = [
  "Window seat",
  "Silent relay",
  "Backtrack",
  "Two corners",
  "No shortcuts",
  "Crossfire",
  "Switch sides",
  "Double back",
  "Narrow escape",
  "Bell rush",
];
export function dimensions(n) {
  return n <= 20
    ? [4, 3, 1]
    : n <= 40
      ? [5, 4, 1]
      : n <= 60
        ? [6, 5, 2]
        : n <= 85
          ? [6, 6, 2]
          : n <= 110
            ? [8, 6, 2]
            : n <= 135
              ? [8, 8, 2]
              : n <= 160
                ? [9, 9, 3]
                : n <= 180
                  ? [10, 9, 3]
                  : [10, 10, 4];
}
export function inflate(p) {
  p.patrol = Array.from({ length: 12 }, (_, i) => sights(p, i));
  p.title = themes[Math.floor((p.n - 1) / 10)] + " · " + goals[(p.n - 1) % 10];
  p.route = p.stops
    .concat(p.goal)
    .map((i) => coord(p, i))
    .join(" → ");
  p.brief =
    (p.noThrow ? "Pass only. " : "") +
    p.route +
    (p.gate
      ? " · " +
        kids[p.gate.kid].title +
        " " +
        p.gate.rank +
        " at " +
        coord(p, p.stops[0])
      : "");
  return p;
}
// One intercepted punchline at the end of each ten-level chapter.
export const notes = [
  "Ma’am took the first wicket. It was her own class.",
  "Found the tiffin. The parathas are still missing.",
  "The rain stopped. The puddle under my desk didn’t.",
  "Please return this note in fourteen days.",
  "Flight 7B has landed in the dustbin.",
  "Everyone smiled. Even the attendance register.",
  "Follow the chalk arrows. Ignore the one pointing at Sir.",
  "Team Blue got full marks for passing.",
  "We’re sitting alphabetically. Please change your name to Aaditya.",
  "Found one lost sock. Still looking for the shoe.",
  "Six off the last ball! Please send the ball back.",
  "Your note arrived by boat. It’s a little damp.",
  "The volcano works. Send tissues.",
  "I object! Also, what are we debating?",
  "That wasn’t a cheat sheet. It was my lunch order.",
  "Bring a spoon. Dev has packed an entire watermelon.",
  "Ma’am signed twice. The second one says ‘See me’.",
  "The curtain is stuck. Start clapping anyway.",
  "Leave a little room. Even the last bench wants to sign.",
  "Best class I ever taught.",
];
