import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import logoURL from "./brand/logo-horizontal.png";
import { quiz } from "./rules.js";

export function room(canvas, onReady) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera();
  scene.background = new T.Color(0xffedc6);
  function group(parent, x = 0, y = 0, z = 0) {
    const o = new T.Group();
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  const fixed = group(scene),
    mats = new Map(),
    shapes = new Map();
  function mesh(p, geo, c, x, y, z) {
    if (!mats.has(c))
      mats.set(
        c,
        c.isMaterial
          ? c
          : new T.MeshStandardMaterial({ color: c, roughness: 0.78 }),
      );
    const m = new T.Mesh(geo, mats.get(c));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    return m;
  }
  function box(p, c, x, y, z, w, h, d, r = 0) {
    const key = [w, h, d, r].join();
    if (!shapes.has(key))
      shapes.set(
        key,
        r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      );
    return mesh(p, shapes.get(key), c, x, y, z);
  }
  const sphere = new T.SphereGeometry(1, 12, 9);
  function ball(p, c, x, y, z, w, h = w, d = w) {
    const m = mesh(p, sphere, c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function cone(p, c, x, y, z, a, b, h) {
    return mesh(p, new T.CylinderGeometry(a, b, h, 28), c, x, y, z);
  }
  // Bake rigid pieces into a single vertex-colour draw per moving part.
  function bake(root) {
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert(),
      parts = [],
      remove = [];
    root.traverse((o) => {
      if (!o.isMesh || o.material.map || o.material.isMeshBasicMaterial) return;
      const geo = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const col = new Float32Array(geo.attributes.position.count * 3);
      for (let j = 0; j < col.length; j += 3) o.material.color.toArray(col, j);
      geo.setAttribute("color", new T.BufferAttribute(col, 3));
      parts.push(geo);
      remove.push(o);
    });
    remove.forEach((o) => o.removeFromParent());
    if (parts.length)
      mesh(
        root,
        mergeGeometries(parts),
        new T.MeshStandardMaterial({ vertexColors: true }),
        0,
        0,
        0,
      );
  }
  function paint(w, h) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return [el.getContext("2d"), new T.MeshBasicMaterial({ map })];
  }
  const ink = 0x172431,
    wood = 0xad5526,
    gold = 0xffb51e,
    teal = 0x067977,
    white = 0xfff4d6;
  const sun = new T.DirectionalLight(0xffdfae, 3.1);
  sun.position.set(-9, 11, 1);
  sun.target.position.set(0, 0, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    near: 0.1,
    far: 35,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0003;
  scene.add(sun, sun.target, new T.HemisphereLight(0xfff6ea, 0xffcaaa, 1.65));
  const fill = new T.DirectionalLight(0xcdeaff, 1.1);
  fill.position.set(2, 4, 7);
  scene.add(fill);
  for (let i = -12; i < 12; i++)
    for (let j = -2; j < 17; j++)
      box(
        fixed,
        [0xbaa68c, 0xc9b79d, 0xc2b19b][Math.abs(i * 17 + j * 7) % 3],
        i * 1.65,
        -0.1,
        j * 1.65,
        1.637,
        0.2,
        1.637,
      );
  box(fixed, 0x92bdb0, 0, 3, -3.86, 42, 6, 0.23);
  box(fixed, 0x397d77, 0, 0.58, -3.69, 42, 1.16, 0.15);
  box(fixed, 0xe2c88d, 0, 1.2, -3.63, 42, 0.08, 0.14);
  for (const s of [-1, 1]) {
    box(fixed, 0x215954, s * 4.35, 2.62, -3.56, 4.5, 2.45, 0.2);
    for (const y of [1.38, 3.86])
      box(fixed, wood, s * 4.35, y, -3.4, 4.7, 0.13, 0.25);
    for (let j = 0; j < 4; j++)
      box(fixed, white, s * (3 + j * 0.32), 1.49, -3.27, 0.2, 0.06, 0.06);
  }
  const [ctx, screen] = paint(1024, 576);
  box(fixed, 0x131d2a, 0, 2.65, -3.37, 4.48, 2.62, 0.21, 0.09);
  box(fixed, screen, 0, 2.65, -3.245, 4.26, 2.4, 0.02);
  ball(fixed, 0x3affa6, 1.98, 1.4, -3.24, 0.03);
  const logo = new Image();
  logo.src = logoURL;
  let prev = "";
  Promise.all([
    logo.decode(),
    document.fonts.load('800 150px "Plus Jakarta Sans"'),
  ])
    .catch(() => {})
    .then(() => {
      prev = "";
      onReady?.();
    });
  function display(g) {
    const answer = g.trick?.key === "hand" && g.phase === "busy";
    const loaded = logo.complete && logo.naturalWidth;
    const key = g.question + "-" + answer + "-" + loaded;
    if (key === prev) return;
    prev = key;
    ctx.fillStyle = "#14532D";
    ctx.fillRect(0, 0, 1024, 576);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 0, 1024, 190);
    if (loaded) {
      const width = (172 * logo.naturalWidth) / logo.naturalHeight;
      ctx.drawImage(logo, (1024 - width) / 2, 8, width, 172);
    }
    ctx.fillStyle = "#FBBF24";
    ctx.fillRect(0, 190, 1024, 9);
    ctx.textAlign = "center";
    ctx.font = '800 158px "Plus Jakarta Sans", Arial';
    ctx.fillStyle = "white";
    ctx.fillText(
      quiz[g.question][0].replace("?", answer ? quiz[g.question][1] : "?"),
      512,
      383,
    );
    ctx.font = '800 78px "Plus Jakarta Sans", Arial';
    ctx.fillStyle = "#FBBF24";
    ctx.fillText(answer ? "✓ Correct!" : "Quiz  •  Raise hand", 512, 518);
    screen.map.needsUpdate = true;
  }
  // Tall grilled windows, courtyard foliage, book cupboards and trailing plants.
  const sides = group(scene);
  const glow = new T.MeshBasicMaterial({ color: 0xfff2bf });
  for (let j = 0; j < 5; j++) {
    const z = -2 + j * 3.25;
    box(sides, 0x74aaa4, -7.6, 0.55, z, 0.25, 1.1, 3.25);
    box(sides, wood, -7.55, 3, z - 1.6, 0.3, 6, 0.18);
    box(sides, white, -7.53, 1.1, z, 0.52, 0.17, 3.25);
    box(sides, glow, -8.35, 3, z, 0.05, 8, 3.26).castShadow = false;
    for (let k = 0; k < 7; k++)
      ball(
        sides,
        [0x87b53c, 0x527c40, 0xb7cf46][k % 3],
        -8.14,
        1 + k * 0.61,
        z + Math.sin(k),
        0.42,
        0.65,
        0.72,
      );
    for (let k = 0; k < 6; k++)
      box(sides, ink, -7.55, 1.6 + k * 0.71, z, 0.06, 0.045, 3.24);
    box(sides, wood, 7.75, 1.45, z, 1.1, 2.9, 3.15);
    for (let k = 0; k < 3; k++) {
      box(sides, 0xd18745, 7.11, k * 0.91 + 0.2, z, 0.32, 0.095, 3.13);
      for (let n = 0; n < 12; n++)
        box(
          sides,
          [teal, white, 0xac3323, gold, 0x364886][(k + j + n) % 5],
          7.1,
          k * 0.91 + 0.55,
          z - 1.32 + n * 0.235,
          0.32,
          0.55 + 0.12 * Math.sin(n),
          0.21,
        );
    }
  }
  const furniture = group(scene);
  function plant(x, z) {
    cone(furniture, 0xbc4c29, x, 0.4, z, 0.45, 0.29, 0.8);
    cone(furniture, 0xe07f46, x, 0.76, z, 0.49, 0.48, 0.17);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4;
      const leaf = ball(
        furniture,
        [0x206940, 0x69a53b, 0x95bb38][j % 3],
        x + 0.32 * Math.cos(a),
        1.12 + j * 0.03,
        z + 0.32 * Math.sin(a),
        0.17,
        0.64,
        0.21,
      );
      leaf.rotation.z = -Math.cos(a);
      leaf.rotation.x = Math.sin(a);
    }
  }
  plant(-6.1, -2.2);
  plant(6, 4);
  plant(-6.1, 6);
  box(furniture, wood, 4.45, 0.68, -2.1, 2.34, 1.36, 1.1);
  box(furniture, 0xe39348, 4.45, 1.39, -2.1, 2.58, 0.12, 1.3, 0.04);
  for (let i = 0; i < 5; i++)
    box(
      furniture,
      [teal, white, 0xbc4638][i % 3],
      4,
      1.51 + i * 0.1,
      -2,
      0.88,
      0.1,
      0.65,
    ).rotation.y = i * 0.17;
  ball(furniture, 0x329eca, 5.1, 2, -2, 0.43);
  for (let i = 0; i < 5; i++)
    ball(
      furniture,
      0x83b549,
      5.1 + 0.3 * Math.cos(i * 2),
      2 + 0.3 * Math.sin(i * 2),
      -1.78,
      0.15,
      0.16,
      0.13,
    );
  cone(furniture, ink, 5.1, 1.54, -2, 0.08, 0.28, 0.18);
  // Fan the two side walls out towards the viewer.
  bake(furniture);
  sides.children.forEach((o) => {
    const sign = Math.sign(o.position.x);
    o.position.x += sign * (o.position.z - 1.2) * 0.31;
    o.rotation.y = sign * 0.302;
    o.scale.z *= 1.055;
  });
  // Chalk diagrams and the classroom clock.
  for (const sign of [-1, 1]) {
    const [chalk, face] = paint(640, 340);
    chalk.fillStyle = "#20564e";
    chalk.fillRect(0, 0, 640, 340);
    chalk.fillStyle = "#fdf3c7";
    chalk.font = "italic bold 56px Georgia";
    chalk.fillText(sign < 0 ? "Class VII • B" : "Maths", 60, 85);
    chalk.font = "italic 48px Georgia";
    chalk.fillText(sign < 0 ? "29 December" : "a² + b² = c²", 60, 160);
    chalk.strokeStyle = "#fdf3c7";
    chalk.lineWidth = 4;
    chalk.beginPath();
    chalk.moveTo(55, 99);
    chalk.lineTo(370, 96);
    chalk.stroke();
    chalk.beginPath();
    chalk.moveTo(395, 280);
    chalk.lineTo(395, 120);
    chalk.lineTo(577, 280);
    chalk.closePath();
    chalk.stroke();
    chalk.fillText("90°", 402, 265);
    box(fixed, face, sign * 4.38, 2.62, -3.435, 4.23, 2.32, 0.01);
  }
  for (const [r, c, z] of [
    [0.44, ink, -3.21],
    [0.38, white, -3.17],
  ]) {
    const clock = cone(fixed, c, 5.84, 3.24, z, r, r, 0.08);
    clock.rotation.x = Math.PI / 2;
  }
  box(fixed, ink, 5.84, 3.38, -3.11, 0.036, 0.29, 0.04);
  box(fixed, ink, 5.73, 3.24, -3.11, 0.25, 0.04, 0.04);
  bake(fixed);
  bake(sides);
  const people = [];
  function person(i) {
    const adult = i === 12,
      girl = adult || [0, 2, 4, 6, 8].includes(i),
      root = group(scene);
    const skin = [0xc16c3e, 0x965033, 0xe49a60, 0xb96236, 0x8e492c][i % 5],
      hair = [0x21191d, 0x241a16, 0x121622][i % 3];
    const shirt = adult ? teal : 0x71b7fa;
    if (!adult) {
      for (const x of [-0.77, 0.77])
        for (const z of [-0.38, 0.38])
          box(root, ink, x, 0.51, z, 0.085, 1.02, 0.085);
      box(root, wood, 0, 0.79, 0, 1.64, 0.21, 0.84);
      box(root, 0xe99b51, 0, 1, 0, 1.87, 0.14, 1.13, 0.055);
      for (let j = 0; j < 4; j++)
        box(root, 0xc77d3b, 0, 1.071, -0.4 + j * 0.25, 1.8, 0.004, 0.012);
      for (const x of [-0.24, 0.24]) {
        box(root, white, x, 1.086, -0.14, 0.47, 0.028, 0.61).rotation.z =
          x * 0.12;
        for (let l = 0; l < 5; l++)
          box(root, 0x84a4b8, x, 1.111, -0.33 + l * 0.085, 0.34, 0.008, 0.012);
      }
      box(
        root,
        i % 2 ? gold : 0xd43330,
        0.64,
        1.11,
        -0.17,
        0.05,
        0.05,
        0.54,
      ).rotation.y = 0.23;
      box(root, wood, 0, 0.59, 0.79, 1.04, 0.16, 0.82, 0.05);
      for (const x of [-0.42, 0.42])
        box(root, ink, x, 0.64, 1.12, 0.065, 1.28, 0.065);
      box(root, 0xa95627, 0, 1.06, 1.13, 1.08, 0.31, 0.1, 0.04);
      const bag = [0x245985, 0x9c3832, 0x315d53, gold][i % 4];
      box(root, bag, 0.95, 0.48, 0.41, 0.38, 0.86, 0.7, 0.13);
      box(root, ink, 0.95, 0.4, 0.76, 0.32, 0.41, 0.12, 0.05);
      box(root, white, 0.95, 0.44, 0.825, 0.19, 0.04, 0.01);
    }
    const body = group(root, 0, adult ? 0.64 : 0, adult ? 0 : 0.67);
    cone(body, shirt, 0, 1.03, 0, 0.38, 0.32, 0.79);
    cone(body, white, 0, 1.4, 0, 0.24, 0.34, 0.13);
    if (adult) {
      cone(body, gold, 0, 0.2, 0, 0.32, 0.58, 1.66);
      cone(body, teal, 0, -0.48, 0, 0.555, 0.57, 0.09);
      box(body, gold, 0, 1.03, 0.28, 0.38, 1.15, 0.19, 0.06).rotation.z = -0.73;
      box(body, gold, 0.41, 0.62, -0.09, 0.26, 1.65, 0.59, 0.07);
    } else {
      box(body, ink, 0, 1.14, -0.36, 0.105, 0.49, 0.06);
      for (const x of [-0.22, 0.22])
        ball(body, ink, x, 0.63, -0.21, 0.16, 0.14, 0.38);
    }
    {
      ball(body, shirt, -0.39, 1.25, 0, 0.17, 0.2, 0.19);
      ball(body, skin, -0.42, 1.13, adult ? 0.17 : -0.24, 0.116, 0.12, 0.32);
      if (adult) {
        box(
          body,
          0x852d1f,
          -0.47,
          1.12,
          0.44,
          0.47,
          0.66,
          0.09,
          0.025,
        ).rotation.z = 0.18;
        box(body, white, -0.47, 1.22, 0.495, 0.32, 0.13, 0.018).rotation.z =
          0.18;
        ball(body, skin, -0.52, 0.96, 0.49, 0.145, 0.09, 0.09);
        for (let j = 0; j < 9; j++)
          ball(body, teal, 0.315 - j * 0.082, 1.48 - j * 0.095, 0.39, 0.032);
      }
    }
    bake(root);
    const arm = group(body, 0.44, 1.25, 0);
    ball(arm, shirt, 0, 0, 0, 0.17, 0.2, 0.19);
    ball(arm, skin, 0.06, -0.05, -0.32, 0.115, 0.12, 0.37);
    ball(arm, skin, 0.07, -0.05, -0.76, 0.145, 0.09, 0.2);
    for (let j = 0; j < 4; j++)
      ball(arm, skin, j * 0.058 - 0.02, -0.05, -0.96, 0.033, 0.05, 0.14);
    bake(arm);
    const head = group(body, 0, 1.83, 0);
    ball(head, skin, 0, 0, 0, 0.47, 0.5, 0.45);
    ball(head, hair, 0, 0.17, -0.08, 0.505, 0.44, 0.47);
    ball(head, skin, 0, -0.07, 0.448, 0.064, 0.055, 0.048);
    for (const s of [-1, 1]) {
      ball(head, skin, 0.455 * s, -0.05, 0, 0.094, 0.125, 0.08);
      ball(head, white, 0.184 * s, 0.015, 0.409, 0.108, 0.123, 0.048);
      ball(head, hair, 0.18 * s, 0.013, 0.453, 0.065, 0.083, 0.026);
      ball(head, 0xffffff, 0.163 * s, 0.045, 0.48, 0.021);
      ball(head, hair, 0.18 * s, 0.167, 0.41, 0.128, 0.029, 0.031).rotation.z =
        s * (adult ? 0.35 : -0.12);
      if (adult || i % 4 === 1) {
        mesh(
          head,
          new T.TorusGeometry(0.154, 0.017, 6, 18),
          ink,
          0.18 * s,
          0.016,
          0.49,
        );
        box(head, ink, 0, 0.035, 0.49, 0.064, 0.027, 0.024);
      }
      if (girl) {
        ball(head, gold, 0.46 * s, -0.17, 0.06, 0.043);
        if (!adult) {
          for (let k = 0; k < 4; k++)
            ball(
              head,
              hair,
              s * (0.41 + 0.025 * (k % 2)),
              -0.15 - k * 0.148,
              -0.27,
              0.115,
              0.14,
              0.125,
            );
          ball(
            head,
            i === 2 ? gold : 0xe23331,
            0.42 * s,
            -0.52,
            -0.28,
            0.135,
            0.06,
            0.14,
          );
        }
      }
    }
    if (adult) {
      ball(head, hair, 0, 0.45, -0.38, 0.315);
      ball(head, 0xc02022, 0, 0.195, 0.435, 0.044);
    }
    for (let j = -3; j <= 3; j++)
      ball(
        head,
        hair,
        j * 0.115,
        0.365 - 0.012 * j * j + 0.05 * Math.sin(j + i),
        0.23,
        0.15,
        girl ? 0.14 : 0.19,
        0.16,
      );
    if (!girl)
      for (let j = 0; j < 10; j++)
        ball(
          head,
          hair,
          0.34 * Math.sin(j * 2),
          0.44 + 0.07 * Math.cos(j * i),
          0.29 * Math.cos(j * 2),
          0.147,
        );
    mesh(
      head,
      new T.TorusGeometry(0.085, 0.021, 5, 16, Math.PI),
      0x692326,
      0,
      adult ? -0.24 : -0.165,
      adult ? 0.411 : 0.449,
    ).rotation.z = adult ? 0 : Math.PI;
    bake(head);
    return { root, arm, head, body };
  }
  for (let i = 0; i < 13; i++) people.push(person(i));
  const teacher = people[12];
  let width, height, scale, gap, angle, cy;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    const ratio = width / height;
    gap = T.MathUtils.clamp(ratio * 2.65, 2.37, 4.2);
    // Keep row pitch above the 44 px minimum across the compact rail breakpoint.
    const compact = T.MathUtils.smoothstep(height, 280, 335);
    angle = T.MathUtils.lerp(1.04, ratio < 0.85 ? 0.91 : 0.69, compact);
    const top = -3.55 * Math.sin(angle) - 4.05 * Math.cos(angle);
    const bottom = 9.05 * Math.sin(angle);
    cy = (top + bottom) / 2;
    scale = Math.min(height / (bottom - top), width / (2 * gap + 2.55));
    Object.assign(cam, {
      left: -width / scale / 2,
      right: width / scale / 2,
      top: height / scale / 2,
      bottom: -height / scale / 2,
      near: 0.1,
      far: 90,
    });
    cam.position.set(
      0,
      30 * Math.sin(angle),
      30 * Math.cos(angle) + cy / Math.sin(angle),
    );
    cam.rotation.x = -angle;
    cam.updateProjectionMatrix();
    people
      .slice(0, 12)
      .forEach(({ root }, i) =>
        root.position.set(((i % 3) - 1) * gap, 0, Math.floor(i / 3) * 2.5),
      );
    renderer.shadowMap.needsUpdate = true;
    return people
      .slice(0, 12)
      .map(({ root }) => [
        width / 2 + root.position.x * scale,
        height / 2 + (root.position.z * Math.sin(angle) - 0.74 - cy) * scale,
        scale,
        2.5 * Math.sin(angle) * scale,
      ]);
  }
  const shadowPosition = new T.Vector3();
  let last = 0;
  function draw(g, t, gentle, scare, force) {
    // Leave headroom for jitter between 60 Hz callbacks. Coalesce immediate input redraws.
    if (!force && t - last < 11) return;
    const elapsed = t - last;
    last = t;
    display(g);
    const active = g.trick?.source,
      side = (g.watch[0] % 3) - 1;
    const walk = g.phase === "busy" && g.trick.repeat;
    const x = walk ? (side || -1) * gap * 0.52 : (side || -1) * gap * 0.54;
    const z = walk ? Math.floor(active / 3) * 2.5 - 0.6 : -1.48;
    const k = gentle || force ? 1 : Math.min(1, 1 - Math.exp(-elapsed / 150));
    teacher.root.position.lerp(new T.Vector3(x, 0, z), k);
    // Keep the classroom cached while stationary, update during aisle crossings.
    if (
      force ||
      shadowPosition.distanceToSquared(teacher.root.position) > 0.003
    ) {
      renderer.shadowMap.needsUpdate = true;
      shadowPosition.copy(teacher.root.position);
    }
    teacher.head.rotation.y +=
      ((side || 0.6) * 0.52 - teacher.head.rotation.y) * k;
    teacher.head.rotation.x = -0.22;
    teacher.head.rotation.z = gentle ? 0 : 0.025 * Math.sin(t * 0.003);
    teacher.arm.rotation.x = scare ? 2.68 : 3.62;
    people.slice(0, 12).forEach(({ head, arm }, i) => {
      const selected = g.focus === i || active === i || i === g.goal;
      const yaw = selected
        ? ((i % 3) - 1) * -0.32
        : Math.PI + 0.26 * Math.sin(i * 3);
      head.rotation.y += (yaw - head.rotation.y) * Math.min(1, k * 1.5);
      head.rotation.x +=
        ((selected ? -0.44 : 0.14) - head.rotation.x) * Math.min(1, k * 1.5);
      head.rotation.z = gentle ? 0 : 0.075 * Math.sin(t * 0.002 + i);
      arm.rotation.order = "ZXY";
      arm.rotation.z +=
        ((i === active && g.trick.key === "hand" ? -0.65 : 0) -
          arm.rotation.z) *
        Math.min(1, k * 2);
      arm.rotation.x +=
        ((i === active
          ? { hand: 1.65, cough: 0.88, pen: -1 }[g.trick.key]
          : 0) -
          arm.rotation.x) *
        Math.min(1, k * 2);
    });
    if (scare) {
      const pos = teacher.root.position.clone();
      pos.y = 2.47;
      cam.zoom = Math.min(6.6, width / scale / 1.65);
      cam.position.x = pos.x;
      cam.position.z = pos.z + 30;
      cam.position.y = pos.y + 2;
      cam.rotation.x = -0.066;
      teacher.head.rotation.set(0, 0, -0.09);
    } else {
      cam.zoom = 1;
      cam.rotation.x = -angle;
      cam.position.set(
        0,
        30 * Math.sin(angle),
        30 * Math.cos(angle) + cy / Math.sin(angle),
      );
    }
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  }
  // The campaign shares the original desk meshes. Static beats need a draw only
  // when a patrol or a pose changes, not every time the HUD ticks.
  const extras = [],
    staff = [teacher];
  const pupils = people.slice(0, 12);
  const clone = (base, tint) => {
    const root = base.root.clone();
    if (tint)
      root.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.material.color.set(tint);
        }
      });
    scene.add(root);
    extras.push(root);
    const body = root.children[0];
    return { root, body, arm: body.children[0], head: body.children[1] };
  };
  function classroom(p, turn, focus, cover) {
    const size = p.cols * p.rows;
    while (pupils.length < size) pupils.push(clone(pupils[pupils.length % 12]));
    while (staff.length < p.staff)
      staff.push(
        clone(teacher, [0xffffff, 0xff9bcf, 0x99bbff, 0xc5ff94][staff.length]),
      );
    sides.visible = p.cols <= 4;
    furniture.visible = p.cols <= 4 && p.staff === 1;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    const a = 1.02,
      pitch = 2.5 * Math.sin(a);
    const top = 5.12,
      bottom = (p.rows - 1) * pitch + 1.4;
    const s = Math.min(w / (p.cols * 2.52 + 0.5), h / (top + bottom));
    const center = (bottom - top) / 2;
    Object.assign(cam, {
      left: -w / s / 2,
      right: w / s / 2,
      top: h / s / 2,
      bottom: -h / s / 2,
      zoom: 1,
      near: 0.1,
      far: 90,
    });
    cam.position.set(
      0,
      30 * Math.sin(a),
      30 * Math.cos(a) + (center - 0.48) / Math.sin(a),
    );
    cam.rotation.x = -a;
    cam.updateProjectionMatrix();
    const points = [];
    pupils.forEach(({ root, head, arm }, i) => {
      root.visible = i < size;
      if (!root.visible) return;
      const x = ((i % p.cols) - (p.cols - 1) / 2) * 2.52,
        z = Math.floor(i / p.cols) * 2.5;
      root.position.set(x, 0, z);
      head.rotation.set(
        i === focus ? -0.4 : 0,
        i === focus ? -0.12 : Math.PI + 0.14 * Math.sin(i),
        0,
      );
      arm.rotation.set(i === focus && cover ? 1.2 : 0, 0, 0);
      points.push([
        w / 2 + x * s,
        h / 2 + (z * Math.sin(a) - center) * s,
        2.28 * s,
        (pitch - 0.12) * s,
      ]);
    });
    staff.forEach(({ root, head }, j) => {
      root.visible = j < p.staff;
      if (!root.visible) return;
      const lane = p.patrol[turn % 12][j].cells[0] ?? 0;
      const pos =
        p.staff === 1
          ? ((lane % p.cols) - (p.cols - 1) / 2) * 1.75
          : (j - (p.staff - 1) / 2) * 3.3;
      root.position.set(pos, 0, -1.86);
      head.rotation.set(
        -0.22,
        Math.sign((lane % p.cols) - (p.cols - 1) / 2) * 0.46,
        0,
      );
    });
    display({ question: turn % quiz.length, phase: "look" });
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, cam);
    return points;
  }
  function leaveClass() {
    sides.visible = furniture.visible = true;
    extras.forEach((o) => (o.visible = false));
    teacher.root.position.set(0, 0, -1.48);
  }
  return { resize, draw, classroom, leaveClass };
}
