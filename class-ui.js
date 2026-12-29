import data from "./boards.json";
import { themes, inflate, notes } from "./lessons.js";
import {
  begin,
  coord,
  kids,
  grades,
  training,
  quietBeats,
  durationFor,
  recovery,
  papers,
  paper,
  equip,
  buy,
  skills,
  settle,
  saveBook,
  payout,
  missing,
  qualified,
  step,
  use,
  trail,
  legal,
  tooFar,
  risk,
  tick,
  patrolNames,
} from "./campaign.js";
import { icon } from "./icons.js";
import "./class.css";
const cache = new Map();
function lesson(n) {
  if (n < 5) return;
  if (!cache.has(n)) cache.set(n, inflate(data.find((p) => p.n === n)));
  return cache.get(n);
}
export function classroomUI(book, api) {
  const root = document.createElement("div"),
    canvas = document.querySelector("canvas");
  root.id = "camp";
  root.tabIndex = -1;
  root.hidden = true;
  document.body.append(root);
  const find = (s) => root.querySelector(s);
  let g,
    page,
    view,
    zoom = false,
    saved = true,
    prev,
    flight,
    toast = "";
  const persist = () => {
    saved = saveBook(book);
  };
  const button = (title, fn, disabled = false) => {
    const b = document.createElement("button");
    b.innerHTML = title;
    b.onclick = fn;
    b.disabled = disabled;
    return b;
  };
  function screen(title, desc, opts, kind = "sheet", focus = 0) {
    view = kind;
    root.dataset.page = kind;
    let article = find("article");
    if (!article) {
      article = document.createElement("article");
      root.append(article);
    }
    find(".arena")?.setAttribute("inert", "");
    article.setAttribute("role", "dialog");
    article.setAttribute("aria-label", title);
    article.innerHTML =
      "<h1>" +
      title +
      "</h1><p>" +
      desc +
      (saved ? "" : " · Session only") +
      '</p><div class="choices"></div>';
    for (const args of opts) article.lastChild.append(button(...args));
    article.scrollTop = 0;
    const buttons = article.querySelectorAll("button");
    (buttons[focus]?.disabled
      ? article.querySelector("button:enabled")
      : buttons[focus]
    )?.focus({ preventScroll: true });
    if (!api.gentle())
      article.animate(
        [
          { opacity: 0.55, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 160 },
      );
  }
  function map(n = book.current) {
    page = Math.floor((n - 1) / 10);
    const opts = [];
    for (let i = page * 10 + 1; i <= page * 10 + 10; i++) {
      const r = book.records[i - 1],
        locked = i > book.unlocked;
      const p = lesson(i);
      opts.push([
        "<b>" +
          i +
          " " +
          (locked
            ? "🔒"
            : r?.star
              ? "★"
              : r
                ? "✓"
                : i === book.current
                  ? "◆"
                  : "") +
          "</b><small>" +
          (locked
            ? "Locked"
            : p?.gate
              ? kids[p.gate.kid].title + " " + p.gate.rank
              : "+" + payout(i) + " coins") +
          "</small>",
        () => open(i),
        locked,
      ]);
    }
    opts.push(
      ["← 10", () => map(n - 10), !page],
      ["Next 10 →", () => map(n + 10), page === 19],
      ["Squad · " + book.coins + " coins", () => shop(book.current)],
      ["Current · " + book.current, () => open(book.current)],
      ["Home", () => api.leave()],
    );
    screen(
      themes[page],
      page * 10 +
        1 +
        "–" +
        (page * 10 + 10) +
        " / 200 · " +
        book.records.length +
        " delivered · " +
        book.records.filter((r) => r.star).length +
        " ★",
      opts,
      "map",
      n - page * 10 - 1,
    );
  }
  function shop(n, focus = 0) {
    const opts = [];
    for (const [i, k] of kids.entries()) {
      const r = book.ranks[i],
        price = grades[r],
        beats = durationFor(i, Math.min(3, r + 1)),
        waiting = book.unlocked < training[r];
      opts.push([
        "<b>" +
          k.name +
          " · " +
          k.title +
          " " +
          r +
          "/3</b><small>" +
          k.effect +
          " for " +
          beats +
          (beats === 1 ? " beat " : " beats ") +
          (waiting
            ? "at rank " + (r + 1) + " · Unlock at level " + training[r]
            : price
              ? "at next rank · " + price + " coins"
              : "· Max") +
          "</small>",
        () => {
          if (buy(book, i)) {
            persist();
            shop(n, i * 2);
          }
        },
        waiting || !price || price > book.coins,
      ]);
      opts.push([
        book.squad.includes(i) ? "On team" : "Equip",
        () => {
          equip(book, i);
          persist();
          shop(n, i * 2 + 1);
        },
        !r || book.squad.includes(i),
      ]);
    }
    opts.push(
      ["Stationery", () => stationery(n)],
      ["Back to " + n, () => open(n)],
      ["Map", () => map(n)],
    );
    screen(
      "Squad · " + book.coins + " coins",
      "Two seats. Purchases replace the oldest pick. After cover, wait " +
        quietBeats +
        " beats for a teammate or three for the same kid.",
      opts,
      "shop",
      focus,
    );
  }
  function stationery(n) {
    screen(
      "Pencil case",
      book.coins + " coins · Paper changes the envelope only.",
      papers
        .map((name, i) => [
          '<i class="swatch paper' +
            i +
            '">✉</i> ' +
            name +
            (book.paper === i
              ? " ✓"
              : book.papers.includes(i)
                ? " · Use"
                : " · 20 coins"),
          () => {
            paper(book, i);
            persist();
            stationery(n);
          },
          !book.papers.includes(i) && book.coins < 20,
        ])
        .concat([["Squad", () => shop(n)]]),
    );
  }
  function open(n) {
    if (n > book.unlocked || n < 1) return map();
    if (n <= 4) return api.leave(n);
    const p = lesson(n),
      gate = p.gate,
      owed = missing(book, p),
      short = owed - book.coins;
    let note =
      (n === 5
        ? "After lunch, patrols shift on each landing or Wait. Land at the gold desks in order. Avoid stripes. Dashes show the next watch.<br>"
        : "") +
      p.brief +
      "<br>" +
      p.rows +
      " × " +
      p.cols +
      " · " +
      p.staff +
      " watching · " +
      p.limit +
      " beats · ★ " +
      p.par +
      " or fewer<br>" +
      payout(n) +
      " coins every win";
    const opts = [];
    if (!qualified(p, skills(book))) {
      const k = gate.kid;
      note +=
        "<br><b>" +
        kids[k].name +
        " · " +
        kids[k].title +
        " " +
        gate.rank +
        " required</b> · You have " +
        book.coins +
        " coins.";
      if (short > 0) {
        const prev = n - 1;
        const { wins, reward } = recovery(book, p);
        note +=
          "<br>Short " +
          short +
          " coins. Win " +
          wins +
          " × level " +
          prev +
          " to return here." +
          (reward > payout(prev) ? " Includes a catch-up bonus." : "");
        opts.push([
          "Replay " + prev + " · +" + reward + " coins",
          () => {
            book.returnTo = n;
            book.current = n;
            persist();
            play(prev);
          },
        ]);
      } else
        opts.push([
          owed ? "Upgrade & equip · " + owed : "Equip " + kids[k].name,
          () => {
            while (book.ranks[k] < gate.rank) if (!buy(book, k)) return;
            equip(book, k);
            persist();
            open(n);
          },
        ]);
    } else
      opts.push([
        "Play level " + n,
        () => {
          book.returnTo = 0;
          play(n);
        },
      ]);
    opts.push(
      ["Squad · " + book.coins, () => shop(n)],
      ["Map", () => map(n)],
      ["Rules", () => rules(() => open(n))],
      ["Home", () => api.leave()],
    );
    screen(n + " · " + p.title, note, opts);
  }
  function rules(back) {
    screen(
      "After lunch",
      "Land at each gold desk in order. A cross closes a desk. Pass one or throw two in a straight line. Avoid striped desks, including the sender and middle. Dashes show the next beat. Each landing or Wait shifts every patrol. The clock starts on your first action. After cover ends, both kids rest for two beats. The last helper rests one extra beat. Use the required skill before landing on a sealed desk.<br>Arrows select · Space pass · T throw · F wait · H holder · G target · Z overview · P/C/Q squad · Esc pause",
      [["Got it", back]],
    );
  }
  function play(n) {
    const p = lesson(n);
    if (!qualified(p, skills(book))) return open(n);
    g = begin(p, skills(book));
    book.current = book.returnTo || n;
    persist();
    root.innerHTML =
      '<div class="arena"><div class="topline"><b></b><span></span><button aria-label="Pause">Ⅱ</button></div><div class="staff"></div><div class="floor"><div class="room"><div class="tiles"></div><div class="letter paper' +
      book.paper +
      '">' +
      icon("pass") +
      '</div></div></div><div class="tray"><div class="tools"></div><div class="clue" role="status"></div><div class="moves"></div></div></div>';
    find(".room").prepend(canvas);
    find(".topline button").onclick = pause;
    for (let i = 0; i < p.rows * p.cols; i++) {
      const el = button("", () => select(i, false));
      el.className = "tile";
      el.tabIndex = -1;
      find(".tiles").append(el);
    }
    find(".tools").append(
      button("Note", () => select(g.holder)),
      button("Target", () => select(target())),
      button("Overview", () => {
        zoom = !zoom;
        layout();
      }),
    );
    const moves = find(".moves");
    moves.append(
      button(icon("pass") + "Pass <kbd>Space</kbd>", () => move(1)),
      button(icon("throw") + "Throw <kbd>T</kbd>", () => move(2), p.noThrow),
      button("Wait <kbd>F</kbd>", () => move(0)),
    );
    for (const k of book.squad) {
      const b = button("", () => power(k));
      b.dataset.k = k;
      moves.append(b);
    }
    if (!book.squad.length) moves.append(button("Squad", pause));
    zoom = false;
    flight = null;
    toast = "";
    resume();
    layout();
  }
  const target = () => g.p.stops[g.stop] ?? g.p.goal;
  const tiles = () => find(".tiles").children;
  function layout() {
    if (!g || !find(".room")) return;
    const floor = find(".floor"),
      r = find(".room"),
      { cols, rows } = g.p;
    const w = floor.clientWidth,
      h = floor.clientHeight;
    if (!w || !h) return;
    r.style.width = (zoom ? w : Math.max(w, cols * 67 + 16)) + "px";
    r.style.height = (zoom ? h : Math.max(h, (rows + 2.2) * 57)) + "px";
    root.classList.toggle("overview", zoom);
    find(".tools").lastChild.textContent = zoom ? "Zoom in" : "Overview";
    redraw();
    follow(g.focus);
  }
  function follow(i) {
    const floor = find(".floor"),
      el = tiles()[i];
    floor.scrollTo(
      el.offsetLeft - floor.clientWidth / 2,
      el.offsetTop - floor.clientHeight / 2,
    );
  }
  function redraw() {
    const { p, turn, focus, holder } = g;
    const points = api
      .scene()
      .classroom(p, turn, focus, g.effects.some(Boolean));
    const eyes = p.patrol[turn % 12],
      next = p.patrol[(turn + 1) % 12];
    const see = (lines, i, d) =>
      lines.filter((l) => l.cells.includes(i) && g.effects[l.kind % 2] <= d);
    find(".staff").innerHTML = eyes
      .map(
        ({ kind, cells }, j) =>
          "<span>" +
          (j + 1) +
          " " +
          patrolNames[kind] +
          " " +
          (g.effects[kind % 2]
            ? "off"
            : kind === 0
              ? coord(p, cells[0])[0]
              : kind === 1
                ? Math.floor(cells[0] / p.cols) + 1
                : cells.length
                  ? coord(p, cells[0])
                  : "–") +
          "</span>",
      )
      .join("");
    const t = tiles();
    points.forEach(([x, y, w, h], i) => {
      const el = t[i],
        watch = see(eyes, i, 0),
        soon = see(next, i, 1);
      const mark = i === target(),
        blocked = p.blocks.includes(i);
      Object.assign(el.style, {
        left: x + "px",
        top: y + "px",
        width: w + "px",
        height: h + "px",
      });
      el.className =
        "tile" +
        (watch.length ? " watched" : "") +
        (soon.length ? " soon" : "") +
        (i === focus ? " chosen" : "") +
        (mark ? " destination" : "") +
        (blocked ? " closed" : "");
      el.ariaLabel =
        coord(p, i) +
        (i === holder ? " holds note" : "") +
        (mark ? " target" : "") +
        (watch.length ? " watched" : "") +
        (soon.length ? " next" : "") +
        (blocked ? " closed" : "");
      el.innerHTML =
        (watch.length
          ? "<i>◉ " + watch.map((l) => eyes.indexOf(l) + 1).join("·") + "</i>"
          : "") +
        (blocked
          ? "✕"
          : mark || i === focus || i === holder
            ? "<b>" + (mark ? "★ " : "") + coord(p, i) + "</b>"
            : "");
    });
    const [x, y, w] = points[holder];
    Object.assign(find(".letter").style, {
      left: x + w * 0.26 + "px",
      top: y + "px",
    });
    find(".topline b").textContent =
      p.n + " · " + coord(p, holder) + " → " + coord(p, target());
    for (const el of root.querySelectorAll("[data-k]")) {
      const i = +el.dataset.k;
      el.disabled = !!g.cool[i];
      el.innerHTML =
        icon(["pen", "cough", "eye"][i]) +
        kids[i].title +
        " <kbd>" +
        kids[i].key.toUpperCase() +
        "</kbd><small>" +
        (g.effects[i]
          ? "On · " + g.effects[i]
          : g.cool[i]
            ? "Rest · " + g.cool[i]
            : "Rank " + g.ranks[i]) +
        "</small>";
    }
    clock();
    hint();
  }
  function clock() {
    const text =
      g.p.limit -
      g.turn +
      (g.p.limit - g.turn === 1 ? " beat · " : " beats · ") +
      Math.ceil(g.time / 1000) +
      "s";
    if (find(".topline span").textContent !== text)
      find(".topline span").textContent = text;
  }
  function hint() {
    const { p, holder, focus } = g,
      path = trail(p, holder, focus);
    let msg =
      p.gate && !g.stop && !g.effects[p.gate.kid]
        ? "Use " + kids[p.gate.kid].title + " at " + coord(p, target())
        : p.noThrow
          ? "Pass only · Wait to shift patrols"
          : "Pass 1 · Throw 2 · Wait shifts eyes";
    if (holder !== focus) {
      const danger = risk(g, path);
      msg =
        legal(g, focus) ||
        (danger
          ? "Watched at " + coord(p, danger.seen) + " · Wait or use cover"
          : tooFar(g, focus)
            ? "Too far to finish in time · Choose a shorter route"
            : (path.length === 2 ? "Pass" : "Throw") +
              " to " +
              coord(p, focus) +
              " · Clear");
    }
    if (holder === focus && tooFar(g, holder))
      msg = "No spare beats · Move toward " + coord(p, target());
    if (
      holder === focus &&
      g.p.gate &&
      !g.stop &&
      g.cool[g.p.gate.kid] &&
      !g.effects[g.p.gate.kid]
    )
      msg =
        kids[g.p.gate.kid].title +
        " ready in " +
        g.cool[g.p.gate.kid] +
        " · Save it for " +
        coord(p, target());
    find(".clue").textContent = toast || msg;
  }
  function select(i, followDesk = true) {
    if (view !== "play" || flight || i < 0 || i >= g.p.rows * g.p.cols) return;
    g.focus = i;
    toast = "";
    root.focus({ preventScroll: true });
    if (zoom) {
      zoom = false;
      layout();
    } else {
      redraw();
      if (followDesk) follow(i);
    }
  }
  function power(i) {
    if (flight || view !== "play") return;
    root.focus({ preventScroll: true });
    if (!use(g, i))
      toast = g.ranks[i]
        ? "Ready in " + g.cool[i] + " beats"
        : "Equip this skill in Squad";
    else {
      toast =
        kids[i].name +
        " · " +
        kids[i].title +
        " for " +
        g.effects[i] +
        (g.effects[i] === 1 ? " beat" : " beats");
      api.sound(["pen", "cough", "hand"][i]);
    }
    redraw();
  }
  function move(len) {
    if (flight || view !== "play") return;
    root.focus({ preventScroll: true });
    const b = len ? g.focus : g.holder;
    const path = trail(g.p, g.holder, b);
    toast = "";
    if (len && (legal(g, b) || path.length !== len + 1)) {
      toast = legal(g, b) || "Select a desk " + len + " away";
      hint();
      return;
    }
    const before = g.holder,
      now = performance.now();
    if (g.mode === "ready") prev = now;
    step(g, b);
    if (g.mode === "loss") return result();
    if (!len) {
      redraw();
      return;
    }
    api.sound(len === 1 ? "pass" : "throw");
    const from = tiles()[before],
      to = tiles()[b],
      dx = to.offsetLeft - from.offsetLeft,
      dy = to.offsetTop - from.offsetTop;
    const duration = api.gentle() ? 90 : len === 1 ? 320 : 490;
    const animation = api.gentle()
      ? null
      : find(".letter").animate(
          [
            { transform: "translate(0,0)" },
            {
              transform:
                "translate(" + dx * 0.5 + "px," + (dy * 0.5 - 23) + "px)",
            },
            { transform: "translate(" + dx + "px," + dy + "px)" },
          ],
          { duration, fill: "forwards", easing: "ease-in-out" },
        );
    flight = { animation, left: duration };
  }
  function result() {
    const p = g.p,
      n = p.n,
      won = g.mode === "win",
      back = book.returnTo;
    const earn = settle(
      book,
      g,
      n,
      Math.max(0.01, p.seconds - g.time / 1000),
      g.turn <= p.par,
      back ? lesson(back) : undefined,
    );
    persist();
    api.sound(won ? "win" : "caught");
    const opts = [];
    if (won && back) opts.push(["Return to " + back, () => open(back)]);
    else if (won && n < 200)
      opts.push(["Next · " + (n + 1), () => open(n + 1)]);
    opts.push(
      [
        won
          ? "Replay · +" +
            (back === n + 1 ? recovery(book, lesson(back)).reward : payout(n))
          : "Retry",
        () => play(n),
      ],
      ["Squad", () => shop(n)],
      ["Map", () => map(n)],
      ["Home", () => api.leave()],
    );
    screen(
      won ? (n === 200 ? "Last bell!" : "Delivered!") : "Caught out",
      won
        ? (n === 200
            ? "All 200 notes delivered. Ma’am kept the last one. "
            : "") +
            (n % 10 === 0 ? "“" + notes[n / 10 - 1] + "”<br>" : "") +
            (g.turn <= p.par ? "★ " : "") +
            g.turn +
            " beats · Target " +
            p.par +
            "<br>+" +
            earn +
            " coins · " +
            book.coins +
            " saved · " +
            book.records.filter((r) => r.star).length +
            " / 200 ★"
        : g.reason,
      opts,
      "result",
    );
  }
  function pause() {
    if (view !== "play") return;
    flight?.animation?.pause();
    screen(
      "Level " + g.p.n,
      g.p.brief +
        "<br>" +
        g.p.limit +
        " beats · ★ " +
        g.p.par +
        " · +" +
        payout(g.p.n) +
        " coins",
      [
        ["Resume", resume],
        ["Rules", () => rules(pauseSheet)],
        ["Retry", () => play(g.p.n)],
        ["Squad & restart", () => shop(g.p.n)],
        ["Map", () => map(g.p.n)],
        [
          api.muted() ? "Sound off" : "Sound on",
          () => {
            api.mute();
            pauseSheet();
          },
        ],
        [
          api.gentle() ? "Gentle mode" : "Reduce motion",
          () => {
            api.reduce();
            pauseSheet();
          },
        ],
        ["Home", () => api.leave()],
      ],
      "pause",
    );
  }
  function pauseSheet() {
    view = "play";
    pause();
  }
  function resume() {
    find("article")?.remove();
    find(".arena").removeAttribute("inert");
    view = "play";
    root.dataset.page = view;
    root.focus({ preventScroll: true });
    prev = performance.now();
    flight?.animation?.play();
    if (!flight && find(".tiles").children[0]?.style.left) layout();
  }
  function frame(now) {
    if (view !== "play") return;
    const dt = Math.max(0, now - prev);
    prev = now;
    if (flight) {
      flight.left -= dt;
      if (flight.left <= 0) {
        flight.animation?.cancel();
        flight = null;
        layout();
        if (g.mode === "win") result();
      }
    } else if (g.mode === "play") {
      tick(g, dt);
      clock();
      if (g.mode === "loss") result();
    }
  }
  function key(e) {
    const k = e.key.toLowerCase();
    if (k === "escape") {
      e.preventDefault();
      if (view === "play") pause();
      else if (view === "pause") resume();
      else if (view === "map") api.leave();
      else map();
      return;
    }
    if (view !== "play") {
      if (k === "tab") {
        const items = [...root.querySelectorAll("article button:enabled")];
        items[
          (items.indexOf(document.activeElement) +
            (e.shiftKey ? -1 : 1) +
            items.length) %
            items.length
        ]?.focus();
        e.preventDefault();
      }
      if (k === "r" && view === "result") play(g.p.n);
      return;
    }
    if (e.target.tagName === "BUTTON" && [" ", "enter"].includes(k)) return;
    const c = g.p.cols,
      d = {
        arrowup: -c,
        w: -c,
        arrowdown: c,
        s: c,
        arrowleft: -1,
        a: -1,
        arrowright: 1,
        d: 1,
      }[k];
    if (d) {
      e.preventDefault();
      if (
        Math.abs(d) > 1 ||
        Math.floor((g.focus + d) / c) === Math.floor(g.focus / c)
      )
        select(g.focus + d);
      return;
    }
    const fn = {
      " ": () => move(1),
      t: () => move(2),
      f: () => move(0),
      p: () => power(0),
      c: () => power(1),
      q: () => power(2),
      g: () => select(target()),
      h: () => select(g.holder),
      z: () => {
        zoom = !zoom;
        layout();
      },
    }[k];
    if (fn) {
      e.preventDefault();
      fn();
    }
  }
  new ResizeObserver(() => {
    if (view === "play" && !root.hidden && !flight) layout();
  }).observe(root);
  return {
    show(n, toMap) {
      root.hidden = false;
      if (toMap) map(n);
      else open(n);
    },
    key,
    frame,
    pause,
    layout,
    close() {
      flight?.animation?.cancel();
      flight = null;
      view = null;
      g = null;
      api.scene().leaveClass();
      document.querySelector("section").prepend(canvas);
      root.hidden = true;
      root.innerHTML = "";
      root.className = "";
    },
  };
}
