import { classroomUI } from "./class-ui.js";
import { loadBook, saveBook, settle } from "./campaign.js";
import { periods, readDay, saveDay, complete } from "./periods.js";
import {
  practice,
  timetable,
  recap,
  titleArt,
  filmMarkup,
  playFilm,
} from "./journey.js";
import { cue, hush } from "./sounds.js";
import { icon } from "./icons.js";
import inverseLogo from "./brand/logo-horizontal-on-dark.png";
import { room } from "./room.js";
import {
  act,
  start,
  advance,
  route,
  names,
  warning,
  id,
  quiz,
} from "./rules.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("#modal"),
  teacherLink = $("#teacher-link"),
  nav = $("nav"),
  status = $("[role=status]");
const actions = [
  ["pass", "Pass", "Space"],
  ["throw", "Throw", "T"],
  ["hand", "Raise hand", "Q"],
  ["cough", "Cough", "C"],
  ["pen", "Drop pen", "P"],
];
$("strong").insertAdjacentHTML("afterbegin", icon("throw"));
$(".objective").insertAdjacentHTML("beforeend", icon("star"));
$(".timer").insertAdjacentHTML("afterbegin", icon("bell"));
$("#pause").innerHTML = icon("pause");
$("#note").innerHTML = icon("pass");
$("#holding").innerHTML = icon("pass") + "<b></b>";
$("#watching").innerHTML = icon("eye") + "<b></b>";
const day = readDay(),
  book = loadBook(day);
const campus = classroomUI(book, {
  scene: () => scene,
  gentle: () => gentle,
  muted: () => mute,
  sound,
  mute() {
    mute = !mute;
    if (mute) hush();
  },
  reduce() {
    gentle = !gentle;
  },
  leave(n) {
    campus.close();
    main.inert = false;
    menu = "home";
    lastView = "";
    resize();
    if (n) reset(n - 1);
  },
});
function campaign(n = book.current, map = false) {
  hush();
  paused = false;
  menu = "campaign";
  modal.hidden = true;
  main.inert = true;
  campus.show(n, map);
}
let menu = "home",
  storageOK = true,
  helpReturn = "home";
let g = start(day.current),
  scene,
  points,
  paused = false,
  until = 0,
  toast = "",
  expiry = 0,
  previous = performance.now(),
  lastView = "";
let gentle = matchMedia("(prefers-reduced-motion: reduce)").matches,
  mute = false;
main.classList.toggle("touch", navigator.maxTouchPoints > 0);
const name = (i) => (i === g.goal ? "Meera" : i === 2 ? "Tara" : names[i]);
function sound(kind) {
  if (!mute) cue(kind);
}
// Interface motion never gates actions or mutates the round clock.
function move(el, frames, duration = 185) {
  if (gentle || !el.animate) return;
  el.getAnimations()
    .filter((a) => a.id === "feedback")
    .forEach((a) => a.cancel());
  el.animate(frames, {
    duration,
    easing: "cubic-bezier(.22,.8,.24,1)",
    id: "feedback",
  });
}
function entrance() {
  move(
    $("canvas"),
    [
      { opacity: 0.55, transform: "scale(1.023)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    310,
  );
}
const buttons = actions.map(([key, label, hint]) => {
  const el = document.createElement("button");
  el.dataset.action = key;
  el.setAttribute("aria-keyshortcuts", hint);
  el.innerHTML =
    icon(key) +
    "<span>" +
    label +
    '<small></small></span><kbd aria-hidden="true">' +
    hint +
    "</kbd>";
  el.onclick = () => commit(key);
  nav.append(el);
  return el;
});
const seats = names.map((_, i) => {
  const b = document.createElement("button");
  b.className = "seat";
  b.tabIndex = -1;
  b.onclick = () => select(i);
  $("#seats").append(b);
  return b;
});
function resize() {
  if (menu === "campaign") {
    campus.layout();
    return;
  }
  points = scene.resize();
  points.forEach(([x, y, s, h], i) =>
    Object.assign(seats[i].style, {
      left: x + "px",
      top: y + "px",
      width: 2.14 * s + "px",
      height: h - 7 + "px",
    }),
  );
  render(true);
}
function select(i) {
  if (paused || !["play", "ready"].includes(g.mode)) return;
  if (g.focus !== i)
    move(seats[i], [
      { scale: ".95" },
      { scale: "1.045", offset: 0.45 },
      { scale: "1" },
    ]);
  g.focus = i;
  toast = "";
  main.focus();
  render();
}
function commit(k) {
  if (paused || menu) return;
  if (g.practice) {
    const step = practice(g, main.classList.contains("touch"));
    if (g.focus !== step.target || k !== step.key) {
      toast = "Try again · " + step.text;
      expiry = performance.now() + 1600;
      render();
      return;
    }
  }
  if (g.mode === "ready") previous = performance.now();
  toast = act(g, k) || "";
  const button = buttons.find((el) => el.dataset.action === k);
  if (button && !button.disabled)
    move(
      button,
      [
        { transform: "translateY(3px)" },
        { transform: "translateY(3px)", offset: 0.35 },
        { transform: "none" },
      ],
      175,
    );
  expiry = performance.now() + 1700;
  if (!toast && g.mode === "play") sound(k);
  main.focus();
  render();
}
function show(page) {
  hush();
  menu = page;
  paused = false;
  lastView = "";
  render(true);
}
function film(from) {
  helpReturn = from;
  show("film");
}
function leaveFilm() {
  if (helpReturn === "pause") {
    menu = "";
    pause();
  } else show("home");
}
function reset(level = g.level, practiceMode = false) {
  menu = "";
  if (!practiceMode) {
    book.current = level + 1;
    book.returnTo = 0;
    saveBook(book);
    day.started = true;
    day.current = level;
    storageOK = saveDay(day);
  }
  hush();
  g = start(level);
  g.practice = practiceMode;
  paused = false;
  toast = "";
  main.focus();
  render(true);
  entrance();
}
function pause() {
  if (menu === "campaign") return campus.pause();
  if (menu) {
    $("video")?.pause();
    return;
  }
  if (paused || ["win", "loss"].includes(g.mode)) return;
  hush();
  paused = true;
  render();
}
function resume() {
  paused = false;
  previous = performance.now();
  main.focus();
  render();
}
$("#pause").onclick = pause;
$("#skipPractice").onclick = () =>
  book.current > 4 ? campaign() : reset(day.current);

function skip() {
  if (g.mode === "called") g.mode = "play";
  if (g.mode === "caught") g.mode = "loss";
  main.focus();
  render();
}
function dialog(view) {
  $("video")?.pause();
  if (view !== "film") $("video")?.remove();
  modal.hidden = !view;
  for (const e of main.children) if (e !== modal) e.inert = !!view;
  main.dataset.view = view;
  if (!view)
    move($("canvas"), [
      { filter: "brightness(.78)" },
      { filter: "brightness(1)" },
    ]);
  main.classList.toggle(
    "scare",
    (view === "caught" || view === "called") && !gentle,
  );
  if (!view) {
    main.focus({ preventScroll: true });
    return;
  }
  const article = $("article");
  article.className = view === "win" && !gentle ? "unfold" : "";
  let title,
    copy = "",
    opts = [];
  const level = periods[g.level],
    last = g.level === periods.length - 1;
  const home = ["Home", () => show("home")];
  const levels = ["Timetable", () => show("levels")];
  const train = ["Guided practice", () => reset(0, true)];
  const play =
    book.current > 4
      ? ["Continue · Level " + book.current, () => campaign()]
      : [
          (day.started ? "Continue · " : "Play · ") +
            periods[day.current].title,
          () => reset(day.current),
        ];
  if (view === "home") {
    title = titleArt;
    copy = day.records.every(Boolean)
      ? book.records.length +
        " notes delivered. Level " +
        book.current +
        " of 200 · " +
        book.coins +
        " coins."
      : day.started
        ? "Period " + (day.current + 1) + " · " + periods[day.current].brief
        : "Lunch is almost here. You have the ball. Does Meera have the bat? Get your note to her without Ma’am seeing it.";
    opts = day.records.every(Boolean)
      ? [
          play,
          ["Day recap", () => show("recap")],
          levels,
          train,
          ["Watch setup", () => film("home")],
        ]
      : [play, train, ["Watch setup · 12s", () => film("home")], levels];
    opts.push([
      "Class map · " + book.unlocked + "/200",
      () => campaign(book.current, true),
    ]);
  } else if (view === "levels") {
    title = "Timetable";
    copy =
      "Finish a period to unlock the next. Short routes earn optional stars.";
    opts = timetable(day).map(([label, locked], i) => [
      label,
      () => reset(i),
      locked,
    ]);
    opts.push(
      [
        "Class map · " + book.coins + " coins",
        () => campaign(book.current, true),
      ],
      home,
    );
  } else if (view === "film") {
    title = "The secret note";
    copy = filmMarkup;
    opts = [
      ["Pause film", () => {}],
      ["Skip to practice", train[1]],
      ["Play now", play[1]],
      [helpReturn === "pause" ? "Back to pause" : "Back", leaveFilm],
    ];
  } else if (view === "recap") {
    title = "Lunch break!";
    copy =
      "Four notes delivered. Ma’am is opening the batting." +
      recap(day) +
      "<b>" +
      day.records.filter((r) => r?.star).length +
      " / 4 route stars</b>";
    opts = [
      ["Level 5 · After lunch", () => campaign(5)],
      ["Choose a period", () => show("levels")],
      ["Play again", () => reset(0)],
      home,
    ];
  } else if (view === "pause") {
    title = g.practice ? "Practice paused" : "Paused";
    copy =
      (g.practice
        ? "No timer. Follow the gold cues."
        : "Period " +
          (g.level + 1) +
          " · " +
          level.title +
          "<br>" +
          level.brief) +
      "<br>Eyes catch moving paper. Dashes show the next turn. Pass one desk or throw two in a straight line. Repeated tricks expose neighbours.";
    if (!main.classList.contains("touch"))
      copy += "<br>Arrows / WASD select · H holder · Esc pause";
    opts = [
      ["Resume", resume],
      ["Retry", () => reset(g.level, g.practice)],
      ["Watch setup", () => film("pause")],
      g.practice ? ["Skip practice", play[1]] : train,
      home,
    ];
  } else if (view === "caught" || view === "called") {
    title =
      view === "caught" ? "“Read it to the whole class!”" : "“" + g.line + "”";
    opts = [["Skip", skip]];
    until = 800;
    if (!gentle) sound(view);
  } else if (view === "win" && g.practice) {
    title = "Practice complete!";
    copy =
      "You drew Ma’am away and delivered the note. In class, her eyes move again after four seconds. Wait for a safe opening.";
    opts = [[play[0], play[1]], ["Practise again", train[1]], home];
    sound("win");
  } else if (view === "win") {
    storageOK = complete(day, g);
    const rewardCoins = settle(
      book,
      g,
      g.level + 1,
      level.seconds - g.time / 1000,
      g.count <= level.par,
    );
    storageOK = saveBook(book) && storageOK;
    title = last ? "Day complete!" : "Meera got it!";
    const record = day.records[g.level];
    const reward =
      g.count <= level.par
        ? "★ Route mastered"
        : "Try " + level.par + " transfers for ★";
    copy =
      '<span class="punchline">“' +
      level.note +
      "”</span>" +
      g.count +
      " transfers · " +
      (g.time / 1000).toFixed(1) +
      "s left · Best " +
      record.best.toFixed(2) +
      "s<br><b>" +
      reward +
      "</b><br>+" +
      rewardCoins +
      " coins · " +
      book.coins +
      " total";
    opts = [
      last
        ? ["Day recap", () => show("recap")]
        : ["Next · " + periods[g.level + 1].title, () => reset(g.level + 1)],
      ...(last ? [["Level 5 · After lunch", () => campaign(5)]] : []),
      ["Retry", () => reset()],
      levels,
      home,
    ];
    sound("win");
  } else {
    title = g.seen !== undefined ? "Caught!" : "Time’s up";
    if (g.seen === undefined) sound("bell");
    const tip =
      g.seen === undefined
        ? "Try a shorter route. " + level.brief
        : g.trick?.repeat
          ? "She remembered that trick. Use a different distraction."
          : g.flight?.path[1] === g.seen && g.flight.path.length === 3
            ? "Throws expose the middle desk too. Wait for all three desks to clear."
            : "Keep the note still until the eyes move away. " + level.brief;
    copy = g.message + "<br>" + tip;
    opts = [["Retry", () => reset(g.level, g.practice)], train, levels, home];
  }
  if (!storageOK) copy += "<br>Progress will last only for this session.";
  article.innerHTML =
    "<h1>" +
    title +
    "</h1>" +
    (copy ? '<div class="copy">' + copy + "</div>" : "") +
    "<div></div>";
  if (view === "win") article.insertAdjacentHTML("afterbegin", icon("star"));
  if (view === "pause" || view === "loss") {
    opts.push(
      [
        mute ? "Sound off" : "Sound on",
        (e) => {
          mute = !mute;
          if (mute) hush();
          e.target.textContent = mute ? "Sound off" : "Sound on";
        },
      ],
      [
        gentle ? "Gentle mode on" : "Reduce motion & scares",
        (e) => {
          gentle = !gentle;
          e.target.textContent = gentle
            ? "Gentle mode on"
            : "Reduce motion & scares";
        },
      ],
    );
  }
  opts.forEach(([label, fn, locked], i) => {
    const b = document.createElement("button");
    if (view === "levels") b.innerHTML = label;
    else b.textContent = label;
    b.disabled = !!locked;
    b.onclick = fn;
    if (!i) b.className = "primary";
    article.lastElementChild.append(b);
  });
  if (view === "home") {
    // Use the spare menu cell, or the short recap line once all periods are complete.
    const slot = opts.length % 2 ? article.lastElementChild : article.querySelector(".copy");
    slot.append(teacherLink);
  }
  if (view === "film") playFilm(article);
  if (view === "pause") {
    const brand = new Image();
    brand.src = inverseLogo;
    brand.alt = "TeacherSathi";
    brand.className = "brand";
    article.prepend(brand);
  }
  if ((view === "caught" || view === "called") && !gentle)
    move(
      $("canvas"),
      [
        { transform: "scale(.94)" },
        { transform: "scale(1.06)", offset: 0.48 },
        { transform: "scale(1)" },
      ],
      280,
    );
  if (view !== "win")
    move(
      article,
      [
        {
          opacity: 0.25,
          transform: "translateY(10px) rotate(-1.8deg) scale(.96)",
        },
        { opacity: 1, transform: "none" },
      ],
      view === "called" ? 120 : 190,
    );
  article.querySelector("button").focus();
}
function set(el, v) {
  if (el.textContent !== v) el.textContent = v;
}
function render(force = false) {
  if (menu === "campaign") return;
  main.classList.toggle("gentle", gentle);
  if ($("#note").dataset.paper !== String(book.paper))
    $("#note").dataset.paper = book.paper;
  const view =
    menu ||
    (paused ? "pause" : ["ready", "play"].includes(g.mode) ? "" : g.mode);
  if (view !== lastView || (!modal.hidden && !view)) {
    lastView = view;
    dialog(view);
    force = true;
  }
  const now = performance.now(),
    warn = warning(g),
    path = g.flight?.path || route(g);
  scene.draw(
    g,
    now,
    gentle,
    (view === "caught" || view === "called") && !gentle,
    force,
  );
  const period = periods[g.level],
    target = period.stops[g.stop] ?? g.goal;
  const guide = g.practice
    ? practice(g, main.classList.contains("touch"))
    : null;
  main.classList.toggle("training", !!g.practice);
  $("#skipPractice").hidden = !g.practice;
  const objective = g.practice
    ? "Practice"
    : g.level +
      1 +
      " / 4 · " +
      (target === g.goal ? "Reach Meera" : "Find " + name(target));
  if ($(".objective").dataset.label !== objective) {
    $(".objective").dataset.label = objective;
    $(".objective").innerHTML =
      objective + icon(target === g.goal ? "star" : "pass");
  }
  const sec = Math.ceil(g.time / 1000);
  set(
    $("time"),
    g.practice
      ? "∞"
      : sec === 60
        ? "01:00"
        : "00:" + String(sec).padStart(2, "0"),
  );
  $("time").style.color = sec < 11 ? "var(--risk)" : "";
  $("#progress").style.transform =
    "scaleX(" + g.time / (period.seconds * 1000) + ")";
  set($("#holding b"), "Note · " + name(g.holder));
  set(
    $("#watching b"),
    "Watching " + id(g.watch[0])[0] + (g.watch.length > 4 ? " + row" : ""),
  );
  main.classList.toggle("warning", !!warn.length);
  seats.forEach((b, i) => {
    const eye = g.watch.includes(i),
      next = warn.includes(i),
      pick = g.focus === i,
      goal = g.goal === i;
    const cls =
      "seat" +
      (eye ? " watch" : "") +
      (next ? " next" : "") +
      (pick ? " pick" : "") +
      (goal ? " goal" : "") +
      (i === target && !goal ? " stop" : "") +
      (guide && guide.step < 3 && guide.target === i && !pick ? " guide" : "");
    const label = (goal ? "★ " : "") + name(i);
    const html =
      (eye || next ? "<i>" + (eye ? icon("eye") : "→ ") + id(i) + "</i>" : "") +
      (goal ||
      i === target ||
      i === guide?.target ||
      pick ||
      i === (g.level % 2 ? 11 : 9) ||
      i === g.holder ||
      i === g.trick?.source ||
      (g.phase === "busy" && g.holder === 10 && i === g.goal + 9)
        ? "<b>" + label + "</b>"
        : "");
    if (b.className !== cls) b.className = cls;
    if (b.renderedLabel !== html) {
      b.innerHTML = html;
      b.renderedLabel = html;
    }
    b.ariaLabel =
      name(i) +
      " " +
      id(i) +
      (eye ? " watched" : "") +
      (next ? " next" : "") +
      (i === g.holder ? " holds note" : "");
  });
  const [x, y, s] = points[g.holder],
    [dx, dy] = points[path.at(-1) ?? g.focus];
  const f = g.flight && !gentle ? 1 - g.flight.left / g.flight.duration : 0;
  const progress = f * f * (3 - 2 * f);
  $("#note").style.rotate = -12 + Math.sin(f * Math.PI) * 26 + "deg";
  // The route and envelope share the same quadratic curve, including the desk offset.
  const line = $("#path path");
  const offset = 0.64 * s;
  const vertical = x === dx;
  const arc = path.length === 3 ? 0.9 * s : 0.42 * s;
  const bendX = vertical ? (x > points[1][0] ? -arc : arc * 0.45) : 0;
  const bendY = vertical ? 0 : -arc;
  const controlX = (x + dx) / 2 + offset + bendX,
    controlY = (y + dy) / 2 + bendY;
  const d =
    g.focus === g.holder && !g.flight
      ? ""
      : `M${x + offset} ${y} Q${controlX} ${controlY} ${dx + offset} ${dy}`;
  if (line.getAttribute("d") !== d) line.setAttribute("d", d);
  line.style.stroke = path.length
    ? g.flight
      ? "#ffdc49"
      : "white"
    : "#f86436";
  const bend = 2 * progress * (1 - progress);
  $("#note").classList.toggle("airborne", Boolean(g.flight) && !gentle);
  Object.assign($("#note").style, {
    left: x + offset + (dx - x) * progress + bend * bendX + "px",
    top: y + (dy - y) * progress + bend * bendY + "px",
    scale: String(1 + bend * 0.56),
  });
  buttons.forEach((el, i) => {
    const key = actions[i][0],
      used = g.used[key],
      locked = i > 1 && g.phase !== "look";
    const risky =
      i < 2 && path.length === i + 2 && path.some((d) => g.watch.includes(d));
    el.classList.toggle("risky", risky);
    const banned = period.noThrow && key === "throw";
    const disabled = banned || locked || (i < 2 && !!g.flight);
    el.classList.toggle(
      "guide",
      !!guide &&
        guide.step < 3 &&
        guide.target === g.focus &&
        guide.key === key,
    );
    if (el.disabled !== disabled) el.disabled = disabled;
    el.classList.toggle("used", !!used);
    el.classList.toggle(
      "primary",
      guide
        ? false
        : i < 2
          ? path.length === i + 2 &&
            !path.some((d) => g.watch.includes(d)) &&
            g.left > (i === 0 ? 450 : 800)
          : i === 2 && !used && !path.length,
    );
    set(
      el.querySelector("small"),
      banned
        ? "Pass only"
        : locked && g.practice
          ? "Wait"
          : locked
            ? "Locked " +
              Math.ceil(
                (g.left +
                  (g.phase === "turn"
                    ? g.trick.repeat
                      ? 4000
                      : {
                          hand: g.level === 1 ? 6000 : 4000,
                          cough: 2000,
                          pen: 3000,
                        }[g.trick.key]
                    : 0)) /
                  1000,
              ) +
              "s"
            : risky
              ? "Watched"
              : used
                ? "Recognised"
                : "",
    );
  });
  const touch = main.classList.contains("touch");
  let msg = touch
    ? "Tap Rohan, then Raise hand to draw Ma’am away."
    : "← Select Rohan · Q Raise hand to draw Ma’am away · Esc Settings";
  if (g.level % 2)
    msg = touch
      ? "Tap Aarav, then Raise hand to draw Ma’am away."
      : "→ Select Aarav · Q Raise hand · Esc Settings";
  if (g.mode === "ready" && g.focus === (g.level % 2 ? 11 : 9))
    msg =
      name(g.focus) + " selected · Raise hand to answer " + quiz[g.question][0];
  else if (g.phase === "turn")
    msg =
      "Wait! Turning to " +
      name(g.trick.source) +
      (g.trick.repeat ? " + neighbours" : "") +
      "…";
  else if (warn.length)
    msg =
      "Turning to " +
      id(warn[0])[0] +
      " in " +
      (g.left / 1000).toFixed(1) +
      "s · Watch the dashes";
  else if (g.mode !== "ready" || g.focus !== 10) {
    const hint =
      g.phase === "busy" &&
      g.holder === 10 &&
      g.focus === g.trick.source &&
      g.watch.includes(g.focus)
        ? "Pass to " + name(g.goal + 9)
        : path.some((i) => g.watch.includes(i))
          ? "Danger at " + id(path.find((i) => g.watch.includes(i)))
          : path.length === 2
            ? "Pass one desk"
            : path.length === 3
              ? period.noThrow
                ? "Pass one desk only"
                : "Throw two desks"
              : g.holder === g.focus
                ? "Pick a neighbour"
                : "Choose a straight line";
    msg =
      (g.phase === "busy"
        ? (g.trick.repeat
            ? "Watching neighbours"
            : g.trick.key === "hand"
              ? name(g.trick.source) + " answers " + quiz[g.question][1]
              : "Distracted") +
          " · " +
          (g.left / 1000).toFixed(1) +
          "s"
        : "Watching " + id(g.watch[0])[0]) +
      " · " +
      hint;
  }
  if (g.mode === "ready" && g.focus === 10 && touch)
    msg = msg.replace(" to draw Ma’am away.", ".");
  if (g.level > 0 && g.mode === "ready" && g.focus === 10) msg = period.brief;
  if (
    g.level === 3 &&
    g.mode === "play" &&
    !warn.length &&
    g.phase === "look" &&
    g.step === 0 &&
    g.stop === 0
  )
    msg =
      "Use the right aisle · " +
      (g.left / 1000).toFixed(1) +
      "s before she turns";
  if (
    g.level === 2 &&
    g.phase === "busy" &&
    g.count === 0 &&
    ![10, 7, 4].some((i) => g.watch.includes(i))
  )
    msg = "Throw to Isha, two desks ahead.";
  if (guide) msg = guide.text;
  set(status, !warn.length && toast && now < expiry ? toast : msg);
}
window.addEventListener("keydown", (e) => {
  if (!scene || e.altKey || e.ctrlKey || e.metaKey) return;
  if (menu === "campaign") {
    if (!e.repeat) campus.key(e);
    else e.preventDefault();
    return;
  }
  main.classList.remove("touch");
  const k = e.key.toLowerCase();
  if (e.repeat) return e.preventDefault();
  if ((k === " " || k === "enter") && e.target.tagName === "BUTTON") return;
  if (menu) {
    if (k === "escape") {
      e.preventDefault();
      if (menu === "film") leaveFilm();
      else if (menu !== "home") show("home");
      return;
    }
    if (k === "tab") {
      const items = [...modal.querySelectorAll("button:enabled, a[href]")];
      const next =
        items.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      items[(next + items.length) % items.length]?.focus();
      e.preventDefault();
    }
    return;
  }
  if (k === "escape") {
    e.preventDefault();
    return paused ? resume() : pause();
  }
  if (!modal.hidden) {
    if (k === "tab") {
      const items = [...modal.querySelectorAll("button")];
      if (!items.length) return;
      const next =
        items.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      items[(next + items.length) % items.length].focus();
      e.preventDefault();
      return;
    }
    if (k === "r" && ["loss", "win"].includes(g.mode))
      reset(g.level, g.practice);
    if (k === "enter" && document.activeElement.tagName !== "BUTTON")
      $("article button").click();
    return;
  }
  if (
    !main.contains(document.activeElement) &&
    document.activeElement !== document.body
  )
    return;
  const d = {
    arrowleft: -1,
    a: -1,
    arrowright: 1,
    d: 1,
    arrowup: -3,
    w: -3,
    arrowdown: 3,
    s: 3,
  }[k];
  const action = { " ": "pass", t: "throw", q: "hand", c: "cough", p: "pen" }[
    k
  ];
  if (d || action || k === "h") e.preventDefault();
  if (action) return commit(action);
  if (k === "h") return select(g.holder);
  const n = g.focus + d;
  if (
    n >= 0 &&
    n < 12 &&
    (Math.abs(d) === 3 || Math.floor(n / 3) === Math.floor(g.focus / 3))
  )
    select(n);
});
window.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") main.classList.add("touch");
});
function frame(now) {
  const dt = Math.max(0, now - previous);
  previous = now;
  if (menu === "campaign") campus.frame(now);
  if (!paused && !menu) {
    if (["caught", "called"].includes(g.mode)) {
      until -= dt;
      if (until <= 0) skip();
    } else if (g.mode === "ready" || g.mode === "play") {
      advance(g, dt);
      render();
    }
  }
  requestAnimationFrame(frame);
}
try {
  scene = room($("canvas"), () => render(true));
  resize();
  new ResizeObserver(resize).observe($("section"));
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  matchMedia("(orientation:portrait)").addEventListener("change", () => {
    if (!menu || menu === "campaign") pause();
  });
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  $("article").innerHTML =
    'The classroom needs WebGL 2. Check graphics acceleration. <button onclick="location.reload()">Retry</button>';
  $("article").append(teacherLink);
}
