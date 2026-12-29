import { periods } from "./periods.js";
import { names } from "./rules.js";
import { icon } from "./icons.js";

export function practice(g, touch) {
  if (g.flight) return { text: "The note is moving. Watch where it lands." };
  if (g.phase === "turn")
    return { text: "Wait for the eyes to move away from Meera." };
  const step = g.phase === "look" ? 0 : g.count + 1;
  const [target, key, label, keys] =
    [
      [9, "hand", "Raise hand", "Q"],
      [11, "pass", "Pass", "Space"],
      [5, "throw", "Throw", "T"],
      [2, "pass", "Pass", "Space"],
    ][step] ?? [];
  if (target == null) return { text: "Delivered!" };
  const pupil = names[target];
  const arrows =
    (g.focus % 3 > target % 3 ? "←" : "→").repeat(
      Math.abs((g.focus % 3) - (target % 3)),
    ) +
    (g.focus > target ? "↑" : "↓").repeat(
      Math.abs(Math.floor(g.focus / 3) - Math.floor(target / 3)),
    );
  let text;
  if (g.focus !== target) {
    const prompt = touch ? "Tap " + pupil : arrows + " Select " + pupil;
    text =
      step === 3
        ? "Your turn. Get the note to Meera ★."
        : prompt +
          [" to draw Ma’am away.", " beside you.", " two desks ahead."][step];
  } else
    text =
      (touch ? "Tap " + label : "Press " + keys + " · " + label) +
      [" to answer the quiz.", " one desk.", " over one desk.", " to finish."][
        step
      ];
  return { target, key, step, text };
}
export function timetable(day) {
  return periods.map((p, i) => {
    const r = day.records[i];
    return [
      `<b>${i + 1} · ${p.title}</b><small>${i > day.unlocked ? "Locked · Finish period " + i : r ? (r.star ? "★ " : "✓ ") + r.best.toFixed(1) + "s · " + p.par + " moves for ★" : p.brief}</small>`,
      i > day.unlocked,
    ];
  });
}
export function recap(day) {
  return (
    "<ol>" +
    periods
      .map(
        (p, i) =>
          "<li>" +
          p.title +
          "<b>" +
          (day.records[i]?.star ? "★" : "✓") +
          " " +
          (day.records[i]?.best ?? 0).toFixed(1) +
          "s</b></li>",
      )
      .join("") +
    "</ol>"
  );
}
export const titleArt = icon("throw") + "<span>Last</span> Bench";
export const filmMarkup =
  '<video muted playsinline preload="none" poster="/first-bell.jpg" aria-label="A secret note travels from the last bench to Meera"></video><p class="caption" aria-live="polite">Meera needs your note before the bell.</p>';
export function playFilm(article) {
  const v = article.querySelector("video"),
    caption = article.querySelector(".caption"),
    toggle = article.querySelector("button");
  const frames = [
    [0, "Meera needs your note before the bell."],
    [2.5, "Select Rohan. Raise his hand."],
    [4.85, "Wait for the eyes to turn away."],
    [6.45, "Pass one desk to Aarav."],
    [8.1, "Throw two desks to Arjun."],
    [10, "Pass to Meera before Ma’am turns."],
  ];
  const fallback = () => {
    if (!v.isConnected) return;
    caption.textContent =
      "Raise Rohan’s hand. Wait for the eyes to turn away. Pass one desk, throw two, then pass to Meera.";
    toggle.textContent = "Try video again";
  };
  v.onended = () => {
    toggle.textContent = "Replay";
    caption.textContent = "Ready? Try the same moves with no clock.";
  };
  v.ontimeupdate = () => {
    if (!v.ended && !v.error)
      caption.textContent = frames
        .filter(([at]) => v.currentTime * 2 >= at)
        .at(-1)[1];
  };
  v.onerror = fallback;
  v.onpause = () => {
    if (!v.ended && !v.error) toggle.textContent = "Resume film";
  };
  const play = () => {
    if (!v.src || v.error) v.src = "/how-to-play.mp4";
    v.defaultPlaybackRate = v.playbackRate = 0.5;
    v.play()
      .then(() => (toggle.textContent = "Pause film"))
      .catch((error) => {
        if (error.name === "AbortError" && !v.error) {
          if (v.paused) toggle.textContent = "Resume film";
          return;
        }
        fallback();
      });
  };
  toggle.onclick = () => {
    if (v.paused) play();
    else v.pause();
  };
  play();
}
