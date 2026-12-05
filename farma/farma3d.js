// Farma Julii w 3D — otwiera się po kliknięciu obrazka farmy.
// Buduje scenę z aktualnego stanu gry (pole, dom, młyn, maszyny, zwierzęta) w Three.js.
import * as THREE from '../lib/three/three.module.min.js';
import { OrbitControls } from '../lib/three/OrbitControls.js';

let active = null;

export function open(G) {
  if (active) return;
  active = build(G);
}

function build(G) {
  const { S, C, ANI, HOME, M, HOUSE, produce, iName } = G;
  const now = Date.now();
  const P = G.pogoda || { phase: (h => h < 6 || h >= 21 ? 'night' : h < 8 || h >= 18 ? 'twilight' : 'day')(new Date().getHours()), wk: 'clear', cloud: 0, wind: 0 };
  const night = P.phase === 'night', dusk = P.phase === 'twilight', wk = P.wk || 'clear';
  const grey = ['cloudy', 'fog', 'drizzle', 'rain', 'snow', 'storm'].includes(wk), wet = ['drizzle', 'rain', 'storm'].includes(wk);

  /* ---------- nakładka ---------- */
  const ov = document.createElement('div');
  ov.id = 'f3d';
  ov.innerHTML = `<style>
#f3d{position:fixed;inset:0;z-index:60;background:#000;touch-action:none}
#f3d canvas{display:block;width:100%;height:100%}
#f3d .top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px;background:linear-gradient(rgba(0,0,0,.45),transparent);color:#fff;font:600 20px Fredoka,system-ui,sans-serif;pointer-events:none}
#f3d .top span{flex:1;text-shadow:0 2px 4px rgba(0,0,0,.5)}
#f3d button{pointer-events:auto;border:0;border-radius:14px;min-width:46px;min-height:46px;font:800 20px Nunito,system-ui,sans-serif;background:rgba(255,250,240,.92);color:#2e2216;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.3)}
#f3d .hint{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(30,22,14,.72);color:#fff;font:700 13px Nunito,system-ui,sans-serif;padding:8px 14px;border-radius:12px;text-align:center;max-width:92vw;transition:opacity .4s;pointer-events:none}
#f3d .lab{position:absolute;transform:translate(-50%,-120%);background:#fffaf1;color:#2e2216;font:800 14px Nunito,system-ui,sans-serif;padding:7px 12px;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap;display:none}
#f3d .load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:700 18px Nunito,system-ui,sans-serif}
</style>
<div class="load">Buduję farmę w 3D…</div>
<div class="top"><span>Farma Julii w 3D</span><button type="button" data-x aria-label="Zamknij widok 3D">✕</button></div>
<div class="hint">Przeciągnij, żeby obracać · dwa palce lub kółko myszy: przybliż · stuknij coś, żeby zobaczyć nazwę</div>
<div class="lab"></div>`;
  document.body.appendChild(ov);
  const hint = ov.querySelector('.hint'), lab = ov.querySelector('.lab');
  setTimeout(() => hint.style.opacity = '0', 6000);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    ov.querySelector('.load').textContent = 'To urządzenie nie obsługuje grafiki 3D.';
    ov.querySelector('[data-x]').onclick = () => { ov.remove(); active = null; };
    return {};
  }
  ov.querySelector('.load').remove();
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = night ? 0.9 : 1.05;
  ov.insertBefore(renderer.domElement, ov.firstChild);

  const scene = new THREE.Scene();
  let skyTop = night ? 0x0b1430 : dusk ? 0x6d8fd0 : 0x5fb0ec, skyBot = night ? 0x2a3a66 : dusk ? 0xf6b98a : 0xcfeaff;
  if (grey) { skyTop = night ? 0x1a1f2a : wk === 'storm' ? 0x4a525c : wk === 'snow' ? 0xb7c2cc : 0x8a97a3; skyBot = night ? 0x2c3340 : wk === 'storm' ? 0x6a727c : wk === 'snow' ? 0xdfe6eb : 0xb9c4cc; }
  scene.fog = new THREE.Fog(skyBot, wk === 'fog' ? 45 : grey ? 85 : 95, wk === 'fog' ? 120 : grey ? 175 : 200);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  camera.position.set(-6, 24, 34);

  /* ---------- niebo ---------- */
  {
    const g = new THREE.SphereGeometry(200, 32, 16);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: new THREE.Color(skyTop) }, b: { value: new THREE.Color(skyBot) } },
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){float t=clamp(p.y*1.6+.08,0.,1.);gl_FragColor=vec4(mix(b,a,t),1.);}'
    });
    scene.add(new THREE.Mesh(g, m));
    if (night && !grey) {
      const pts = [], n = 500;
      for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.random() * 1.2 + .15, r = 190; pts.push(Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r, Math.sin(th) * Math.cos(ph) * r); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, fog: false })));
    }
  }

  /* ---------- oświetlenie od nieba ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  { const es = new THREE.Scene(); scene.children.forEach(o => { if (o.isMesh && o.material && o.material.isShaderMaterial) es.add(o.clone()); });
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(150, 16), new THREE.MeshBasicMaterial({ color: night ? 0x1c2a18 : wk === 'snow' ? 0xdfe8ee : 0x4f7a32 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1; es.add(gnd);
    scene.environment = pmrem.fromScene(es, 0.04).texture; scene.environmentIntensity = night ? .35 : .65; }

  /* ---------- światło ---------- */
  scene.add(new THREE.HemisphereLight(night ? 0x6677bb : 0xdff1ff, night ? 0x24241a : 0x6a7d3a, night ? 0.55 : 0.45));
  const sun = new THREE.DirectionalLight(night ? 0x9fb4ff : dusk ? 0xffc48a : 0xfff3dc, night ? (grey ? 0.25 : 0.6) : grey ? 0.9 : 2.4);
  sun.position.set(night ? -20 : dusk ? 40 : -25, night ? 35 : dusk ? 18 : 42, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 140 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun);
  {
    let disc;
    if (night && G.moonPath) { // księżyc w aktualnej fazie (tekstura z tym samym kształtem co w 2D)
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
      c.fillStyle = 'rgba(201,207,224,.35)'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill();
      c.fillStyle = '#f4f1d0'; c.fill(new Path2D(G.moonPath(64, 64, 56, G.moonPhase())));
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true, depthWrite: false })); disc.scale.set(16, 16, 1);
    } else disc = new THREE.Mesh(new THREE.SphereGeometry(night ? 4 : 6, 24, 12), new THREE.MeshBasicMaterial({ color: night ? 0xf4f1d0 : 0xffe27a, fog: false }));
    disc.position.copy(sun.position).normalize().multiplyScalar(180);
    if (night && disc.isSprite) { disc.material.opacity = { cloudy: .6, drizzle: .4, rain: .35, snow: .4, storm: .3, fog: .25 }[wk] ?? 1; scene.add(disc); } // księżyc zawsze w nocy
    else if (!grey) scene.add(disc);
  }

  /* ---------- pomocnicze ---------- */
  const matCache = new Map();
  const mat = (color, o = {}) => {
    const k = color + JSON.stringify(o);
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, flatShading: !!o.flat, transparent: !!o.t, opacity: o.t ?? 1 }));
    return matCache.get(k);
  };
  const mesh = (geo, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
  const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat(c, o), x, y, z);
  const cyl = (rt, rb, h, c, x, y, z, seg = 12, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c, o), x, y, z);
  const sph = (r, c, x, y, z, o, seg = 14) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .7 | 0)), mat(c, o), x, y, z);
  const cone = (r, h, c, x, y, z, seg = 10, o) => mesh(new THREE.ConeGeometry(r, h, seg), mat(c, o), x, y, z);
  const group = (label, ...kids) => { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); if (label) g.userData.label = label; return g; };
  const roof = (w, d, h, c) => { // dach dwuspadowy: graniastosłup trójkątny wzdłuż osi x
    const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.lineTo(-d / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    return mesh(g, mat(c, { flat: true }));
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const winMat = night ? { e: 0xffc65a, ei: 1.4 } : { r: 0.2, m: 0.1 };
  const WIN = night ? 0xffd77a : 0x9fd3f0;

  // tekstury z rysunków gry (te same ikonki co w 2D)
  const iconTex = (inner, bg = '#fff8e6') => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => { const c = cv.getContext('2d'); c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.drawImage(img, 14, 14, 100, 100); t.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="128" height="128">${inner}</svg>`);
    return t;
  };
  const noiseTex = (base, spots, n, size = 256, rep = 12) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
    c.fillStyle = base; c.fillRect(0, 0, size, size);
    for (let i = 0; i < n; i++) { c.fillStyle = spots[i % spots.length]; c.globalAlpha = rnd(.15, .5); c.beginPath(); c.arc(rnd(0, size), rnd(0, size), rnd(1, 3.2), 0, 7); c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };

  const pickables = [], animated = [], dbgAnimals = []; let frozen = false;
  // świąteczne lampki: jeden wspólny efekt migania dla wszystkich
  const XLC = [0xff4d4d, 0xffd23f, 0x4dd2ff, 0x7dff6a, 0xff7ad9], xBulbs = [], bulbMats = XLC.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 })), bulbGeo = new THREE.SphereGeometry(.08, 8, 6);
  const xBulb = (parent, x, y, z, i, r = 1) => { const b = new THREE.Mesh(bulbGeo, bulbMats[i % 5]); b.position.set(x, y, z); b.scale.setScalar(r); parent.add(b); return b; };
  const xLine = (parent, x0, y0, z0, x1, y1, z1, step = .42, r = 1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / step)); for (let i = 0; i <= n; i++) xBulb(parent, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, z0 + (z1 - z0) * i / n, i, r); };
  const xWreath = (parent, x, y, z, r = .3) => { parent.add(mesh(new THREE.TorusGeometry(r, r * .34, 8, 20), mat(0x2f7a3a, { flat: true }), x, y, z)); parent.add(box(r * .8, r * .45, .05, 0xd62f3a, x, y - r, z + .05)); for (let i = 0; i < 5; i++) parent.add(sph(r * .15, i % 2 ? 0xffd23f : 0xff4d4d, x + Math.cos(i * 1.26) * r, y + Math.sin(i * 1.26) * r, z + .06, {}, 6)); };
  if (G.xmas) animated.push(() => { const t = performance.now() / 420; bulbMats.forEach((m, i) => m.emissiveIntensity = .5 + 1.4 * (Math.sin(t + i * 1.25) * .5 + .5)); });

  /* ---------- teren ---------- */
  {
    const g = new THREE.PlaneGeometry(240, 240, 120, 120); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
      const hills = d > 34 ? Math.pow((d - 34) / 30, 1.6) * (5 + 3 * Math.sin(x * .07) + 2.5 * Math.cos(z * .09)) : 0;
      const onPath = (Math.abs(x - 6.3) < 2.4 && z > -17 && z < 25) || (Math.abs(z + 6.8) < 2.4 && x > -21 && x < 15);
      p.setY(i, hills + (onPath ? 0 : Math.sin(x * .3) * Math.cos(z * .27) * .06));
    }
    g.computeVertexNormals();
    const grass = new THREE.MeshStandardMaterial({ map: wk === 'snow' ? noiseTex(night ? '#9aa8b4' : '#eef3f6', ['#ffffff', '#dfe8ee', '#cfdbe4'], 1500, 256, 40) : noiseTex(night ? '#3c6a2e' : '#6fae3d', ['#86c24f', '#5d9a30', '#9bd060', '#4f8a2a'], 2600, 256, 40), roughness: 1 });
    const ground = mesh(g, grass, 0, 0, 0, false); ground.receiveShadow = true; scene.add(ground);
    // ścieżki
    const pathM = new THREE.MeshStandardMaterial({ map: noiseTex('#cdb38a', ['#b89a6c', '#e0caa2', '#a88a5c'], 900, 128, 6), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pa = mesh(new THREE.PlaneGeometry(3, 40), pathM, 6.3, .035, 4, false); pa.rotation.x = -Math.PI / 2; scene.add(pa);
    const pb = mesh(new THREE.PlaneGeometry(34, 3), pathM, -3, .037, -6.8, false); pb.rotation.x = -Math.PI / 2; scene.add(pb);
    // latarnie: ciepłe światło na ścieżkach (mocniejsze o zmierzchu, w nocy i przy złej pogodzie)
    const dim = night ? 1 : dusk || grey ? .7 : .28;
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,214,140,.95)'); gr.addColorStop(.45, 'rgba(255,190,100,.35)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
    const glowT = new THREE.CanvasTexture(gc); glowT.colorSpace = THREE.SRGBColorSpace;
    const glowM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: .75 * dim, blending: THREE.AdditiveBlending, depthWrite: false });
    const headM = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc96a, emissiveIntensity: .4 + 1.6 * dim });
    const lamp = (x, z, rot) => { const face = 1;
      const l = new THREE.Group(); l.userData.label = 'Latarnia';
      l.add(cyl(.07, .1, 2.8, 0x2e3a33, 0, 1.4, 0, 8)); l.add(cyl(.16, .2, .18, 0x2e3a33, 0, .09, 0, 8));
      l.add(box(.06, .06, .55, 0x2e3a33, 0, 2.75, .25 * face));
      const head = mesh(new THREE.CylinderGeometry(.13, .2, .32, 8), headM, 0, 2.55, .5 * face); l.add(head); l.add(cone(.24, .18, 0x2e3a33, 0, 2.78, .5 * face, 8));
      if (G.xmas) { for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(.105, .03, 6, 12), mat(i % 2 ? 0xffffff : 0xd62f3a), 0, .5 + i * .38, 0, false); r.rotation.x = Math.PI / 2; r.rotation.y = .4; l.add(r); } l.add(box(.32, .16, .06, 0xd62f3a, 0, 2.3, .09)); }
      const pool = mesh(new THREE.PlaneGeometry(5.5, 5.5), glowM, 0, .05, .5 * face, false); pool.rotation.x = -Math.PI / 2; pool.receiveShadow = false; l.add(pool);
      l.position.set(x, 0, z); l.rotation.y = rot; l.traverse(o => { if (o.isMesh && o !== pool) o.castShadow = true; }); scene.add(l); pickables.push(l);
    };
    [-12, -5.5, 1, 7.5, 14, 20.5].forEach((z, i) => i % 2 ? lamp(8.2, z, -Math.PI / 2) : lamp(4.4, z, Math.PI / 2)); // wzdłuż ścieżki do bramy
    [-18, -10.5, -3, 4.5].forEach((x, i) => i % 2 ? lamp(x, -4.9, Math.PI) : lamp(x, -8.7, 0)); // ścieżka między domem a młynem
    // staw
    const pond = mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshStandardMaterial({ color: night ? 0x1d3a66 : 0x4aa3df, roughness: .15, metalness: .2 }), -21, .04, 13, false);
    pond.rotation.x = -Math.PI / 2; pond.userData.label = 'Staw'; scene.add(pond); pickables.push(pond);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; scene.add(sph(rnd(.35, .6), 0x9a958a, -21 + Math.cos(a) * 4.5, .1, 13 + Math.sin(a) * 4.5, { flat: true }, 6)); }
  }

  /* ---------- kępki trawy ---------- */
  if (wk !== 'snow') {
    const N = 2600, tg = new THREE.ConeGeometry(.045, .3, 3); tg.translate(0, .15, 0);
    const tm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), tufts = new THREE.InstancedMesh(tg, tm, N);
    const o = new THREE.Object3D(), col = new THREE.Color(), free = (x, z) => !((Math.abs(x) < 5.4 && z > -7.6 && z < 5.6) || (Math.abs(x - 6.3) < 1.9 && z > -17 && z < 25) || (z > -8.8 && z < -4.8 && x > -21 && x < 15) ||
      (x > 9 && x < 24.5 && z > -3.6 && z < 18.6) || (x > 3 && x < 24 && z < -6) || (x > -22 && x < -10.5 && z > -6 && z < 17) || Math.hypot(x + 21, z - 13) < 5 || Math.hypot(x + 11, z + 13) < 4.5);
    let n = 0;
    for (let tries = 0; n < N && tries < N * 4; tries++) {
      const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 28, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z)) continue;
      o.position.set(x, 0, z); o.rotation.set(rnd(-.25, .25), rnd(0, 6.28), rnd(-.25, .25)); o.scale.setScalar(rnd(.6, 1.4)); o.updateMatrix(); tufts.setMatrixAt(n, o.matrix);
      tufts.setColorAt(n, col.setHSL(rnd(.24, .3), rnd(.45, .65), night ? rnd(.12, .2) : rnd(.26, .4))); n++;
    }
    tufts.count = n; tufts.receiveShadow = true; scene.add(tufts);
  }

  /* ---------- drzewa i dekoracje ---------- */
  const tree = (x, z, s = 1) => {
    const g = group('Drzewo', cyl(.25 * s, .35 * s, 2.2 * s, 0x7a4a24, 0, 1.1 * s, 0, 8));
    const c = [0x2f6a2a, 0x3f7f2f, 0x4a8a34, 0x557f2e][Math.floor(Math.random() * 4)];
    if (Math.random() < .5) { for (let i = 0; i < 4; i++) g.add(cone((1.75 - i * .38) * s, (2.2 - i * .25) * s, c, 0, (2.3 + i * 1.0) * s, 0, 16, { r: .95 })); }
    else { for (let i = 0; i < 5; i++) { const b = sph((1.15 + Math.random() * .5) * s, c, rnd(-.7, .7) * s, (3.2 + rnd(0, 1.3)) * s, rnd(-.7, .7) * s, { r: .95 }, 14); b.scale.y = .85; g.add(b); } }
    g.position.set(x, 0, z); g.rotation.y = rnd(0, 6); scene.add(g); return g;
  };
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + rnd(-.05, .05), r = rnd(31, 42); tree(Math.cos(a) * r, Math.sin(a) * r, rnd(.9, 1.5)); }
  [[-25, 6], [-17, 18], [27, -16], [-27, -18]].forEach(([x, z]) => tree(x, z, 1.2));
  // kwiatki
  const fl = [0xff6b8b, 0xffd23f, 0xffffff, 0xb36ae2];
  for (let i = 0; i < 120; i++) { const a = rnd(0, 6.28), r = rnd(22, 31); scene.add(sph(.12, fl[i % 4], Math.cos(a) * r, .15, Math.sin(a) * r, {}, 6)); }
  // płot dookoła
  {
    const postG = new THREE.BoxGeometry(.18, 1, .18), railM = mat(0xa8784a), postM = mat(0x8c5a2e);
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2, r = 28.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x - 6.3) < 2 && z > 0) continue; // brama na ścieżce
      scene.add(mesh(postG, postM, x, .5, z));
      const a2 = (i + 1) / 64 * Math.PI * 2, x2 = Math.cos(a2) * r, z2 = Math.sin(a2) * r;
      if (Math.abs((x + x2) / 2 - 6.3) < 2 && z > 0) continue;
      const len = Math.hypot(x2 - x, z2 - z);
      for (const y of [.4, .8]) { const rl = mesh(new THREE.BoxGeometry(len, .08, .06), railM, (x + x2) / 2, y, (z + z2) / 2); rl.rotation.y = -Math.atan2(z2 - z, x2 - x); scene.add(rl); }
    }
  }

  /* ---------- pole ---------- */
  const soilTex = noiseTex('#8a5a33', ['#6d4425', '#a06c3d', '#5a3a20'], 700, 128, 1);
  const soilM = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 }), wetM = new THREE.MeshStandardMaterial({ map: soilTex, color: 0x9a8a80, roughness: .7 });
  const G3 = { leaf: 0x5fb33f, leaf2: 0x4f9e36, stem: 0x3f8f2f };
  function plant(k, r, ripe, dead) {
    const g = new THREE.Group(), col = C[k].col;
    if (dead) { g.add(cyl(.03, .05, .6, 0x8a7458, 0, .3, 0, 5)); g.add(cone(.18, .35, 0xa08a6a, .1, .55, 0, 5)); g.children[1].rotation.z = 1; return g; }
    const s = ripe ? 1 : .35 + .6 * Math.min(1, r);
    const leaves = (n, rad, h, c = G3.leaf) => { for (let i = 0; i < n; i++) { const l = sph(rad, i % 2 ? c : G3.leaf2, Math.cos(i / n * 6.28) * rad * .9, h, Math.sin(i / n * 6.28) * rad * .9, { flat: true }, 6); l.scale.set(1, .45, 1.8); l.rotation.y = -i / n * 6.28; g.add(l); } };
    switch (k) {
      case 'rz': leaves(4, .14, .18); if (ripe) g.add(sph(.17, col, 0, .1, 0)); break;
      case 'ps': for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * .2, z = ((i / 3 | 0) - 1) * .2; g.add(cyl(.015, .015, .9, ripe ? 0xd9b04a : 0x8fbf4a, x, .45, z, 4)); g.add(sph(.05, ripe ? col : 0xa8cf5a, x, .92, z, {}, 5)); g.children[g.children.length - 1].scale.y = 2.2; } break;
      case 'ma': for (let i = 0; i < 5; i++) { const c = cone(.05, .5, G3.leaf2, Math.cos(i * 1.26) * .08, .3, Math.sin(i * 1.26) * .08, 5); c.rotation.z = Math.cos(i * 1.26) * .4; c.rotation.x = Math.sin(i * 1.26) * .4; g.add(c); } if (ripe) { const c = cone(.12, .3, col, 0, .05, 0, 8); c.rotation.x = Math.PI; g.add(c); } break;
      case 'zi': leaves(5, .2, .25); g.add(sph(.18, G3.leaf, 0, .35, 0, { flat: true }, 6)); if (ripe) for (let i = 0; i < 3; i++) g.add(sph(.11, 0xb98a52, Math.cos(i * 2.1) * .32, .08, Math.sin(i * 2.1) * .32, { flat: true }, 6)); break;
      case 'ku': g.add(cyl(.04, .05, 1.8, G3.stem, 0, .9, 0, 6)); for (let i = 0; i < 4; i++) { const l = box(.08, .02, .6, G3.leaf, 0, .5 + i * .3, 0); l.rotation.y = i * 1.6; l.rotation.x = .5; l.position.x = Math.cos(i * 1.6) * .15; l.position.z = Math.sin(i * 1.6) * .15; g.add(l); } if (ripe) { const cob = mesh(new THREE.CapsuleGeometry(.08, .28, 4, 8), mat(col), .1, 1.1, 0); cob.rotation.z = -.3; g.add(cob); } break;
      case 'po': g.add(cyl(.02, .02, 1.3, 0xa87a45, .15, .65, 0, 4)); leaves(5, .22, .5); leaves(4, .18, .85); if (ripe) for (let i = 0; i < 4; i++) g.add(sph(.1, col, Math.cos(i * 1.6) * .22, .4 + (i % 2) * .35, Math.sin(i * 1.6) * .22)); break;
      case 'tr': leaves(6, .16, .1); if (ripe) for (let i = 0; i < 4; i++) { const b = cone(.07, .14, col, Math.cos(i * 1.6 + .4) * .22, .08, Math.sin(i * 1.6 + .4) * .22, 7); b.rotation.x = Math.PI; g.add(b); } break;
      case 'dy': leaves(4, .28, .12, G3.leaf2); if (ripe) { const p = sph(.42, col, 0, .3, 0, { flat: true }, 12); p.scale.y = .72; g.add(p); g.add(cyl(.03, .04, .15, 0x6b4a20, 0, .62, 0, 5)); } break;
      case 'sl': g.add(cyl(.035, .05, 1.9, G3.stem, 0, .95, 0, 6)); leaves(3, .18, .7); if (ripe || r > .6) { const d = cyl(.3, .3, .06, ripe ? col : 0x9ccc4a, 0, 1.95, .05, 16); d.rotation.x = 1.2; g.add(d); if (ripe) { const c = cyl(.14, .14, .07, 0x6b3d1f, 0, 1.96, .09, 12); c.rotation.x = 1.2; g.add(c); } } break;
      case 'wi': g.add(box(.05, 1.4, .05, 0x8c5a2e, -.45, .7, 0)); g.add(box(.05, 1.4, .05, 0x8c5a2e, .45, .7, 0)); g.add(box(.95, .03, .03, 0xc9b48a, 0, 1.1, 0)); leaves(4, .2, 1.0); if (ripe) for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) g.add(sph(.065, col, -.2 + i * .4 + (j % 2) * .06, .85 - (j / 2 | 0) * .1, .1)); break;
    }
    g.scale.setScalar(s);
    return g;
  }
  {
    const rows = S.rows, sp = 1.55, w = 6 * sp, d = rows * sp, ox = -w / 2 + sp / 2, oz = -d / 2 + sp / 2 - 1;
    scene.add(box(w + .6, .12, d + .6, 0x6b4425, 0, .03, oz - sp / 2 + d / 2, {})); // obrzeże pola
    for (let i = 0; i < rows * 6; i++) {
      const t = S.tiles[i], x = ox + (i % 6) * sp, z = oz + Math.floor(i / 6) * sp;
      let lbl = 'Trawa';
      if (t.t || t.c) {
        const wet = t.c && t.at && !t.dead;
        const soil = mesh(new THREE.BoxGeometry(1.35, .16, 1.35), wet ? wetM : soilM, x, .08, z, false);
        scene.add(soil);
        for (let f = -1; f <= 1; f++) scene.add(mesh(new THREE.BoxGeometry(1.25, .05, .12), mat(0x6d4425), x, .18, z + f * .38, false));
        lbl = 'Zaorana ziemia';
        if (t.c) {
          const ripe = t.at && !t.dead && now >= t.at + C[t.c].t * 1000, r = t.at ? (now - t.at) / (C[t.c].t * 1000) : 0;
          lbl = C[t.c].n + (t.dead ? ' — zwiędła' : ripe ? ' — gotowe do zbioru!' : t.at ? ` — rośnie (${Math.min(99, Math.round(r * 100))}%)` : ' — trzeba podlać');
          if (!t.at && !t.dead) for (let k = 0; k < 4; k++) scene.add(sph(.04, 0xe7cfa0, x + (k % 2 - .5) * .4, .2, z + ((k >> 1) - .5) * .4, {}, 5));
          else {
            const p = plant(t.c, r, ripe, t.dead); p.position.set(x, .16, z); p.userData.label = lbl; scene.add(p); pickables.push(p);
            if (ripe) { animated.push(dt => { p.position.y = .16 + Math.abs(Math.sin(performance.now() / 500 + i)) * .08; }); const ring = mesh(new THREE.RingGeometry(.62, .72, 24), new THREE.MeshBasicMaterial({ color: 0xf2b632 }), x, .19, z, false); ring.rotation.x = -Math.PI / 2; scene.add(ring); }
          }
        }
        soil.userData.label = lbl; pickables.push(soil);
      }
    }
  }

  /* ---------- dom (zależnie od rozbudowy) ---------- */
  function buildHouse(lv) {
    const g = new THREE.Group();
    const windows = (xs, y, z, w = .9, h = 1) => xs.forEach(x => { g.add(box(w, h, .08, WIN, x, y, z, winMat)); g.add(box(w + .2, .12, .14, 0xffffff, x, y - h / 2 - .06, z + .02)); });
    if (lv === 0) { // ruina
      g.add(box(6, 2.2, .45, 0xb9a585, 0, 1.1, -2, { flat: true })); g.add(box(.45, 1.6, 4, 0xb9a585, -3, .8, 0, { flat: true }));
      g.add(box(2.4, 1, .45, 0xa89474, 2, .5, 2)); g.add(box(.45, 2.6, 2, 0xb9a585, 3, 1.3, -1));
      for (let i = 0; i < 8; i++) g.add(box(rnd(.3, .7), rnd(.2, .5), rnd(.3, .6), 0x9c8c70, rnd(-2.5, 2.5), .2, rnd(-1.5, 2.5)));
      const b = box(4, .15, .3, 0x6e5a44, -1, 2.3, -.5); b.rotation.z = .4; g.add(b);
      return g;
    }
    if (lv === 1 || lv === 2) {
      const H = lv === 1 ? 3.2 : 6;
      g.add(box(7, H, 5.5, 0xf4ead6, 0, H / 2, 0));
      const r = roof(7.6, 6.4, 2.6, 0xb23a2a); r.position.y = H; g.add(r);
      g.add(box(1.3, 2.1, .1, 0x7a4a24, 0, 1.05, 2.78));
      windows([-2.3, 2.3], 1.8, 2.78);
      if (lv === 2) { windows([-2.3, 0, 2.3], 4.4, 2.78); g.add(box(3, .15, 1, 0x8c5a2e, 0, 3.4, 3.2)); for (let x = -1.4; x <= 1.4; x += .35) g.add(box(.06, .7, .06, 0x8c5a2e, x, 3.8, 3.65)); }
      g.add(box(.7, 1.8, .7, 0x8a5a33, 2.2, H + 1.6, -1));
      return g;
    }
    if (lv === 3) { // willa
      g.add(box(10, 3.4, 6, 0xfbfaf5, 0, 1.7, 0)); g.add(box(6, 2.6, 4.4, 0xf4f1e8, 0, 4.7, -.4));
      g.add(box(10.6, .3, 6.6, 0xc2603a, 0, 3.5, 0)); g.add(box(6.6, .3, 5, 0xc2603a, 0, 6.1, -.4));
      for (const x of [-1.8, -.6, .6, 1.8]) g.add(cyl(.18, .18, 3.4, 0xe9e4d6, x, 1.7, 3.3, 10));
      windows([-3.8, 3.8], 1.8, 3.02, 1.6, 1.4); windows([-1.6, 1.6], 4.8, 1.82, 1, 1.1);
      g.add(box(1.4, 2.4, .1, 0x7a4a24, 0, 1.2, 3.02));
      const pool = mesh(new THREE.BoxGeometry(4.5, .1, 2.6), mat(0x5fb6e8, { r: .1, m: .2 }), -7.6, .06, 2.5, false); g.add(pool); g.add(box(5, .12, 3.1, 0xe8e2d0, -7.6, .03, 2.5));
      return g;
    }
    if (lv === 4) { // pałac
      g.add(box(16, 4.4, 6, 0xf6e7c8, 0, 2.2, 0)); g.add(box(5, 7, 6.6, 0xfbefd6, 0, 3.5, 0));
      g.add(box(16.6, .35, 6.6, 0xe8b93c, 0, 4.5, 0));
      const dome = sph(2.6, 0xe8b93c, 0, 7, 0, { m: .6, r: .3 }, 24); dome.scale.y = .85; g.add(dome);
      g.add(cyl(.12, .12, 1.2, 0xe8b93c, 0, 9.6, 0, 6, { m: .6, r: .3 })); g.add(sph(.3, 0xe8b93c, 0, 10.3, 0, { m: .6, r: .3 }));
      for (const x of [-7.4, 7.4]) { const d = sph(1, 0xe8b93c, x, 4.7, 0, { m: .6, r: .3 }, 16); d.scale.y = .8; g.add(d); }
      windows([-6.2, -4, 4, 6.2], 2.2, 3.02, 1, 1.8); windows([-1, 1], 5.2, 3.32, .8, 1.6);
      g.add(box(1.8, 3, .1, 0x7a4a24, 0, 1.5, 3.32));
      return g;
    }
    // zamek
    const stone = 0xa9a9b3, stone2 = 0x9a9aa6;
    g.add(box(15, 5, 6, stone, 0, 2.5, 0, { flat: true })); g.add(box(5.5, 8, 6.4, 0xb8b8c2, 0, 4, 0, { flat: true }));
    for (let x = -7; x <= 7; x += 1.5) g.add(box(.8, .8, 6, stone, x, 5.4, 0));
    for (const x of [-7.5, 7.5]) { g.add(cyl(1.8, 1.9, 9.5, stone2, x, 4.75, 0, 16, { flat: true })); g.add(cone(2.2, 3.6, 0x3f5aa8, x, 11.3, 0, 16)); g.add(cyl(.05, .05, 1.6, 0x555555, x, 13.8, 0, 4)); const f = box(.9, .5, .03, 0xd9432b, x + .45, 14.3, 0); g.add(f); animated.push(() => { f.rotation.y = Math.sin(performance.now() / 300 + x) * .4; }); windows([x], 6.5, 1.85, .6, 1); }
    const door = mesh(new THREE.CylinderGeometry(1.2, 1.2, .2, 16, 1, false, 0, Math.PI), mat(0x3a2a1c), 0, 1.6, 3.22); door.rotation.x = Math.PI / 2; door.rotation.z = Math.PI / 2; g.add(door); g.add(box(2.4, 1.6, .2, 0x3a2a1c, 0, .8, 3.22));
    windows([-1.4, 1.4], 5.6, 3.22, .6, 1.1);
    return g;
  }
  {
    const lv = Math.min(5, S.dom || 0), h = buildHouse(lv);
    if (G.xmas) { // lampki wzdłuż okapu, wieniec na drzwiach, choinka obok
      const E = [{ y: 2.25, z: -1.75, x: 3, w: null }, { y: 3.2, z: 3.25, x: 3.8, w: [1.75, 2.9] }, { y: 6, z: 3.25, x: 3.8, w: [1.75, 2.9] }, { y: 3.48, z: 3.35, x: 5.3, w: [2.0, 3.12] }, { y: 4.5, z: 3.35, x: 8.3, w: [2.5, 3.42] }, { y: 5.75, z: 3.05, x: 7.1, w: [2.7, 3.36] }][lv];
      const LC = [0xff4d4d, 0xffd23f, 0x4dd2ff, 0x7dff6a, 0xff7ad9], bulbs = [];
      h.add(box(E.x * 2, .03, .03, 0x2b3a2b, 0, E.y, E.z));
      for (let i = 0, n = Math.round(E.x * 2 / .45); i <= n; i++) { const c = LC[i % 5], b = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6 })); b.position.set(-E.x + i * (E.x * 2 / n), E.y - .12, E.z + .05); h.add(b); bulbs.push(b); }
      animated.push(() => { const t = performance.now() / 350; bulbs.forEach((b, i) => b.material.emissiveIntensity = .6 + 1.4 * (Math.sin(t + i * 1.3) * .5 + .5)); });
      if (E.w) { const wr = mesh(new THREE.TorusGeometry(.32, .11, 8, 20), mat(0x2f7a3a, { flat: true }), 0, E.w[0], E.w[1]); h.add(wr); h.add(box(.25, .14, .06, 0xd62f3a, 0, E.w[0] - .32, E.w[1] + .08)); for (let i = 0; i < 5; i++) h.add(sph(.045, i % 2 ? 0xffd23f : 0xff4d4d, Math.cos(i * 1.26) * .32, E.w[0] + Math.sin(i * 1.26) * .32, E.w[1] + .1, {}, 6)); }
      const tree = new THREE.Group(); tree.add(cyl(.18, .22, .6, 0x7a4a24, 0, .3, 0, 8));
      [[1.5, 1.6, .9], [1.15, 1.4, 1.9], [.8, 1.2, 2.8]].forEach(([r, hh, y]) => tree.add(cone(r, hh, 0x2f8a3e, 0, y, 0, 10, { flat: true })));
      const star = mesh(new THREE.OctahedronGeometry(.22), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffd23f, emissiveIntensity: 1.5 }), 0, 3.55, 0); tree.add(star); animated.push(dt => star.rotation.y += dt * 1.5);
      const tb = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, y = .8 + (i % 4) * .55, r = 1.25 - (i % 4) * .28, c = LC[i % 5]; const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 })); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tree.add(b); tb.push(b); }
      animated.push(() => { const t = performance.now() / 500; tb.forEach((b, i) => b.material.emissiveIntensity = .4 + 1.2 * (Math.sin(t + i) * .5 + .5)); });
      tree.position.set(-(E.x + 2.6), 0, 3.4); tree.userData.label = 'Choinka'; h.add(tree);
    }
    h.position.set(13, 0, -13); h.rotation.y = -.35; h.userData.label = HOUSE[lv].n; h.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(h); pickables.push(h);
    if (lv === 1 || lv === 2) { // dym z komina
      for (let i = 0; i < 6; i++) { const p = sph(.35, 0xffffff, 0, 0, 0, { t: .5 }, 8); p.castShadow = false; scene.add(p); const ph = i / 6; animated.push(() => { const k = (performance.now() / 4000 + ph) % 1; const base = new THREE.Vector3(2.2, (lv === 1 ? 3.2 : lv === 2 ? 6 : 8) + 2.6, -1).applyEuler(h.rotation).add(h.position); p.position.set(base.x + k * 1.5, base.y + k * 4, base.z); p.scale.setScalar(.6 + k * 1.6); p.material.opacity = .55 * (1 - k); }); }
    }
  }

  /* ---------- młyn ---------- */
  if (S.mach.mlyn) {
    const g = group('Młyn');
    g.add(cyl(1.4, 2.4, 7, 0xe9dcc0, 0, 3.5, 0, 10, { flat: true })); g.add(cone(1.9, 2, 0x8c5a2e, 0, 8, 0, 10));
    g.add(box(1, 1.8, .1, 0x7a4a24, 0, .9, 2.3)); g.add(box(.6, .6, .1, WIN, 0, 4.2, 1.95, winMat));
    const hub = new THREE.Group(); hub.position.set(0, 6.4, 1.9);
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; arm.add(box(.18, 4.2, .12, 0x8c5a2e, 0, 2.1, 0)); arm.add(box(1.1, 3.2, .05, 0xf4ead6, .6, 2.5, .05)); hub.add(arm); }
    hub.add(cyl(.3, .3, .4, 0x6e4a2a, 0, 0, 0, 10)); hub.children[4].rotation.x = Math.PI / 2;
    if (G.xmas) {
      for (let a = 0; a < 4; a++) { const arm = hub.children[a]; xLine(arm, .08, .5, .1, .08, 4.1, .1, .45, 1.1); }
      for (const [y, r] of [[2.2, 2.2], [5.2, 1.65]]) for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2; xBulb(g, Math.cos(an) * r, y, Math.sin(an) * r, i, 1.1); }
      xWreath(g, 0, 2.15, 2.27, .32);
    }
    g.add(hub); animated.push(dt => hub.rotation.z -= dt * .6);
    g.position.set(-11, 0, -13); g.rotation.y = .3; g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g); pickables.push(g);
  }

  /* ---------- maszyny ---------- */
  const MCOL = { kuchnia: 0xe8b93c, kolowrotek: 0xc94f7c, piec: 0xc0763a, maselnica: 0xf2d36b, serownia: 0xf6c443, tlocznia: 0xd9b21a, pracownia: 0xa8622c, winiarnia: 0x7a2a4a };
  Object.keys(M).filter(k => k !== 'mlyn' && S.mach[k]).forEach((k, i) => {
    const job = S.mach[k].job, end = job ? job.at + M[k].r[job.r].t * 1000 : 0, busy = job && now < end, ready = job && now >= end;
    const g = group(`${M[k].n}${busy ? ' — pracuje' : ready ? ' — gotowe do odebrania!' : ''}`);
    g.add(box(3, 2.4, 2.6, MCOL[k], 0, 1.2, 0));
    const r = roof(3.4, 3.2, 1.4, 0x8c3a26); r.position.y = 2.4; g.add(r);
    g.add(box(.9, 1.5, .08, 0x5a3a20, -.7, .75, 1.32));
    g.add(box(.5, 1.4, .5, 0x7a4a24, .9, 3.3, -.5));
    const sign = mesh(new THREE.CircleGeometry(.55, 28), new THREE.MeshStandardMaterial({ map: iconTex(produce(M[k].r[0].out)), roughness: .8 }), .55, 1.45, 1.33, false); g.add(sign);
    if (G.xmas) { xLine(g, -1.7, 2.3, 1.62, 1.7, 2.3, 1.62, .4); xWreath(g, -.7, 1.85, 1.36, .24); }
    if (ready) { const halo = mesh(new THREE.RingGeometry(.58, .72, 28), new THREE.MeshBasicMaterial({ color: 0xf2b632 }), .55, 1.45, 1.335, false); g.add(halo); animated.push(() => halo.scale.setScalar(1 + Math.sin(performance.now() / 250) * .08)); }
    const col = i % 2, row = i / 2 | 0;
    g.position.set(-14 - col * 4.6, 0, -3 + row * 4.4); g.rotation.y = Math.PI / 2;
    scene.add(g); pickables.push(g);
    if (busy) for (let s = 0; s < 4; s++) { const p = sph(.25, 0xf4f4f4, 0, 0, 0, { t: .5 }, 8); p.castShadow = false; scene.add(p); const ph = s / 4; animated.push(() => { const t = (performance.now() / 2600 + ph) % 1; p.position.set(g.position.x + .5 + t * .6, 4.1 + t * 2.6, g.position.z + .9); p.scale.setScalar(.6 + t * 1.4); p.material.opacity = .6 * (1 - t); }); }
  });

  /* ---------- zwierzęta ---------- */
  // oczy zwierząt: małe, ciemne, płasko osadzone po bokach głowy (oś "n": 'z' = boki, 'x' = przód)
  function eyes(g, pts, r = .024, n = 'z') {
    for (const [x, y, z] of pts) {
      const e = sph(r, 0x111111, x, y, z, { r: .18 }, 12); e.castShadow = false; if (n === 'z') e.scale.set(1, 1.05, .38); else e.scale.set(.38, 1.05, 1); g.add(e);
      const hl = sph(r * .28, 0xffffff, x + (n === 'z' ? r * .35 : r * .3), y + r * .4, z + (n === 'z' ? Math.sign(z) * r * .32 : 0), { r: .2 }, 5); hl.castShadow = false; g.add(hl);
    }
  }
  // oczy człowieka: migdałowe, z tęczówką i brwiami, bez wypukłości
  function humanFace(g, x, y, sep) {
    for (const sz of [-1, 1]) {
      const w = sph(.026, 0xf3efe9, x - .006, y, sz * sep, { r: .45 }, 12); w.scale.set(.32, .58, 1); w.castShadow = false; g.add(w);
      const ir = sph(.0145, 0x6a8a9c, x - .002, y - .002, sz * sep, { r: .3 }, 10); ir.scale.set(.35, 1, 1); ir.castShadow = false; g.add(ir);
      const pu = sph(.0075, 0x111111, x, y - .002, sz * sep, {}, 8); pu.scale.set(.4, 1, 1); g.add(pu);
      const br = box(.006, .007, .042, 0x9a5530, x - .004, y + .036, sz * sep); br.rotation.x = sz * .12; br.castShadow = false; g.add(br);
    }
    const m = mesh(new THREE.TorusGeometry(.028, .0055, 6, 14, Math.PI * .9), mat(0xbf3b42), x + .002, y - .066, 0, false); m.rotation.set(0, Math.PI / 2, Math.PI * 1.05); g.add(m);
    const nose = sph(.016, 0xeec2aa, x + .006, y - .03, 0, {}, 8); nose.scale.set(.8, .9, .8); g.add(nose);
  }
  // świąteczna czapka Mikołaja (x,y,z = środek nasady na głowie)
  function hat(g, x, y, z, s = 1, tilt = -.25) {
    const h = new THREE.Group();
    h.add(cone(.17, .38, 0xd62f3a, 0, .19, 0, 14));
    const brim = mesh(new THREE.TorusGeometry(.16, .045, 8, 18), mat(0xffffff), 0, .0, 0); brim.rotation.x = Math.PI / 2; h.add(brim);
    h.add(sph(.055, 0xffffff, 0, .4, 0, {}, 8));
    h.position.set(x, y, z); h.rotation.z = tilt; h.scale.setScalar(s); h.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(h);
  }
  function animal(k) {
    const g = new THREE.Group();
    if (k === 'kura') {
      const b = sph(.32, 0xffffff, 0, .45, 0); b.scale.set(1.2, 1, 1); g.add(b);
      g.add(sph(.18, 0xffffff, .32, .78, 0)); { const cm = new THREE.Group(); [[-.05, .0, .045], [.0, .03, .055], [.05, .0, .045]].forEach(([x, y, r]) => cm.add(sph(r, 0xd8342a, x, y, 0, { r: .6 }, 10))); cm.position.set(.33, .96, 0); g.add(cm); } g.add(cone(.06, .14, 0xf2b632, .52, .76, 0, 6)); g.children[3].rotation.z = -Math.PI / 2;
      eyes(g, [[.37, .83, .158], [.37, .83, -.158]], .022);
      const t = cone(.16, .3, 0xeeeeee, -.38, .6, 0, 6); t.rotation.z = .9; g.add(t);
      g.add(cyl(.025, .025, .25, 0xf2b632, .05, .13, .1, 4)); g.add(cyl(.025, .025, .25, 0xf2b632, .05, .13, -.1, 4));
    } else if (k === 'owca') {
      for (const [x, y, z] of [[0, .75, 0], [.3, .8, .15], [-.3, .8, -.12], [.2, .75, -.25], [-.25, .72, .22], [0, 1, 0]]) g.add(sph(.36, 0xfbf7ef, x, y, z, { flat: true }, 7));
      g.add(sph(.24, 0x3a2e28, .62, .95, 0)); g.children[6].scale.set(1.2, 1, .9);
      for (const sz of [-1, 1]) { const e = sph(.09, 0x3a2e28, .55, 1.08, sz * .24, {}, 8); e.scale.set(.6, .35, 1.4); g.add(e); }
      eyes(g, [[.74, 1.0, .19], [.74, 1.0, -.19]], .026);
      for (const [x, z] of [[.3, .2], [.3, -.2], [-.3, .2], [-.3, -.2]]) g.add(cyl(.06, .06, .5, 0x3a2e28, x, .25, z, 5));
    } else if (k === 'krowa') {
      const b = mesh(new THREE.CapsuleGeometry(.36, .95, 8, 16), mat(0xf7f5f0, { r: .8 }), 0, 1, 0); b.rotation.z = Math.PI / 2; b.scale.z = 1.08; g.add(b);
      for (const [x, y, z, sx, sy] of [[-.25, 1.08, .38, .28, .2], [.35, .95, -.38, .24, .17], [-.45, 1.3, -.2, .2, .14]]) { const sp = sph(1, 0x2e2216, x, y, z, { r: .85 }, 12); sp.scale.set(sx, sy, .09); sp.lookAt(sp.position.clone().add(new THREE.Vector3(0, y - 1, z).normalize())); g.add(sp); }
      const hd = mesh(new THREE.CapsuleGeometry(.22, .3, 6, 12), mat(0xf7f5f0, { r: .8 }), 1, 1.25, 0); hd.rotation.z = Math.PI / 2 - .5; g.add(hd); const mz = sph(.19, 0xe8a7b0, 1.27, 1.08, 0, { r: .6 }, 12); mz.scale.set(.75, .7, 1.05); g.add(mz);
      for (const sz of [-1, 1]) { const ear = sph(.09, 0xf0ece4, .9, 1.42, sz * .28, {}, 8); ear.scale.set(.5, .35, 1.2); g.add(ear); }
      eyes(g, [[1.13, 1.33, .262], [1.13, 1.33, -.262]], .03);
      for (const sz of [-1, 1]) g.add(sph(.025, 0x8a3a48, 1.41, 1.06, sz * .08, {}, 6));
      g.add(cone(.06, .25, 0xd9c9a0, 1, 1.6, .2, 5)); g.add(cone(.06, .25, 0xd9c9a0, 1, 1.6, -.2, 5));
      for (const [x, z] of [[.55, .22], [.55, -.22], [-.55, .22], [-.55, -.22]]) { g.add(cyl(.075, .065, .66, 0xf7f5f0, x, .37, z, 8)); g.add(cyl(.07, .075, .1, 0x3a2e28, x, .05, z, 8)); }
      const tail = cyl(.02, .02, .55, 0xf0ece4, -.93, .95, 0, 5); tail.rotation.z = .35; g.add(tail); g.add(sph(.05, 0x2e2216, -1.03, .7, 0, {}, 6));
      g.scale.setScalar(.95);
    } else if (k === 'swinia') {
      const b = sph(.5, 0xf5a3b5, 0, .55, 0); b.scale.set(1.4, 1, 1); g.add(b);
      g.add(sph(.32, 0xf5a3b5, .7, .7, 0)); const sn = cyl(.14, .14, .12, 0xe57e98, .98, .66, 0, 12); sn.rotation.z = Math.PI / 2; g.add(sn);
      for (const sz of [-1, 1]) g.add(sph(.03, 0x8a3a50, 1.04, .66, sz * .05, {}, 6));
      eyes(g, [[.925, .84, .172], [.925, .84, -.172]], .026, 'x');
      g.add(cone(.1, .18, 0xe57e98, .66, 1, .18, 5)); g.add(cone(.1, .18, 0xe57e98, .66, 1, -.18, 5));
      for (const [x, z] of [[.4, .25], [.4, -.25], [-.4, .25], [-.4, -.25]]) g.add(cyl(.08, .08, .3, 0xe57e98, x, .15, z, 6));
    } else { // ul z pszczołami
      g.add(box(.9, .2, .9, 0x8c5a2e, 0, .1, 0));
      for (let i = 0; i < 3; i++) g.add(box(.8, .32, .8, i % 2 ? 0xe0a64a : 0xc98a3c, 0, .36 + i * .32, 0));
      g.add(box(1, .12, 1, 0x8c5a2e, 0, 1.3, 0));
      for (let b = 0; b < 4; b++) { const bee = new THREE.Group(); const bb = sph(.07, 0xf2c21a, 0, 0, 0, {}, 6); bb.scale.x = 1.4; bee.add(bb); for (const sz of [-1, 1]) bee.add(sph(.018, 0x111111, .085, .02, sz * .03, {}, 5)); bee.add(sph(.05, 0xffffff, 0, .06, 0, { t: .7 }, 5)); g.add(bee); const ph = b * 1.6; animated.push(() => { const t = performance.now() / 700 + ph; bee.position.set(Math.cos(t) * .9, 1.1 + Math.sin(t * 2.3) * .3, Math.sin(t * 1.3) * .9); }); }
    }
    if (G.xmas) ({ kura: () => hat(g, .32, .93, 0, .9), owca: () => hat(g, .6, 1.17, 0, 1.15), krowa: () => hat(g, 1, 1.55, 0, 1.25, -.15), swinia: () => hat(g, .7, .99, 0, 1.25), psz: () => hat(g, 0, 1.38, 0, 1.4, 0) })[k]?.();
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  {
    const PEN = { kurnik: [13, 0], zagroda: [20.5, 0], obora: [13, 7.5], chlew: [20.5, 7.5], pasieka: [16.8, 15] };
    const SHED = { kurnik: 0xc9a46a, zagroda: 0xb08a5a, obora: 0xb23a2a, chlew: 0xd98a6a, pasieka: 0xe0b45a };
    for (const hk of Object.keys(HOME)) {
      if (!S.homes[hk]) continue;
      const [cx, cz] = PEN[hk], W = 6.4, D = 6;
      const pen = group(HOME[hk].n);
      // płotek
      const postG = new THREE.BoxGeometry(.14, .9, .14);
      for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { pen.add(mesh(postG, mat(0xf4ead6), -W / 2 + i * W / 8, .45, s * D / 2)); if (i <= 7 && i > 0) pen.add(mesh(postG, mat(0xf4ead6), s * W / 2, .45, -D / 2 + i * D / 8)); }
      for (const s of [-1, 1]) for (const y of [.35, .75]) { pen.add(box(W, .07, .05, 0xf4ead6, 0, y, s * D / 2)); pen.add(box(.05, .07, D, 0xf4ead6, s * W / 2, y, 0)); }
      // budka
      if (hk !== 'pasieka') { const sh = box(2, 1.4, 1.6, SHED[hk], -W / 2 + 1.3, .7, -D / 2 + 1.1); pen.add(sh); const r = roof(2.2, 1.9, .8, 0x8c3a26); r.position.set(-W / 2 + 1.3, 1.4, -D / 2 + 1.1); pen.add(r); pen.add(box(.6, .8, .05, 0x3a2a1c, -W / 2 + 1.3, .4, -D / 2 + 1.92)); }
      // koryto / sianko
      pen.add(box(1.4, .3, .5, 0x8c5a2e, W / 2 - 1.2, .15, -D / 2 + .7));
      if (G.xmas) { // ozdoby zagrody: lampki na płotku, kokardy na rogach, wieniec na budce, mała choinka
        const LC = [0xff4d4d, 0xffd23f, 0x4dd2ff, 0x7dff6a, 0xff7ad9], bl = [];
        const bulb = (x, z, i) => { const c = LC[i % 5], b = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 })); b.position.set(x, .83, z); pen.add(b); bl.push(b); };
        let n = 0; for (const sd of [-1, 1]) { for (let x = -W / 2; x <= W / 2 + .01; x += .4) bulb(x, sd * D / 2, n++); for (let z = -D / 2 + .4; z < D / 2 - .01; z += .4) bulb(sd * W / 2, z, n++); }
        animated.push(() => { const t = performance.now() / 380; bl.forEach((b, i) => b.material.emissiveIntensity = .5 + 1.3 * (Math.sin(t + i * 1.1) * .5 + .5)); });
        for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) { pen.add(box(.3, .14, .08, 0xd62f3a, x, 1.0, z)); const t1 = box(.08, .28, .06, 0xd62f3a, x - .06, .86, z); t1.rotation.z = .35; pen.add(t1); const t2 = box(.08, .28, .06, 0xd62f3a, x + .06, .86, z); t2.rotation.z = -.35; pen.add(t2); }
        if (hk !== 'pasieka') { const wr = mesh(new THREE.TorusGeometry(.2, .07, 8, 18), mat(0x2f7a3a, { flat: true }), -W / 2 + 1.3, 1.05, -D / 2 + 1.96); pen.add(wr); pen.add(box(.16, .09, .04, 0xd62f3a, -W / 2 + 1.3, .85, -D / 2 + 2.0)); }
        const tr = new THREE.Group(); tr.add(cyl(.08, .1, .3, 0x7a4a24, 0, .15, 0, 6));
        [[.55, .7, .55], [.42, .6, .95], [.3, .5, 1.3]].forEach(([r, hh, y]) => tr.add(cone(r, hh, 0x2f8a3e, 0, y, 0, 9, { flat: true })));
        tr.add(mesh(new THREE.OctahedronGeometry(.1), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffd23f, emissiveIntensity: 1.4 }), 0, 1.6, 0));
        for (let i = 0; i < 6; i++) tr.add(sph(.05, LC[i % 5], Math.cos(i * 2.1) * (.45 - (i % 3) * .12), .5 + (i % 3) * .35, Math.sin(i * 2.1) * (.45 - (i % 3) * .12), { e: LC[i % 5], ei: .8 }, 6));
        tr.position.set(W / 2 - .7, 0, D / 2 - .7); tr.userData.label = 'Choinka w zagrodzie'; pen.add(tr);
      }
      pen.position.set(cx, 0, cz); scene.add(pen); pickables.push(pen);
      const list = S.an.filter(a => a.k === HOME[hk].a);
      list.forEach((a, idx) => {
        const m = animal(a.k), A = ANI[a.k];
        const fem = a.k !== 'psz', ready = a.at && now >= a.at + A.t * 1000, hungry = !a.at;
        m.userData.label = `${a.name} (${A.n.toLowerCase()})${ready ? ' — produkt gotowy!' : hungry ? (fem ? ' — głodna' : ' — głodny') : ' — najedzona'}`;
        if (a.k === 'psz') { m.position.set(cx - 1.6 + idx * 1.6, 0, cz); scene.add(m); pickables.push(m); return; }
        const lim = [W / 2 - .9, D / 2 - .9];
        let px = cx + rnd(-lim[0], lim[0]), pz = cz + rnd(-lim[1], lim[1]), tx = px, tz = pz, wait = rnd(0, 3);
        m.position.set(px, 0, pz); m.rotation.y = rnd(0, 6.28); scene.add(m); pickables.push(m); dbgAnimals.push(m);
        const speed = a.k === 'kura' ? 1.1 : a.k === 'swinia' ? .7 : .5;
        animated.push(dt => {
          if (wait > 0) { wait -= dt; m.position.y = 0; if (a.k === 'kura') m.children[1].position.y = .78 + Math.max(0, Math.sin(performance.now() / 120)) * .03; return; }
          const dx = tx - m.position.x, dz = tz - m.position.z, dist = Math.hypot(dx, dz);
          if (dist < .1) { wait = rnd(1, 5); tx = cx + rnd(-lim[0], lim[0]); tz = cz + rnd(-lim[1], lim[1]); return; }
          const want = Math.atan2(-dz, dx); let dr = want - m.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); m.rotation.y += dr * Math.min(1, dt * 5);
          const st = Math.min(dist, speed * dt); m.position.x += dx / dist * st; m.position.z += dz / dist * st;
          m.position.y = Math.abs(Math.sin(performance.now() / (a.k === 'kura' ? 90 : 160))) * .05;
        });
      });
    }
  }

  /* ---------- pogoda: chmury, deszcz, śnieg, burza ---------- */
  {
    const nC = wk === 'clear' ? (P.cloud > 20 ? 2 : 0) : wk === 'partly' ? 6 : grey ? 12 : 0;
    const cc = wk === 'storm' || wk === 'rain' ? (night ? 0x3b4250 : 0x8a939c) : night ? 0x4a5262 : 0xf7f9fb;
    for (let i = 0; i < nC; i++) {
      const c = new THREE.Group(), x = rnd(-60, 60), z = rnd(-60, 30), y = rnd(26, 36);
      for (let k = 0; k < 5; k++) { const p = sph(rnd(3, 5), cc, rnd(-5, 5), rnd(-1, 1.5), rnd(-2.5, 2.5), { flat: true, t: .95 }, 7); p.castShadow = false; c.add(p); }
      c.position.set(x, y, z); scene.add(c);
      const sp = .6 + Math.random() * .6; animated.push(dt => { c.position.x += dt * sp; if (c.position.x > 70) c.position.x = -70; });
    }
    if (wet || wk === 'snow') {
      const n = wk === 'snow' ? 1800 : wk === 'drizzle' ? 1500 : 3500, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-40, 40); pos[i * 3 + 1] = rnd(0, 30); pos[i * 3 + 2] = rnd(-40, 40); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ color: wk === 'snow' ? 0xffffff : 0xcfe0ee, size: wk === 'snow' ? .38 : .17, transparent: true, opacity: wk === 'snow' ? .95 : .7, depthWrite: false });
      const pts = new THREE.Points(g, pm); scene.add(pts);
      const vy = wk === 'snow' ? 1.6 : wk === 'drizzle' ? 9 : 16, vx = Math.min(4, (P.wind || 0) / 6);
      animated.push(dt => { const a = g.attributes.position.array, t = performance.now() / 1000;
        for (let i = 0; i < n; i++) { a[i * 3 + 1] -= vy * dt; a[i * 3] += (vx + (wk === 'snow' ? Math.sin(t + i) * .5 : 0)) * dt; if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 30; a[i * 3] = rnd(-40, 40); a[i * 3 + 2] = rnd(-40, 40); } }
        g.attributes.position.needsUpdate = true; });
    }
    if (wk === 'storm') { const fl = new THREE.AmbientLight(0xffffff, 0); scene.add(fl); let next = 2;
      animated.push(dt => { next -= dt; if (next < 0) { fl.intensity = 3; next = rnd(4, 10); } fl.intensity *= .82; }); }
  }

  /* ---------- farmerka chodząca po farmie ---------- */
  {
    const H = 0xc8703a, Hd = 0xa9552a, Hl = 0xdc8a4c, SK = 0xfad3bd, DN = 0x3f6fb0;
    const sc = document.createElement('canvas'); sc.width = 64; sc.height = 64; const sx = sc.getContext('2d');
    sx.fillStyle = '#f59ab0'; sx.fillRect(0, 0, 64, 64); sx.fillStyle = '#d93a55'; for (let y = 2; y < 64; y += 8) sx.fillRect(0, y, 64, 3);
    const stripeT = new THREE.CanvasTexture(sc); stripeT.colorSpace = THREE.SRGBColorSpace; stripeT.wrapS = stripeT.wrapT = THREE.RepeatWrapping;
    const shirtM = new THREE.MeshStandardMaterial({ map: stripeT, roughness: .9 });
    const f = new THREE.Group(); f.userData.label = 'Farmerka';
    const legs = [], arms = [];
    for (const z of [-.1, .1]) { // nogi w ogrodniczkach
      const lg = new THREE.Group(); lg.position.set(0, .82, z);
      lg.add(cyl(.075, .07, .72, DN, 0, -.38, 0, 10)); lg.add(box(.26, .12, .15, 0x6d4022, .05, -.76, 0));
      f.add(lg); legs.push(lg);
    }
    f.add(box(.3, .24, .4, DN, 0, .9, 0)); // spodnie
    const torso = mesh(new THREE.CylinderGeometry(.155, .165, .44, 14), shirtM, 0, 1.22, 0); torso.scale.z = 1.15; f.add(torso);
    f.add(box(.05, .26, .26, DN, .16, 1.15, 0)); f.add(box(.02, .08, .12, 0x2f5690, .19, 1.17, 0)); // śliniak i kieszonka
    for (const z of [-.1, .1]) { const st = box(.32, .04, .05, DN, 0, 1.36, z); st.rotation.z = .08; f.add(st); f.add(sph(.022, 0xe8c35a, .19, 1.27, z * 1.05, {}, 6)); }
    for (const z of [-.25, .25]) { // ręce
      const ar = new THREE.Group(); ar.position.set(0, 1.38, z);
      const sl = mesh(new THREE.CylinderGeometry(.065, .07, .14, 10), shirtM, 0, -.04, 0); ar.add(sl);
      ar.add(cyl(.045, .04, .42, SK, 0, -.3, 0, 8)); ar.add(sph(.05, SK, 0, -.53, 0, {}, 8));
      f.add(ar); arms.push(ar);
    }
    f.add(cyl(.045, .05, .12, SK, 0, 1.47, 0, 8));
    // głowa w osobnej grupie, zmniejszona dla bardziej naturalnych proporcji
    const hp = new THREE.Group(), hg = new THREE.Group(); hp.position.set(0, 1.5, 0); hg.position.set(0, -1.5, 0); hp.add(hg); hp.scale.setScalar(.86); f.add(hp);
    const head = sph(.17, SK, 0, 1.64, 0, {}, 22); head.scale.set(1, 1.08, .94); hg.add(head);
    humanFace(hg, .158, 1.67, .062);
    for (const [y, z] of [[1.625, .088], [1.61, .066], [1.632, .1], [1.64, .074], [1.625, -.088], [1.61, -.066], [1.632, -.1], [1.64, -.074], [1.63, .03], [1.632, -.03]]) { const fr = sph(.0042, 0xe0a07a, .162 - Math.abs(z) * .27, y, z, {}, 4); fr.scale.x = .4; fr.castShadow = false; hg.add(fr); } // piegi
    // włosy: przedziałek na środku, długie rude fale na plecach i pasma opadające na ramiona
    const cap = sph(.19, H, -.05, 1.715, 0, {}, 18); cap.scale.set(.95, .96, 1.04); hg.add(cap);
    for (const z of [-1, 1]) { const fr = sph(.1, z > 0 ? Hl : H, .07, 1.82, z * .095, {}, 12); fr.scale.set(.42, .3, .85); fr.rotation.x = z * .65; hg.add(fr); }
    const part = box(.16, .006, .012, 0xe6b8a0, .02, 1.893, 0); part.rotation.z = -.25; part.castShadow = false; hg.add(part);
    for (let i = 0; i < 9; i++) { const y = 1.62 - i * .06, w = sph(.11 + (i % 2) * .012, [H, Hd, Hl][i % 3], -.12 - (i % 2) * .02 + Math.min(i, 4) * .004, y, Math.sin(i * 1.7) * .02, {}, 10); w.scale.set(.7, .9, 1.6 - i * .07); hg.add(w); }
    for (const z of [-.17, .17]) for (let i = 0; i < 7; i++) { const l = sph(.05 - i * .002, [H, Hl, Hd][(i + (z > 0)) % 3], .03 - i * .012, 1.64 - i * .07, z * (1 + i * .06) + Math.sin(i * 1.9 + z * 9) * .018, {}, 8); l.scale.set(.85, 1.25, .75); hg.add(l); }
    hg.add(box(.03, .025, .08, 0xf2e6d8, .06, 1.8, .135, { r: .4 })); // jasna spinka jak na zdjęciach
    if (G.xmas) hat(hg, -.04, 1.89, 0, .95, -.15);
    f.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(f); pickables.push(f); ov.__farmer = f;
    // spacer między ciekawymi miejscami farmy
    const SPOTS = [[6.3, 18], [6.3, 8], [6.3, -2], [4.5, -6.8], [-3, -6.8], [-9, -6.8], [-2.5, 5.5], [-6.5, 0], [9.5, 2], [9.5, 9], [12.5, 13.5], [6.3, -9.5]];
    let cur = 1, tgt = 2, wait = 1, ph = 0; f.position.set(SPOTS[cur][0], 0, SPOTS[cur][1]);
    animated.push(dt => {
      let walking = false;
      if (wait > 0) wait -= dt;
      else {
        const [tx, tz] = SPOTS[tgt], dx = tx - f.position.x, dz = tz - f.position.z, d = Math.hypot(dx, dz);
        if (d < .08) { cur = tgt; do tgt = Math.floor(Math.random() * SPOTS.length); while (tgt === cur); wait = 1.5 + Math.random() * 3.5; }
        else {
          walking = true; const want = Math.atan2(-dz, dx); let dr = want - f.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); f.rotation.y += dr * Math.min(1, dt * 6);
          const st = Math.min(d, 1.5 * dt); f.position.x += dx / d * st; f.position.z += dz / d * st; ph += dt * 8;
        }
      }
      const sw = walking ? Math.sin(ph) * .55 : 0;
      legs[0].rotation.z = sw; legs[1].rotation.z = -sw; arms[0].rotation.z = -sw * .8; arms[1].rotation.z = sw * .8;
      f.position.y = walking ? Math.abs(Math.sin(ph)) * .04 : 0;
    });
  }

  /* ---------- sterowanie kamerą ---------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(1, 0, -2);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 8; controls.maxDistance = 85;
  controls.maxPolarAngle = 1.38; controls.minPolarAngle = .25;
  controls.autoRotate = true; controls.autoRotateSpeed = .5;
  controls.addEventListener('start', () => { controls.autoRotate = false; hint.style.opacity = '0'; lab.style.display = 'none'; });

  // stuknięcie: nazwa obiektu
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null, labT = 0, labObj = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    if (!hit) { lab.style.display = 'none'; labObj = null; return; }
    let o = hit.object; while (o && !o.userData.label) o = o.parent;
    if (!o) return;
    labObj = hit.point.clone(); lab.textContent = o.userData.label; lab.style.display = 'block'; labT = performance.now();
  });

  /* ---------- pętla ---------- */
  function resize() { const w = ov.clientWidth, h = ov.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  { // odległość startowa tak, żeby cała farma zmieściła się także na pionowym ekranie
    const hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const dist = Math.min(80, Math.max(40, 24 / Math.tan(hf) * .62));
    camera.position.copy(controls.target).add(new THREE.Vector3(-.16, .58, .8).normalize().multiplyScalar(dist));
    controls.update();
  }
  const clock = new THREE.Clock(); let raf = 0;
  const v = new THREE.Vector3();
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta());
    if (!frozen) animated.forEach(f => f(dt));
    controls.update();
    renderer.render(scene, camera);
    if (labObj) {
      if (performance.now() - labT > 4000) { lab.style.display = 'none'; labObj = null; }
      else { v.copy(labObj).project(camera); lab.style.left = ((v.x + 1) / 2 * ov.clientWidth) + 'px'; lab.style.top = ((1 - v.y) / 2 * ov.clientHeight) + 'px'; }
    }
  }
  loop();

  function close() {
    cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('keydown', onKey);
    controls.dispose();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
    if (scene.environment) scene.environment.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss?.();
    ov.remove(); active = null;
  }
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  ov.querySelector('[data-x]').onclick = close;
  ov.__debug = { camera, controls, animals: dbgAnimals, freeze: () => { frozen = true; } };
  return { close };
}
