/* Saime Academy — 3D scenes (three.js): hero lanterns + pagoda island with city orbit */
import * as THREE from './vendor/three.module.min.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isLight = () => document.documentElement.dataset.theme === 'light';
const DPR = Math.min(window.devicePixelRatio || 1, 1.75);

function makeRenderer(canvas, maxDpr = DPR) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(DPR, maxDpr));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.setClearColor(0x000000, 0);
  return r;
}

/* render loop that only runs while the element is on screen and the tab is visible */
function loopWhenVisible(el, frame) {
  let on = false, seen = false, raf = 0, last = performance.now(), t = 0;
  const tick = now => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    frame(t, dt);
    if (on) raf = requestAnimationFrame(tick);
  };
  const set = v => {
    if (reduce) { frame(2, 0); return; }
    if (v === on) return; on = v;
    if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf);
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; set(seen && !document.hidden); }, { rootMargin: '120px' }).observe(el);
  document.addEventListener('visibilitychange', () => set(seen && !document.hidden));
  if (reduce) frame(2, 0);
  return () => frame(t, 0);
}

function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GLOW = radialTex([[0, 'rgba(255,214,140,1)'], [.25, 'rgba(255,150,60,.55)'], [1, 'rgba(255,90,30,0)']]);
const DOT = radialTex([[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);

const M = {
  gold: () => new THREE.MeshStandardMaterial({ color: 0xe6b24c, metalness: .75, roughness: .28 }),
  red: () => new THREE.MeshStandardMaterial({ color: 0xc62a1f, roughness: .6, flatShading: true }),
};

/* ---------- lantern ---------- */
function lantern() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 56, 32), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const phi = Math.atan2(v.z, v.x), groove = Math.pow(Math.abs(Math.cos(phi * 6)), 10);
    v.x *= 1 - .07 * groove; v.z *= 1 - .07 * groove;
    v.y *= .86; if (Math.abs(v.y) > .7) v.y = Math.sign(v.y) * (.7 + (Math.abs(v.y) - .7) * .25);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd8261c, emissive: 0xff4b14, emissiveIntensity: .7, roughness: .5 }));
  g.add(body);
  const gold = M.gold();
  const capT = new THREE.Mesh(new THREE.CylinderGeometry(.36, .5, .16, 28), gold); capT.position.y = .78; g.add(capT);
  const capB = new THREE.Mesh(new THREE.CylinderGeometry(.5, .36, .16, 28), gold); capB.position.y = -.78; g.add(capB);
  for (const y of [.42, -.42]) { const b = new THREE.Mesh(new THREE.TorusGeometry(.93 * Math.cos(Math.asin(y / .9)) * .99, .018, 6, 64), gold); b.rotation.x = Math.PI / 2; b.position.y = y * .86; g.add(b); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .03, 8, 20), gold); ring.position.y = .95; g.add(ring);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 8, 6), gold); str.position.y = 5; g.add(str);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), gold); knot.position.y = -.95; g.add(knot);
  const tas = new THREE.Mesh(new THREE.CylinderGeometry(.04, .13, .75, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xe0321f, emissive: 0x7a1206, roughness: .8, side: THREE.DoubleSide }));
  tas.position.y = -1.4; g.add(tas);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 }));
  halo.scale.setScalar(4.6);
  g.userData.halo = halo;   /* added to the scene by the caller, kept behind the lantern */
  return g;
}


/* ---------- ancient Chinese coin (round with a square hole) ---------- */
let COIN_TEX = null;
function coinTex() {
  if (COIN_TEX) return COIN_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#7a5310'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 58px "Noto Serif SC", "Songti SC", serif';
  [['通', 128, 50], ['宝', 128, 206], ['元', 206, 128], ['开', 50, 128]].forEach(([ch, px, py]) => x.fillText(ch, px, py));
  COIN_TEX = new THREE.CanvasTexture(c); COIN_TEX.colorSpace = THREE.SRGBColorSpace;
  COIN_TEX.repeat.set(.5, -.5); COIN_TEX.offset.set(.5, .5);
  return COIN_TEX;
}
function coin() {
  const sh = new THREE.Shape(); sh.absarc(0, 0, 1, 0, Math.PI * 2, false);
  const hole = new THREE.Path(), h = .26; hole.moveTo(-h, -h); hole.lineTo(h, -h); hole.lineTo(h, h); hole.lineTo(-h, h); hole.lineTo(-h, -h); sh.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 3, curveSegments: 48 });
  geo.center();
  const face = new THREE.MeshStandardMaterial({ color: 0xe9b44c, map: coinTex(), metalness: .85, roughness: .3 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xd9a23a, metalness: .9, roughness: .25 });
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, [face, edge]));
  for (const z of [.1, -.1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(.95, .045, 8, 64), edge); rim.position.z = z; g.add(rim); }
  return g;
}

/* ---------- auspicious cloud scroll (xiangyun) ---------- */
function cloudScroll() {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 2.6, r = .55 * (1 - t * .78); pts.push(new THREE.Vector3(-.9 + Math.cos(a + Math.PI) * r, Math.sin(a + Math.PI) * r * .9, 0)); }
  const tail = [new THREE.Vector3(-.35, -.5, 0), new THREE.Vector3(.4, -.55, 0), new THREE.Vector3(1.4, -.35, 0), new THREE.Vector3(2.2, -.5, 0)];
  const curve = new THREE.CatmullRomCurve3([...pts.reverse(), ...tail]);
  const m = new THREE.MeshStandardMaterial({ color: 0xe6b24c, metalness: .7, roughness: .3 });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, .05, 10, false), m));
  const c2 = curve.clone(); c2.points = c2.points.map(p => new THREE.Vector3(p.x * .7 + .6, p.y * .7 + .55, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 140, .04, 10, false), new THREE.MeshStandardMaterial({ color: 0xec3a2e, metalness: .3, roughness: .5 })));
  return g;
}

/* ---------- hero: floating 3D lanterns, coins, cloud scrolls + gold dust ---------- */
function heroScene() {
  const canvas = document.getElementById('h3d'); if (!canvas) return;
  const host = canvas.parentElement;
  let r; try { r = makeRenderer(canvas, 1.5); } catch (e) { canvas.remove(); return; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 100);
  cam.position.set(0, 0, 14);
  scene.fog = new THREE.Fog(0x07080b, 16, 34);
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1a1a, 1.1));
  const key = new THREE.DirectionalLight(0xffe0b0, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff5a2a, 1.4); rim.position.set(-6, -2, -4); scene.add(rim);

  const SPEC_D = [[.03, .8, .4, 0], [.475, .16, .44, -2], [.975, .64, .62, 0], [.8, .13, .26, -6], [.36, .95, .34, -3], [.035, .16, .3, -2]];
  const SPEC_M = [[.9, .035, .32, 0], [.8, .31, .34, -1], [.93, .4, .22, -3]];
  /* [fx, fy, radius(px at 900 high), z] */
  const COIN_D = [[.88, .9, 130, -5], [.42, .9, 46, -9], [.6, .93, 54, -5], [.015, .55, 50, -8], [.975, .3, 40, -10], [.5, .5, 60, -16]];
  const COIN_M = [[.95, .7, 70, -5], [.06, .6, 40, -8], [.5, .98, 50, -6]];
  const SCR_D = [[.12, .96, 90, -3], [.66, .975, 100, -4]];
  const SCR_M = [[.25, .985, 70, -3]];
  const deco = [];
  const L = [];
  let spec = null;
  const dust = (() => {
    const n = 140, pos = new Float32Array(n * 3), sp = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 26; pos[i * 3 + 1] = (Math.random() - .5) * 12; pos[i * 3 + 2] = -Math.random() * 6; sp[i] = .15 + Math.random() * .35; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: DOT, size: .09, color: 0xffc766, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .85 });
    const pts = new THREE.Points(geo, mat); pts.userData.sp = sp; scene.add(pts); return pts;
  })();

  let W = 0, H = 0, vw = 0, vh = 0, theme = null;
  const layout = () => {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
    r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const s = W < 900 ? SPEC_M : SPEC_D;
    if (s !== spec) { spec = s; L.forEach(l => { scene.remove(l); scene.remove(l.userData.halo); }); L.length = 0; s.forEach((d, i) => { const l = lantern(); l.userData.d = d; l.userData.ph = i * 1.7; scene.add(l); scene.add(l.userData.halo); L.push(l); }); theme = null; }
    const small = W < 900, want = small ? 'm' : 'd';
    if (deco.mode !== want) {
      deco.forEach(o => scene.remove(o)); deco.length = 0; deco.mode = want;
      (small ? COIN_M : COIN_D).forEach((d, i) => { const o = coin(); o.userData = { d, ph: i * 2.1, spin: .25 + (i % 3) * .12 }; scene.add(o); deco.push(o); });
      (small ? SCR_M : SCR_D).forEach((d, i) => { const o = cloudScroll(); o.userData = { d, ph: i * 1.3, scroll: 1 }; if (i % 2) o.scale.x = -1; scene.add(o); deco.push(o); });
    }
    deco.forEach(o => {
      const [fx, fy, rp, z] = o.userData.d, dist = cam.position.z - z;
      const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist, w = h * cam.aspect;
      o.userData.base = new THREE.Vector3((fx - .5) * w, (.5 - fy) * h, z);
      const k = rp * Math.min(1, Math.max(.7, W / 1400)) / (H / h);
      o.scale.set(Math.sign(o.scale.x || 1) * k, k, k);
    });
    L.forEach(l => {
      const [fx, fy, sc, z] = l.userData.d, dist = cam.position.z - z;
      vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist; vw = vh * cam.aspect;
      l.userData.base = new THREE.Vector3((fx - .5) * vw, (.5 - fy) * vh, z);
      const px = H / vh, f = W < 900 ? .8 : Math.min(1, Math.max(.75, W / 1400));
      l.scale.setScalar(sc * 100 * f / px); l.userData.halo.scale.setScalar(4.6 * l.scale.x);
    });
  };
  layout(); new ResizeObserver(layout).observe(host);

  let mx = 0, my = 0, cx = 0, cy = 0;
  host.addEventListener('pointermove', e => { const b = host.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - .5; my = (e.clientY - b.top) / b.height - .5; }, { passive: true });
  host.addEventListener('pointerleave', () => { mx = my = 0; });

  loopWhenVisible(host, (t, dt) => {
    const lt = isLight();
    if (lt !== theme) {
      theme = lt;
      L.forEach(l => { const m = l.userData.halo.material; m.blending = lt ? THREE.NormalBlending : THREE.AdditiveBlending; m.opacity = lt ? .22 : .6; m.needsUpdate = true; });
      scene.fog.color.set(lt ? 0xffffff : 0x07080b); scene.fog.near = lt ? 24 : 18; scene.fog.far = lt ? 70 : 42;
      dust.material.blending = lt ? THREE.NormalBlending : THREE.AdditiveBlending; dust.material.color.set(lt ? 0xd99a2b : 0xffc766); dust.material.needsUpdate = true;
    }
    cx += (mx - cx) * .04; cy += (my - cy) * .04;
    cam.position.x = cx * 1.4; cam.position.y = -cy * .9; cam.lookAt(0, 0, -2);
    deco.forEach(o => {
      const u = o.userData, b = u.base; if (!b) return;
      o.position.set(b.x + Math.sin(t * .25 + u.ph) * .2, b.y + Math.sin(t * .5 + u.ph) * .25, b.z);
      if (u.scroll) o.rotation.set(Math.sin(t * .4 + u.ph) * .25, Math.sin(t * .3 + u.ph) * .5, Math.sin(t * .35 + u.ph) * .06);
      else o.rotation.set(.35 + Math.sin(t * .3 + u.ph) * .25, t * u.spin + u.ph, Math.sin(t * .2 + u.ph) * .2);
    });
    L.forEach(l => {
      const b = l.userData.base, ph = l.userData.ph; if (!b) return;
      l.position.set(b.x + Math.sin(t * .35 + ph) * .12, b.y + Math.sin(t * .7 + ph) * .18, b.z);
      l.rotation.y = t * .25 + ph; l.rotation.z = Math.sin(t * .6 + ph) * .06;
      l.userData.halo.position.set(l.position.x, l.position.y, l.position.z - 1.3 * l.scale.x);
      l.userData.halo.material.opacity = (theme ? .22 : .6) * (.85 + .15 * Math.sin(t * 2.3 + ph * 3));
    });
    const p = dust.geometry.attributes.position, sp = dust.userData.sp;
    for (let i = 0; i < sp.length; i++) { let y = p.getY(i) + sp[i] * dt; if (y > 6) y = -6; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .5 + i) * .002); }
    p.needsUpdate = true;
    r.render(scene, cam);
  });
  canvas.classList.add('on');
}

/* ---------- pagoda pieces ---------- */
function roofGeo(rTop, rBot, h, lift) {
  const A = 64, R = 8, pos = [], idx = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R;
    for (let j = 0; j <= A; j++) {
      const th = j / A * Math.PI * 2, seg = Math.PI / 4, a = ((th % seg) + seg) % seg - seg / 2;
      const oct = Math.cos(seg / 2) / Math.cos(a);                       // octagon outline
      const corner = Math.pow(Math.abs(a) / (seg / 2), 3);               // 0 mid-edge → 1 corner
      const rad = (rTop + (rBot - rTop) * t) * oct * (1 + .08 * corner * t * t);
      const y = h * Math.pow(1 - t, 1.6) + lift * corner * Math.pow(t, 3);
      pos.push(Math.cos(th) * rad, y, Math.sin(th) * rad);
    }
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function pagoda() {
  const g = new THREE.Group(), gold = M.gold();
  const marble = new THREE.MeshStandardMaterial({ color: 0xf0e7d6, roughness: .8, flatShading: true });
  const wall = new THREE.MeshStandardMaterial({ color: 0xc8261b, roughness: .55 });
  const post = new THREE.MeshStandardMaterial({ color: 0x8c140e, roughness: .6 });
  const roof = new THREE.MeshStandardMaterial({ color: 0xe2a53a, metalness: .35, roughness: .38, side: THREE.DoubleSide });
  const under = new THREE.MeshStandardMaterial({ color: 0x1f6b5c, roughness: .7, side: THREE.DoubleSide });
  const bell = new THREE.MeshStandardMaterial({ color: 0xff5a2a, emissive: 0xff3a10, emissiveIntensity: 1.2 });
  let y = 0;
  [[2.05, .2], [1.82, .2], [1.6, .2]].forEach(([rr, h]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rr * .97, rr, h, 8), marble); m.position.y = y + h / 2; g.add(m); y += h; });
  const bells = [];
  for (let k = 0; k < 5; k++) {
    const rr = 1.12 - k * .15, h = k ? .62 : 1.0;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(rr * .94, rr, h, 8), wall); body.position.y = y + h / 2; g.add(body);
    for (let c = 0; c < 8; c++) { const a = c / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, h, 6), post); p.position.set(Math.cos(a) * rr * .99, y + h / 2, Math.sin(a) * rr * .99); g.add(p); }
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(rr * .98, rr * .98, .07, 8), gold); trim.position.y = y + h - .035; g.add(trim);
    y += h;
    const rb = rr * 1.75, rt = rr * .5, rh = .55, lift = .32;
    const top = new THREE.Mesh(roofGeo(rt, rb, rh, lift), roof); top.position.y = y - .05; g.add(top);
    const bot = new THREE.Mesh(roofGeo(rr * .95, rb * .99, .02, lift), under); bot.position.y = y - .07; g.add(bot);
    for (let c = 0; c < 8; c++) {
      const a = c / 8 * Math.PI * 2, rad = rb * 1.06;
      const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), bell); b.position.set(Math.cos(a) * rad, y + lift - .14, Math.sin(a) * rad); g.add(b); bells.push(b);
    }
    y += rh * .55;
  }
  const sp = new THREE.Group(); sp.position.y = y;
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), gold); s1.position.y = .12; sp.add(s1);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, 1.2, 8), gold); rod.position.y = .75; sp.add(rod);
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.13 - i * .015, .025, 8, 24), gold); t.rotation.x = Math.PI / 2; t.position.y = .4 + i * .14; sp.add(t); }
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa020, emissiveIntensity: 1.1 })); pearl.position.y = 1.42; sp.add(pearl);
  g.add(sp);
  g.userData.height = y + 1.5; g.userData.bells = bells;
  return g;
}

function blossomTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.06, .11, 1, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a2a, flatShading: true }));
  trunk.position.y = .5; g.add(trunk);
  const pink = new THREE.MeshStandardMaterial({ color: 0xf6a6c1, roughness: .7, flatShading: true });
  [[0, 1.2, 0, .55], [.35, 1.05, .1, .42], [-.3, 1.0, -.15, .4], [.05, 1.5, -.1, .38]].forEach(([x, y, z, s]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), pink); m.position.set(x, y, z); m.rotation.set(x * 3, y, z * 2); g.add(m); });
  g.scale.setScalar(scale); return g;
}

function cloud() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: .92 });
  [[0, 0, 0, .55], [.5, -.05, .1, .42], [-.5, -.08, 0, .4], [.2, .2, -.1, .38]].forEach(([x, y, z, s]) => { const s2 = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), m); s2.position.set(x, y, z); g.add(s2); });
  g.scale.set(1.3, .8, 1); return g;
}

function gradCap() {
  const g = new THREE.Group(), navy = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: .55 }), gold = M.gold();
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, .06, 1.1), navy); g.add(board);
  const skull = new THREE.Mesh(new THREE.CylinderGeometry(.36, .4, .32, 28), navy); skull.position.y = -.18; g.add(skull);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), gold); btn.position.y = .05; g.add(btn);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .62, 6), gold); cord.rotation.z = Math.PI / 2; cord.position.set(.29, .045, 0); g.add(cord);
  const tas = new THREE.Mesh(new THREE.CylinderGeometry(.02, .07, .36, 10), gold); tas.position.set(.57, -.15, 0); g.add(tas);
  return g;
}

/* ---------- pagoda island with city orbit ---------- */
function islandScene() {
  const stage = document.getElementById('c3d'); if (!stage) return;
  const canvas = stage.querySelector('canvas'), labels = document.getElementById('c3dl');
  const U = window.__U || [];
  const cnt = {}; U.forEach(u => cnt[u.c] = (cnt[u.c] || 0) + 1);
  const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'вуз' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'вуза' : 'вузов');
  const nEl = document.getElementById('c3dn'); if (nEl && U.length) nEl.textContent = U.length;
  const cities = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8);
  labels.innerHTML = cities.map(([c, n]) => `<button class="cchip" type="button" data-city="${c}"><b>${c}</b><span>${n} ${plural(n)}</span></button>`).join('');
  labels.addEventListener('click', e => {
    const b = e.target.closest('.cchip'); if (!b) return;
    const q = document.getElementById('q'); if (q) { q.value = b.dataset.city; q.dispatchEvent(new Event('input', { bubbles: true })); }
    document.getElementById('unis')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  let r; try { r = makeRenderer(canvas); } catch (e) { stage.classList.add('no3d'); return; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
  scene.add(new THREE.HemisphereLight(0xfff4e2, 0x3b2b2b, 1.15));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(7, 11, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff6a3d, 1.6); rim.position.set(-9, 3, -7); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9fc8ff, .5); fill.position.set(-4, -3, 8); scene.add(fill);

  const world = new THREE.Group(); scene.add(world);
  const island = new THREE.Group(); world.add(island);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.0, .45, 40), new THREE.MeshStandardMaterial({ color: 0xd9c8a6, roughness: .9, flatShading: true }));
  top.position.y = -.22; island.add(top);
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.05, .06, 40), new THREE.MeshStandardMaterial({ color: 0x4f9a6a, roughness: .9, flatShading: true }));
  grass.position.y = .02; island.add(grass);
  const rockG = new THREE.ConeGeometry(4.0, 4.6, 14, 5), rp = rockG.attributes.position;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < rp.count; i++) { const yy = rp.getY(i); if (yy < 2.2) { rp.setX(i, rp.getX(i) * (.85 + rnd() * .3)); rp.setZ(i, rp.getZ(i) * (.85 + rnd() * .3)); rp.setY(i, yy + (rnd() - .5) * .35); } }
  rockG.computeVertexNormals();
  const rock = new THREE.Mesh(rockG, new THREE.MeshStandardMaterial({ color: 0x6b5446, roughness: 1, flatShading: true }));
  rock.rotation.x = Math.PI; rock.position.y = -.45 - 2.3; island.add(rock);
  const path = new THREE.Mesh(new THREE.BoxGeometry(.9, .08, 2.2), new THREE.MeshStandardMaterial({ color: 0xefe6d4, roughness: .9 }));
  path.position.set(0, .06, 3.0); island.add(path);

  const pg = pagoda(); island.add(pg);
  [[40, 3.1, 1], [150, 3.0, .9], [215, 3.2, 1.1], [300, 3.0, .85]].forEach(([deg, rad, s]) => { const t = blossomTree(s); const a = THREE.MathUtils.degToRad(deg); t.position.set(Math.cos(a) * rad, .05, Math.sin(a) * rad); t.rotation.y = a; island.add(t); });
  [[110, 3.35], [250, 3.4]].forEach(([deg, rad]) => { const l = lantern(); l.scale.setScalar(.22); const a = THREE.MathUtils.degToRad(deg); l.position.set(Math.cos(a) * rad, 1.0, Math.sin(a) * rad); l.children.forEach(c => { if (c.geometry && c.geometry.parameters && c.geometry.parameters.height === 8) c.visible = false; }); const postM = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a22 })); postM.position.set(l.position.x, .7, l.position.z); island.add(postM); l.position.y = 1.32; island.add(l); const hh = l.userData.halo; hh.scale.setScalar(1.3); hh.position.set(l.position.x, 1.32, l.position.z); hh.material.opacity = .45; island.add(hh); });

  const cap = gradCap(); world.add(cap);

  const clouds = [];
  for (let i = 0; i < 6; i++) { const c = cloud(); const a = i / 6 * Math.PI * 2; c.userData = { a, rad: 5.2 + (i % 3) * .6, y: -1.6 + (i % 2) * 1.1, s: .7 + (i % 3) * .2 }; c.scale.multiplyScalar(c.userData.s); world.add(c); clouds.push(c); }

  const orbitR = 6.1, orbitY = .35;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(orbitR, .02, 8, 200), new THREE.MeshStandardMaterial({ color: 0xe6b24c, metalness: .6, roughness: .3, emissive: 0x5a3a00 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = orbitY; world.add(ring);
  const nodes = cities.map((_, i) => {
    const a = i / cities.length * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa020, emissiveIntensity: .9 }));
    m.position.set(Math.cos(a) * orbitR, orbitY, Math.sin(a) * orbitR); world.add(m); return m;
  });

  const petals = (() => {
    const n = 160, pos = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 16; pos[i * 3 + 1] = Math.random() * 12 - 3; pos[i * 3 + 2] = (Math.random() - .5) * 16; v.push(.25 + Math.random() * .4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: DOT, color: 0xff9ec0, size: .16, transparent: true, depthWrite: false, opacity: .9 }));
    pts.userData.v = v; scene.add(pts); return pts;
  })();

  let W = 0, H = 0;
  const fit = () => {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    r.setSize(W, H, false); cam.aspect = W / H;
    const d = 22 / Math.min(1, cam.aspect / 1.3);
    cam.position.set(0, d * .3, d); cam.lookAt(0, W < 600 ? .9 : 1.6, 0); cam.updateProjectionMatrix();
  };
  fit(); new ResizeObserver(fit).observe(stage);

  /* drag to rotate (horizontal only, so vertical page scroll still works on phones) */
  let rot = .5, vel = 0, drag = false, lx = 0, hover = 0, tilt = 0;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.cchip')) return; drag = true; lx = e.clientX; stage.classList.add('grab'); stage.setPointerCapture?.(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    const b = stage.getBoundingClientRect(); hover = (e.clientY - b.top) / b.height - .5;
    if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; vel = dx * .006; rot += vel;
  });
  const up = () => { drag = false; stage.classList.remove('grab'); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', () => { hover = 0; });

  const chips = [...labels.children], v3 = new THREE.Vector3();
  loopWhenVisible(stage, (t, dt) => {
    if (!drag) { vel *= .94; rot += vel + dt * .12; }
    world.rotation.y = rot;
    tilt += (hover * .12 - tilt) * .05; world.rotation.x = tilt;
    island.position.y = Math.sin(t * .8) * .12;
    pg.userData.bells.forEach((b, i) => b.material.emissiveIntensity = 1 + .4 * Math.sin(t * 3 + i));
    const ch = pg.userData.height;
    cap.position.set(Math.cos(t * .5) * 2.4, ch - .4 + Math.sin(t * 1.3) * .2 + island.position.y, Math.sin(t * .5) * 2.4);
    cap.rotation.set(Math.sin(t) * .25, -t * .5 + 1.2, Math.cos(t * .8) * .2);
    clouds.forEach(c => { const u = c.userData, a = u.a - t * .05; c.position.set(Math.cos(a) * u.rad, u.y + Math.sin(t * .6 + u.a) * .15, Math.sin(a) * u.rad); });
    const pp = petals.geometry.attributes.position, pv = petals.userData.v;
    for (let i = 0; i < pv.length; i++) { let y = pp.getY(i) - pv[i] * dt; if (y < -4) y = 9; pp.setY(i, y); pp.setX(i, pp.getX(i) + Math.sin(t * .9 + i) * .006); pp.setZ(i, pp.getZ(i) + Math.cos(t * .7 + i * .5) * .006); }
    pp.needsUpdate = true;
    r.render(scene, cam);
    chips.forEach((el, i) => {
      nodes[i].getWorldPosition(v3); const depth = v3.clone().applyMatrix4(cam.matrixWorldInverse).z; v3.project(cam);
      const x = (v3.x * .5 + .5) * W, y = (-v3.y * .5 + .5) * H;
      const front = THREE.MathUtils.clamp((-depth - (cam.position.length() - orbitR)) / (orbitR * 2), 0, 1);
      const k = 1 - front;
      el.style.transform = `translate(-50%,-130%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(.78 + .22 * k).toFixed(3)})`;
      el.style.opacity = (.22 + .78 * k * k).toFixed(2); el.style.zIndex = Math.round(k * 100);
    });
  });
  stage.classList.add('on');
}

try { heroScene(); } catch (e) { console.warn('3D hero disabled', e); }
try { islandScene(); } catch (e) { console.warn('3D island disabled', e); document.getElementById('c3d')?.classList.add('no3d'); }
