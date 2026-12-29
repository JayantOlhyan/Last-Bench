// Short original effects. No loops, network audio or gameplay dependencies.
let ctx, master, noise;
export function hush() {
  if (!master) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(0, t, 0.009);
  master = null;
}
export function cue(kind) {
  if (!window.AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 0.52;
      master.connect(ctx.destination);
    }
    const now = ctx.currentTime;
    function play(node, delay, duration, volume, attack, source = node) {
      const gain = ctx.createGain(),
        start = now + delay;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      node.connect(gain).connect(master);
      source.start(start);
      source.stop(start + duration + 0.01);
    }
    function tone(from, to, volume, duration, delay = 0, attack = 0.018) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(from, now + delay);
      o.frequency.exponentialRampToValueAtTime(to, now + delay + duration);
      play(o, delay, duration, volume, attack);
    }
    function air(from, to, volume, duration, delay = 0, attack = 0.035) {
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      src.buffer = noise;
      filter.type = "bandpass";
      filter.Q.value = 1.15;
      filter.frequency.setValueAtTime(from, now + delay);
      filter.frequency.exponentialRampToValueAtTime(to, now + delay + duration);
      src.connect(filter);
      play(filter, delay, duration, volume, attack, src);
    }
    switch (kind) {
      case "pass":
        air(1850, 1050, 0.145, 0.18);
        air(1300, 2200, 0.1, 0.21, 0.09);
        break;
      case "throw":
        air(480, 2300, 0.23, 0.64, 0, 0.22);
        air(2100, 760, 0.1, 0.22, 0.54);
        break;
      case "hand":
        air(730, 1300, 0.105, 0.23);
        tone(400, 655, 0.065, 0.26, 0.07, 0.045);
        break;
      case "pen":
        tone(720, 560, 0.06, 0.105, 0, 0.006);
        tone(390, 310, 0.085, 0.14, 0.083, 0.008);
        air(1100, 600, 0.09, 0.14, 0.08, 0.012);
        break;
      case "cough":
        air(590, 1280, 0.23, 0.28, 0, 0.025);
        tone(205, 102, 0.088, 0.2);
        air(960, 600, 0.15, 0.22, 0.15);
        break;
      case "caught":
      case "called":
        tone(380, 122, 0.09, 0.4, 0, 0.04);
        tone(215, 138, 0.047, 0.32, 0.07, 0.03);
        break;
      case "win":
        air(1300, 2100, 0.13, 0.28);
        tone(620, 620, 0.08, 0.6, 0.05);
        tone(1244, 1244, 0.023, 0.4, 0.052);
        break;
      case "bell":
        tone(505, 501, 0.105, 0.9);
        tone(1030, 1025, 0.044, 0.62);
        tone(1430, 1421, 0.016, 0.43);
        break;
    }
  } catch {
    /* An unavailable audio device must never interrupt a transfer. */
  }
}
