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
let g = start(),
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
  move(
    nav,
    [{ transform: "translateY(9px)" }, { transform: "translateY(0)" }],
    240,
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
  if (paused) return;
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
function reset(level = g.level) {
  hush();
  g = start(level);
  paused = false;
  toast = "";
  main.focus();
  render(true);
  entrance();
}
function pause() {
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
function skip() {
  if (g.mode === "called") g.mode = "play";
  if (g.mode === "caught") g.mode = "loss";
  main.focus();
  render();
}
const notes = [
  "You brought the bat, right? I only brought the ball.",
  "Mummy packed extra parathas. Swap?",
  "I did the homework. In the wrong notebook.",
];
function dialog(view) {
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
  if (view === "pause") {
    title = g.mode === "ready" ? "Last Bench" : "Paused";
    copy =
      "Get ✉ to ★ before the bell. Avoid every striped eye, even mid-throw. Dashes show where she’ll look next.<br>Pass one desk or throw two in a line. Raise a hand to answer the quiz. Reuse any trick and she watches the neighbours too.";
    if (!main.classList.contains("touch"))
      copy += "<br>Arrows / WASD select · H holder · Esc pause";
    opts = [
      [g.mode === "ready" ? "Play" : "Resume", resume],
      ["Retry", () => reset()],
    ];
  } else if (view === "caught" || view === "called") {
    title =
      view === "caught" ? "“Read it to the whole class!”" : "“" + g.line + "”";
    opts = [["Skip", skip]];
    until = 800;
    if (!gentle) sound(view);
  } else if (view === "win") {
    title = "Meera got it!";
    const elapsed = (60000 - g.time) / 1000;
    let best = "";
    try {
      const key = "lastbench-" + g.goal,
        record = Math.min(
          Number(localStorage.getItem(key)) || Infinity,
          elapsed,
        );
      localStorage.setItem(key, record);
      best = " · Best " + record.toFixed(2) + "s";
    } catch {}
    copy =
      '<span class="punchline">“' +
      notes[g.level % notes.length] +
      "”</span>" +
      g.count +
      " transfers · " +
      (g.time / 1000).toFixed(1) +
      "s left" +
      best;
    opts = [
      ["Next note", () => reset(g.level + 1)],
      ["Retry", () => reset()],
    ];
    sound("win");
  } else {
    title = g.seen !== undefined ? "Caught!" : "Time’s up";
    if (g.seen === undefined) sound("bell");
    copy = g.message;
    opts = [["Retry", () => reset()]];
  }
  article.innerHTML =
    "<h1>" +
    title +
    "</h1>" +
    (copy ? "<p>" + copy + "</p>" : "") +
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
  opts.forEach(([label, fn], i) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    if (!i) b.className = "primary";
    article.querySelector("div").append(b);
  });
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
  main.classList.toggle("gentle", gentle);
  const view = paused
    ? "pause"
    : ["ready", "play"].includes(g.mode)
      ? ""
      : g.mode;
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
  const sec = Math.ceil(g.time / 1000);
  set($("time"), sec === 60 ? "01:00" : "00:" + String(sec).padStart(2, "0"));
  $("time").style.color = sec < 11 ? "var(--risk)" : "";
  $("#progress").style.transform = "scaleX(" + g.time / 60000 + ")";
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
      (goal ? " goal" : "");
    const label = (goal ? "★ " : "") + name(i);
    const html =
      (eye || next ? "<i>" + (eye ? icon("eye") : "→ ") + id(i) + "</i>" : "") +
      (goal ||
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
    const disabled = locked || (i < 2 && !!g.flight);
    if (el.disabled !== disabled) el.disabled = disabled;
    el.classList.toggle("used", !!used);
    el.classList.toggle(
      "primary",
      i < 2
        ? path.length === i + 2 &&
            !path.some((d) => g.watch.includes(d)) &&
            g.left > (i === 0 ? 450 : 800)
        : i === 2 && !used && !path.length,
    );
    set(
      el.querySelector("small"),
      locked
        ? "Locked " +
            Math.ceil(
              (g.left +
                (g.phase === "turn"
                  ? g.trick.repeat
                    ? 4000
                    : { hand: 4000, cough: 2000, pen: 3000 }[g.trick.key]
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
              ? "Throw two desks"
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
  set(status, !warn.length && toast && now < expiry ? toast : msg);
}
window.addEventListener("keydown", (e) => {
  if (!scene || e.altKey || e.ctrlKey || e.metaKey) return;
  main.classList.remove("touch");
  const k = e.key.toLowerCase();
  if (e.repeat) return e.preventDefault();
  if ((k === " " || k === "enter") && e.target.tagName === "BUTTON") return;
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
    if (k === "r" && ["loss", "win"].includes(g.mode)) reset();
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
  if (!paused) {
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
  scene = room($("canvas"));
  resize();
  main.focus();
  entrance();
  new ResizeObserver(resize).observe($("section"));
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  matchMedia("(orientation:portrait)").addEventListener("change", pause);
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  $("article").innerHTML =
    'The classroom needs WebGL 2. Check graphics acceleration. <button onclick="location.reload()">Retry</button>';
}
