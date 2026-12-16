// Farma Julii w 3D — otwiera się po kliknięciu obrazka farmy.
// Buduje scenę z aktualnego stanu gry (pole, dom, młyn, maszyny, zwierzęta) w Three.js.
import * as THREE from '../lib/three/three.module.min.js';
import { OrbitControls } from '../lib/three/OrbitControls.js';
import { makePost } from './gfx/post.js?v=20261213k';
import { makeFarmer, OUTFITS, loadScan } from './gfx/farmer.js?v=20261216b';
import * as TX from './gfx/tex.js?v=20261213k';
import { makeAnimal, disposeAnimals } from './gfx/animals.js?v=20261213k';
import { makeZooAnimal, disposeZoo } from './gfx/zoo.js?v=20261213k';
import { DECO_MAKERS, disposeDeco } from './gfx/deco.js?v=20261213k';

let active = null;

export function open(G) {
  if (active) return;
  active = build(G);
}

function build(G) {
  const { S, C, ANI, HOME, M, HOUSE, produce, iName } = G, TREES = G.TREES || {}, PR = G.PR || {};
  const ZOO = G.ZOO || [], zooOn = !!(G.zooOpen && S.zoo), ZX = 30; // mini zoo na wschód od farmy, za bramą w płocie
  const now = Date.now();
  const DAY_UNTIL = 1797182400000; // wyjątkowo: widok dzienny do 13.12.2026, 17:20 UTC (godzina)
  const P0 = G.pogoda || { phase: (h => h < 6 || h >= 21 ? 'night' : h < 8 || h >= 18 ? 'twilight' : 'day')(new Date().getHours()), wk: 'clear', cloud: 0, wind: 0 };
  const P = Date.now() < DAY_UNTIL ? Object.assign({}, P0, { phase: 'day' }) : P0;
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
@media (max-width:460px){#f3d .top{gap:6px;font-size:15px;padding-left:10px;padding-right:8px}#f3d .top span{line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#f3d .top button{min-width:40px;min-height:40px;width:40px;height:40px;font-size:17px;flex:0 0 auto}}
#f3d button{pointer-events:auto;border:0;border-radius:14px;min-width:46px;min-height:46px;font:800 20px Nunito,system-ui,sans-serif;background:rgba(255,250,240,.92);color:#2e2216;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.3)}
#f3d .zbtn{position:absolute;left:12px;bottom:calc(58px + env(safe-area-inset-bottom,0px));z-index:3;border:2px solid #4f6e2a;background:#fbf3e1;color:#2e2216;font:800 15px Nunito,system-ui,sans-serif;border-radius:999px;padding:9px 16px;box-shadow:0 3px 0 #4f6e2a;cursor:pointer}
#f3d .hint{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(30,22,14,.72);color:#fff;font:700 13px Nunito,system-ui,sans-serif;padding:8px 14px;border-radius:12px;text-align:center;max-width:92vw;transition:opacity .4s;pointer-events:none}
#f3d .lab{position:absolute;transform:translate(-50%,-120%);background:#fffaf1;color:#2e2216;font:800 14px Nunito,system-ui,sans-serif;padding:7px 12px;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap;display:none}
#f3d .load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:700 18px Nunito,system-ui,sans-serif}
</style>
<div class="load">Buduję farmę w 3D…</div>
<div class="top"><span>Farma Julii w 3D</span><button type="button" data-m aria-label="Świąteczna muzyka" title="Muzyka">🎵</button><button type="button" data-s aria-label="Odgłosy w tle" title="Odgłosy">🔊</button><button type="button" data-d aria-label="Taniec" title="Tańcz">💃</button><button type="button" data-o aria-label="Zmień strój farmerki" title="Zmień strój">👗</button><button type="button" data-f aria-label="Podejdź do farmerki" title="Podejdź do farmerki">👩‍🌾</button><button type="button" data-x aria-label="Zamknij widok 3D">✕</button></div>
<div class="hint">Jeden palec: przesuń · dwa palce: obróć i przybliż · stuknij coś, żeby zobaczyć nazwę</div><button type="button" class="zbtn" data-z hidden>🦝 Zoo</button>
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
  const LOW = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(innerWidth, innerHeight) < 820);
  renderer.setPixelRatio(Math.min(LOW ? 1.5 : 2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = night ? 1.3 : 1.12; // używane tylko, gdy postprocessing jest wyłączony (słabszy telefon)
  ov.insertBefore(renderer.domElement, ov.firstChild);

  const scene = new THREE.Scene();
  let skyTop = night ? 0x0b1430 : dusk ? 0x6d8fd0 : 0x5fb0ec, skyBot = night ? 0x2a3a66 : dusk ? 0xf6b98a : 0xcfeaff;
  if (grey) { skyTop = night ? 0x1a1f2a : wk === 'storm' ? 0x4a525c : wk === 'snow' ? 0xb7c2cc : 0x8a97a3; skyBot = night ? 0x2c3340 : wk === 'storm' ? 0x6a727c : wk === 'snow' ? 0xdfe6eb : 0xb9c4cc; }
  scene.fog = new THREE.Fog(skyBot, wk === 'fog' ? 45 : grey ? 85 : 95, wk === 'fog' ? 120 : grey ? 175 : 200);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  camera.position.set(-6, 24, 34);

  /* ---------- niebo ---------- */
  let skyMat;
  {
    let m;
    const g = new THREE.SphereGeometry(200, 48, 24);
    const sd = new THREE.Vector3(night ? -20 : dusk ? 40 : -25, night ? 35 : dusk ? 18 : 42, 25).normalize();
    const cl = wk === 'clear' ? Math.min(.35, (P.cloud || 0) / 160) : wk === 'partly' ? .45 : grey ? .85 : .2;
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: new THREE.Color(skyTop) }, b: { value: new THREE.Color(skyBot) }, sd: { value: sd }, sc: { value: new THREE.Color(night ? 0x8090c0 : dusk ? 0xffa060 : 0xfff0c8) }, cl: { value: cl }, cc: { value: new THREE.Color(night ? 0x2a3348 : grey ? 0xc8ced6 : 0xffffff) }, tm: { value: 0 }, sunOn: { value: night || grey ? 0 : 1 } },
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b,sd,sc,cc;uniform float cl,tm,sunOn;varying vec3 p;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n(q);q*=2.03;w*=.5;}return s;}
void main(){vec3 d=normalize(p);float t=clamp(d.y*1.6+.08,0.,1.);vec3 c=mix(b,a,pow(t,.8));
float sg=max(dot(d,sd),0.);c+=sc*(pow(sg,8.)*.35+pow(sg,64.)*.6)*sunOn;c+=sc*smoothstep(.9994,.9997,sg)*6.*sunOn;
if(d.y>0.){vec2 uv=d.xz/(d.y+.12)*1.6+vec2(tm*.01,0.);float f=fbm(uv)+.5*fbm(uv*2.7+3.1);float k=smoothstep(1.15-cl*.8,1.45-cl*.6,f)*smoothstep(0.,.25,d.y);
vec3 cloud=cc*(.85+.3*fbm(uv*1.7+1.))+sc*pow(sg,4.)*.25*sunOn;c=mix(c,cloud,k*.92);}
gl_FragColor=vec4(c,1.);}`
    });
    scene.add(new THREE.Mesh(g, m)); skyMat = m;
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
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(150, 16), new THREE.MeshBasicMaterial({ color: night ? 0x1c2418 : wk === 'snow' ? 0xdfe8ee : 0x6d7a52 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1; es.add(gnd);
    scene.environment = pmrem.fromScene(es, 0.04).texture; scene.environmentIntensity = night ? .6 : .65; }

  /* ---------- światło ---------- */
  scene.add(new THREE.HemisphereLight(night ? 0x6677bb : 0xdff1ff, night ? 0x24241a : 0x8a7f62, night ? 0.75 : 0.5));
  const sun = new THREE.DirectionalLight(night ? 0x9fb4ff : dusk ? 0xffc48a : 0xfff3dc, night ? (grey ? 0.45 : 1.15) : grey ? 0.9 : 2.4);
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
    const g = new THREE.ExtrudeGeometry(s, { depth: w + .3, bevelEnabled: false }); g.translate(0, 0, -(w + .3) / 2); g.rotateY(Math.PI / 2);
    const o = mesh(g, tmat('tiles', c)); o.scale.y = 1; return o;
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // materiały z teksturami (UV w metrach): tynk, deski, dachówki, kamień
  const REP = { plaster: .5, wood: .8, tiles: .45, stone: .5, soil: .7 }, tmCache = new Map();
  const hx = c => '#' + new THREE.Color(c).getHexString();
  const tmat = (kind, c, o = {}) => { const key = kind + c + JSON.stringify(o); if (!tmCache.has(key)) {
      const t = kind === 'wood' ? TX.wood(hx(c), hx(new THREE.Color(c).multiplyScalar(.72)), o.plank || 64) : TX[kind](hx(c));
      t.map.repeat.setScalar(REP[kind]); t.normalMap.repeat.setScalar(REP[kind]);
      tmCache.set(key, new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughness: o.r ?? .9, normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1) })); }
    return tmCache.get(key); };
  const tbox = (w, h, d, kind, c, x, y, z, o) => mesh(TX.boxUV(new THREE.BoxGeometry(w, h, d), w, h, d), tmat(kind, c, o), x, y, z);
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
      const zb = v => Math.min(1, Math.max(0, v)), zf = zooOn ? zb((x - ZX + 4) / 6) * zb((ZX + 72 - x) / 8) * zb((z + 24) / 7) * zb((10 - z) / 7) : 0; // płaska dolina pod zoo
      const hl = hills * (1 - zf * zf * (3 - 2 * zf));
      const onPath = (Math.abs(x - 6.3) < 2.4 && z > -17 && z < 25) || (Math.abs(z + 6.8) < 2.4 && x > -21 && x < 15);
      p.setY(i, hl + (onPath ? 0 : Math.sin(x * .3) * Math.cos(z * .27) * .06));
    }
    g.computeVertexNormals();
    { const cols = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i);
        const n = Math.sin(x * .13 + Math.cos(z * .11) * 2) * Math.cos(z * .09 + Math.sin(x * .07) * 1.5) * .5 + .5, m = Math.sin(x * .41 + z * .23) * Math.sin(z * .37 - x * .19) * .5 + .5;
        c.setRGB(1.0 + n * .08, 1.0 + n * .04, .84 + n * .08).lerp(new THREE.Color(.82, .94, .82), m * .5);
        const pe = Math.min(Math.abs(Math.abs(x - 6.3) - 1.9), Math.abs(Math.abs(z + 6.8) - 1.9)); if (wk !== 'snow' && pe < .9 && Math.hypot(x, z) < 30) c.lerp(new THREE.Color(1.0, .9, .72), (1 - pe / .9) * .5);
        cols.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); }
    const gt = TX.grass(wk === 'snow', night); gt.map.repeat.set(48, 48); gt.normalMap.repeat.set(48, 48);
    const grass = new THREE.MeshStandardMaterial({ map: gt.map, normalMap: gt.normalMap, normalScale: new THREE.Vector2(.6, .6), vertexColors: true, roughness: .95 });
    const ground = mesh(g, grass, 0, 0, 0, false); ground.receiveShadow = true; scene.add(ground);
    // ścieżki
    const gv = TX.gravel();
    const pathPlane = (w, l, x, y, z, along) => {
      const mp = gv.map.clone(), nm = gv.normalMap.clone(), al = TX.edgeAlpha(); [mp, nm].forEach(t => { t.needsUpdate = true; t.repeat.set(w / 3, l / 3); }); al.repeat.set(1, l / 12);
      const m = new THREE.MeshStandardMaterial({ map: mp, normalMap: nm, alphaMap: al, alphaTest: .5, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const o = mesh(new THREE.PlaneGeometry(w + .9, l), m, x, y, z, false); o.rotation.x = -Math.PI / 2; if (along) o.rotation.z = Math.PI / 2; o.receiveShadow = true; scene.add(o); return o;
    };
    pathPlane(3, 40, 6.3, .035, 4, false); pathPlane(3, 34, -3, .037, -6.8, true);
    if (zooOn) pathPlane(3, 84, 56, .036, -6.8, true); // droga do zoo i aleja między wybiegami
    // latarnie: ciepłe światło na ścieżkach (mocniejsze o zmierzchu, w nocy i przy złej pogodzie)
    const dim = night ? 1 : dusk || grey ? .7 : .28;
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,214,140,.95)'); gr.addColorStop(.45, 'rgba(255,190,100,.35)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
    const glowT = new THREE.CanvasTexture(gc); glowT.colorSpace = THREE.SRGBColorSpace;
    const glowM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: .32 * dim, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    const lampLight = dim >= .7; // prawdziwe światło latarni o zmierzchu, w nocy i przy złej pogodzie
    const headM = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc96a, emissiveIntensity: .4 + 1.6 * dim });
    const lamp = (x, z, rot) => { const face = 1;
      const l = new THREE.Group(); l.userData.label = 'Latarnia';
      l.add(cyl(.07, .1, 2.8, 0x2e3a33, 0, 1.4, 0, 8)); l.add(cyl(.16, .2, .18, 0x2e3a33, 0, .09, 0, 8));
      l.add(box(.06, .06, .55, 0x2e3a33, 0, 2.75, .25 * face));
      const head = mesh(new THREE.CylinderGeometry(.13, .2, .32, 8), headM, 0, 2.55, .5 * face); l.add(head); l.add(cone(.24, .18, 0x2e3a33, 0, 2.78, .5 * face, 8));
      if (G.xmas) { for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(.105, .03, 6, 12), mat(i % 2 ? 0xffffff : 0xd62f3a), 0, .5 + i * .38, 0, false); r.rotation.x = Math.PI / 2; r.rotation.y = .4; l.add(r); } l.add(box(.32, .16, .06, 0xd62f3a, 0, 2.3, .09)); }
      const pool = null;
      if (lampLight) { const pl = new THREE.PointLight(0xffc27a, (night ? 11 : 7) * dim, 11, 2); pl.position.set(0, 2.4, .5 * face); l.add(pl); }
      l.position.set(x, 0, z); l.rotation.y = rot; l.traverse(o => { if (o.isMesh && o !== pool) o.castShadow = true; }); scene.add(l); pickables.push(l);
    };
    [-12, -5.5, 1, 7.5, 14, 20.5].forEach((z, i) => i % 2 ? lamp(8.2, z, -Math.PI / 2) : lamp(4.4, z, Math.PI / 2)); // wzdłuż ścieżki do bramy
    [-18, -10.5, -3, 4.5].forEach((x, i) => i % 2 ? lamp(x, -4.9, Math.PI) : lamp(x, -8.7, 0)); // ścieżka między domem a młynem
    // staw
    const wt = TX.water(), pondM = new THREE.MeshStandardMaterial({ color: night ? 0x10264a : wk === 'snow' ? 0x9fb8c8 : 0x2f7fb0, roughness: wk === 'snow' ? .3 : .04, metalness: .15, normalMap: wt.normalMap, normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1.6 });
    animated.push(dt => { wt.normalMap.offset.x += dt * .012; wt.normalMap.offset.y += dt * .007; });
    const pond = mesh(new THREE.CircleGeometry(4.2, 48), pondM, -21, .04, 13, false);
    { const bed = mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 1 }), -21, .02, 13, false); bed.rotation.x = -Math.PI / 2; scene.add(bed); }
    if (wk !== 'snow') { // pałki wodne przy brzegu
      const rg = new THREE.CylinderGeometry(.012, .018, 1.2, 4); rg.translate(0, .6, 0); const hg = new THREE.CapsuleGeometry(.035, .16, 2, 6); hg.translate(0, 1.15, 0);
      const nR = 60, reeds = new THREE.InstancedMesh(rg, mat(0x5f8a3a), nR), heads = new THREE.InstancedMesh(hg, mat(0x6b4426), nR), o = new THREE.Object3D();
      for (let i = 0; i < nR; i++) { const a = rnd(.3, 2.6) + (i % 2 ? Math.PI : 0), r = rnd(3.7, 4.6); o.position.set(-21 + Math.cos(a) * r, 0, 13 + Math.sin(a) * r); o.rotation.set(rnd(-.12, .12), 0, rnd(-.12, .12)); o.scale.setScalar(rnd(.7, 1.2)); o.updateMatrix(); reeds.setMatrixAt(i, o.matrix); heads.setMatrixAt(i, o.matrix); }
      reeds.castShadow = heads.castShadow = true; scene.add(reeds, heads);
    }
    pond.rotation.x = -Math.PI / 2; pond.userData.label = 'Staw'; scene.add(pond); pickables.push(pond);
    { const rg = new THREE.IcosahedronGeometry(1, 2), P = rg.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.multiplyScalar(1 + Math.sin(v.x * 5) * Math.sin(v.y * 4 + 1) * Math.sin(v.z * 6) * .18); P.setXYZ(i, v.x, v.y * .7, v.z); } rg.computeVertexNormals();
      const st = TX.stone('#9a958a'), rm = new THREE.MeshStandardMaterial({ color: 0xb0aaa0, map: st.map, normalMap: st.normalMap, roughness: .85 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + rnd(-.1, .1), r = rnd(.3, .6), rk = mesh(rg, rm, -21 + Math.cos(a) * 4.5, r * .3, 13 + Math.sin(a) * 4.5); rk.scale.set(r * rnd(.9, 1.4), r, r); rk.rotation.y = rnd(0, 6); scene.add(rk); } }
  }

  /* ---------- trawa: tysiące źdźbeł kołysanych wiatrem ---------- */
  // ozdoby ogrodu: stałe miejsca dla każdego rodzaju (x, z, obrót)
  const DECO_SPOTS = { krasnal: [[11, 20.5, -1.2], [-16, 9.5, .8], [4, 8.6, 2.6], [-10.5, -3, .3], [-17.5, 17.8, 1.6]], flaming: [[-17.6, 14.2, 0], [-18.4, 15.8, 0]], klomb: [[11.2, 24.3, 0], [17, 20.6, 0]],
    budka: [[-11.2, 12, 0]], lawka: [[14, 19.7, 0]], taczka: [[2.3, -9.8, .4]], strach: [[-7.6, -1.5, 0]], hustawka: [[.6, 21.5, 0]], studnia: [[-9.2, 3.6, 0]], fontanna: [[14, 22.6, 0]], altana: [[-13, 21, 0]],
    koloseum: [[-2, -18.8, 0]], luk: [[6.3, 25.6, 0]], akwedukt: [[-12.5, -21.2, -.15]], swiatynia: [[-6, 24.6, Math.PI]], kolumna: [[3.6, 23.4, 0], [9, 23.4, 0], [-9.6, 22.6, 0], [-2.4, 22.6, 0]],
    posag: [[-5.4, -13.8, -1.2], [1.4, -13.8, -1.9]], amfora: [[-6.6, -17.2, 0], [2.8, -16.4, .5], [2.4, -20.6, 1]], rydwan: [[-7.8, -10.6, -.4]] };
  const decoBuilt = [];
  for (const [k, n] of Object.entries(S.deco || {})) { if (!DECO_MAKERS[k] || !DECO_SPOTS[k]) continue; for (let i = 0; i < Math.min(n | 0, DECO_SPOTS[k].length); i++) { const [x, z, ry] = DECO_SPOTS[k][i], d = DECO_MAKERS[k](i); decoBuilt.push({ k, x, z, ry, d }); } }
  const MSLOT = [[-14, -3], [-18.6, -3], [-14, 1.4], [-18.6, 1.4], [-14, 5.8], [-18.6, 5.8], [-23.2, -3], [-23.2, 1.4], [-23.2, 5.8], [-16.5, -11.6], [-21.2, -11.6]];
  const windU = { value: 0 }, nMach = Object.keys(M).filter(k => k !== 'mlyn' && S.mach[k]).length;
  if (wk !== 'snow') {
    const N = LOW ? 22000 : 60000, SEG = 4, pos = [], uv = [], nor = [], col = [], idx = [];
    for (let k = 0; k <= SEG; k++) { const t = k / SEG, w = .5 * (1 - t) ** .9; pos.push(-w, t, 0, w, t, 0); uv.push(0, t, 1, t); nor.push(0, 1, .25, 0, 1, .25); const v = .55 + t * .6; col.push(v, v, v, v, v, v); if (k < SEG) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bg.setIndex(idx);
    const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
    bm.onBeforeCompile = sh => { sh.uniforms.uT = windU; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3][0], 0., instanceMatrix[3][2]); float hh = uv.y * uv.y;
      float wv = sin(uT * 1.6 + ip.x * .32 + ip.z * .21) * .6 + sin(uT * 2.9 + ip.x * .8 - ip.z * .5) * .3;
      transformed.z += hh * (.1 + wv * .06); transformed.y -= hh * .03;`); };
    const blades = new THREE.InstancedMesh(bg, bm, N), o = new THREE.Object3D(), c = new THREE.Color();
    const free = (x, z) => !((zooOn && x > ZX - 1 && z > -18 && z < 5) || (Math.abs(x) < 5.3 && z > -7.4 && z < 5.4) || (Math.abs(x - 6.3) < 1.7 && z > -16 && z < 24) || (Math.abs(z + 6.8) < 1.7 && x > -20 && x < 14) ||
      (x > 9.4 && x < 24.2 && z > -3.2 && z < 18.2) || (x > 3 && x < 24 && z < -6.5) ||  Math.hypot(x + 21, z - 13) < 4.4 || Math.hypot(x + 11, z + 13) < 3.2 || (S.orch?.n && z > 9.2 && z < 17.3 && x > -9.8 && x < 3.3 && [[-8.5, 10.5], [-5, 10.5], [-1.5, 10.5], [2, 10.5], [-8.5, 16], [-5, 16], [-1.5, 16], [2, 16]].some(([a, b]) => Math.hypot(x - a, z - b) < 1.1)) || MSLOT.slice(0, nMach).some(([a, b]) => Math.abs(x - a) < 2 && Math.abs(z - b) < 2.2) || decoBuilt.some(o => o.k !== 'flaming' && Math.hypot(x - o.x, z - o.z) < o.d.r));
    let n = 0;
    for (let tries = 0; n < N && tries < N * 3; tries++) {
      const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 36; if (r > 29 && Math.random() < (r - 29) / 8) continue; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z)) continue;
      const hgt = rnd(.18, .42) * (Math.random() < .08 ? 1.6 : 1) * (r > 30 ? 1.25 : 1);
      o.position.set(x, 0, z); o.rotation.set(0, rnd(0, 6.28), 0); o.scale.set(rnd(.035, .06), hgt, 1); o.updateMatrix(); blades.setMatrixAt(n, o.matrix);
      const pn = Math.sin(x * .13 + Math.cos(z * .11) * 2) * Math.cos(z * .09) * .5 + .5;
      blades.setColorAt(n, c.setHSL(rnd(.22, .29) - pn * .03, rnd(.5, .7), night ? rnd(.15, .24) : rnd(.28, .42) + pn * .04)); n++;
    }
    blades.count = n; blades.receiveShadow = true; blades.frustumCulled = false; scene.add(blades);
    animated.push(dt => windU.value += dt * (1 + Math.min(2, (P.wind || 0) / 10)));
  }

  for (const o of decoBuilt) { const g = o.d.group; g.position.set(o.x, 0, o.z); g.rotation.y += o.ry; g.userData.label = (G.DECO?.[o.k]?.n) || 'Ozdoba'; g.traverse(m => { if (m.isMesh && m.castShadow !== false) m.castShadow = true; }); scene.add(g); pickables.push(g);
    if (o.d.tick) animated.push(() => o.d.tick(performance.now() / 1000));
    if (G.xmas && o.k === 'krasnal') { /* krasnal ma już czerwoną czapkę */ } }
  /* ---------- drzewa i dekoracje ---------- */
  // drzewa: korony z "bulwiastych" brył z szumem, liście z mapą normalnych, kora, kołysanie
  const lv = TX.leaves(), bk = TX.bark();
  const leafM = [0x3f7f2f, 0x4f8f34, 0x5c9a38, 0x3a6f2c].map(c => new THREE.MeshStandardMaterial({ color: wk === 'snow' ? 0x6f8a62 : c, map: lv.map, normalMap: lv.normalMap, vertexColors: true, roughness: .85 }));
  const pineM = [0x2c5e2a, 0x356b30, 0x2a5426].map(c => new THREE.MeshStandardMaterial({ color: c, map: lv.map, normalMap: lv.normalMap, vertexColors: true, roughness: .9 }));
  const barkM = new THREE.MeshStandardMaterial({ map: bk.map, normalMap: bk.normalMap, roughness: .95 });
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: .7 });
  const blob = (() => { const out = []; for (let v = 0; v < 4; v++) { const g = new THREE.IcosahedronGeometry(1, 3), P = g.attributes.position, p = new THREE.Vector3(), cols = [];
      const o1 = Math.random() * 10, o2 = Math.random() * 10;
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const n = Math.sin(p.x * 4.1 + o1) * Math.sin(p.y * 3.7 + o2) * Math.sin(p.z * 4.3) * .14 + Math.sin(p.x * 9 + p.z * 8 + o1) * .05; p.multiplyScalar(1 + n); P.setXYZ(i, p.x, p.y, p.z); const sh = .62 + (p.y * .5 + .5) * .5 + n; cols.push(sh, sh, sh); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); out.push(g); } return out; })();
  const pineLayer = (() => { const g = new THREE.ConeGeometry(1, 1, 18, 3, true), P = g.attributes.position, p = new THREE.Vector3(), cols = [];
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const a = Math.atan2(p.z, p.x), low = p.y < -.4; if (low) { p.y += Math.sin(a * 9) * .06 - .05; const r = 1 + Math.sin(a * 9) * .07; p.x *= r; p.z *= r; } P.setXYZ(i, p.x, p.y, p.z); const sh = .65 + (p.y + .5) * .5; cols.push(sh, sh, sh); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g; })();
  const trees = [], soilRingM = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 1 });
  const tree = (x, z, s = 1) => {
    const g = new THREE.Group(); g.userData.label = 'Drzewo';
    if (Math.random() < .5) { // świerk
      g.add(mesh(new THREE.CylinderGeometry(.16 * s, .32 * s, 2.4 * s, 10), barkM, 0, 1.2 * s, 0));
      const m = pineM[Math.floor(Math.random() * 3)];
      for (let i = 0; i < 5; i++) { const r = (1.9 - i * .36) * s, h = (2 - i * .2) * s, l = mesh(pineLayer, m, 0, (2.2 + i * .95) * s, 0); l.scale.set(r, h, r); l.rotation.y = i; g.add(l);
        if (wk === 'snow') { const sn = mesh(pineLayer, snowM, 0, (2.3 + i * .95) * s, 0); sn.scale.set(r * .85, h * .7, r * .85); g.add(sn); } }
    } else { // liściaste
      g.add(mesh(new THREE.CylinderGeometry(.2 * s, .36 * s, 2.6 * s, 10), barkM, 0, 1.3 * s, 0));
      for (const [bx, by, bz] of [[.5, 2.3, .2], [-.4, 2.5, -.3]]) { const br = mesh(new THREE.CylinderGeometry(.07 * s, .12 * s, 1.1 * s, 6), barkM, bx * .5 * s, by * s, bz * .5 * s); br.rotation.set(bz * 1.2, 0, -bx * 1.2); g.add(br); }
      const m = leafM[Math.floor(Math.random() * 4)];
      for (let i = 0; i < 6; i++) { const r = (1.0 + Math.random() * .5) * s, b = mesh(blob[i % 4], m, rnd(-.8, .8) * s, (3.3 + rnd(0, 1.4)) * s, rnd(-.8, .8) * s); b.scale.set(r, r * .85, r); b.rotation.y = rnd(0, 6); g.add(b); }
    }
    g.position.set(x, 0, z); g.rotation.y = rnd(0, 6); g.userData.ph = Math.random() * 6; scene.add(g); trees.push(g); return g;
  };
  animated.push(() => { const t = performance.now() / 1000, k = .012 + Math.min(.03, (P.wind || 0) / 900); for (const g of trees) { g.rotation.z = Math.sin(t * .9 + g.userData.ph) * k; g.rotation.x = Math.cos(t * .7 + g.userData.ph) * k * .6; } });
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + rnd(-.05, .05), r = rnd(31, 42), x = Math.cos(a) * r, z = Math.sin(a) * r; if (zooOn && x > 24 && z > -26 && z < 14) continue; tree(x, z, rnd(.9, 1.5)); }
  [[-25, 6], [-20, 21], [27, -16], [-27, -18]].forEach(([x, z]) => { if (!(zooOn && x > 24)) tree(x, z, 1.2); });
  /* ---------- sad owocowy: 2 rzędy drzewek za polem ---------- */
  const ORCH_POS = [[-8.5, 10.5], [-5, 10.5], [-1.5, 10.5], [2, 10.5], [-8.5, 16], [-5, 16], [-1.5, 16], [2, 16]];
  if (S.orch && S.orch.n) {
    const fruitG = new THREE.SphereGeometry(.11, 10, 8);
    S.orch.t.forEach((x, i) => {
      const [px, pz] = ORCH_POS[i] || ORCH_POS[7];
      const ring = mesh(new THREE.CircleGeometry(1.1, 24), soilRingM, px, .045, pz, false); ring.rotation.x = -Math.PI / 2; ring.receiveShadow = true; scene.add(ring);
      if (!x || !TREES[x.k]) return;
      const T = TREES[x.k], ready = now >= x.at, stage = x.h ? 1 : Math.min(1, (now - x.pt) / (T.grow * 1000)), s = x.h ? 1 : .3 + .7 * stage;
      const left = Math.max(0, Math.ceil((x.at - now) / 60000));
      const g = group(`${T.n}${ready ? ` — gotowe ${T.y}× ${(PR[T.fruit]?.n || '').toLowerCase()}!` : x.h ? ` — owoce za ${left} min` : ` — rośnie (${Math.round(stage * 100)}%)`}`);
      g.add(mesh(new THREE.CylinderGeometry(.11, .17, 1.5, 9), barkM, 0, .75, 0));
      for (const [bx, bz] of [[.35, .1], [-.3, -.2], [0, .35]]) { const br = mesh(new THREE.CylinderGeometry(.04, .07, .8, 6), barkM, bx * .6, 1.55, bz * .6); br.rotation.set(bz * 1.3, 0, -bx * 1.3); g.add(br); }
      const crown = new THREE.Group(); crown.position.y = 2.15; g.add(crown);
      const lm = leafM[(i + 1) % 4];
      for (let b = 0; b < 5; b++) { const a = b / 5 * 6.28, r = b === 4 ? 0 : .55, bl = mesh(blob[b % 4], lm, Math.cos(a) * r, b === 4 ? .45 : rnd(-.1, .25), Math.sin(a) * r); bl.scale.setScalar(b === 4 ? .85 : .7); crown.add(bl); }
      if (ready) { const fm = mat(T.col, { r: .35 }); for (let f = 0; f < 16; f++) { const a = f * 2.4, yy = rnd(-.35, .75), rr = 1.02 - Math.abs(yy - .2) * .35, fr = mesh(fruitG, fm, Math.cos(a) * rr, yy, Math.sin(a) * rr); crown.add(fr); } }
      else if (!x.h && stage > .66 || x.h && (x.at - now) < T.every * 400) { const bm = mat(0xfff6f8, { r: .6 }); for (let f = 0; f < 22; f++) { const a = f * 2.4, yy = rnd(-.3, .8), rr = 1.0 - Math.abs(yy - .2) * .3; crown.add(mesh(new THREE.SphereGeometry(.05, 6, 5), bm, Math.cos(a) * rr, yy, Math.sin(a) * rr)); } }
      if (ready) { const halo = mesh(new THREE.RingGeometry(.9, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xf2b632, transparent: true, opacity: .8 }), 0, .06, 0, false); halo.rotation.x = -Math.PI / 2; g.add(halo); animated.push(() => halo.scale.setScalar(1 + Math.sin(performance.now() / 300) * .06)); }
      g.scale.setScalar(s); g.position.set(px, 0, pz); g.rotation.y = i * 1.3; scene.add(g); pickables.push(g); trees.push(g); g.userData.ph = i;
    });
  }
  // kwiatki
  const fl = [0xff6b8b, 0xffd23f, 0xffffff, 0xb36ae2];
  for (let i = 0; i < 120; i++) { const a = rnd(0, 6.28), r = rnd(22, 31); scene.add(sph(.12, fl[i % 4], Math.cos(a) * r, .15, Math.sin(a) * r, {}, 6)); }
  // płot dookoła
  {
    const postG = TX.boxUV(new THREE.BoxGeometry(.18, 1, .18), .18, 1, .18), railM = tmat('wood', 0xa8784a, { plank: 256 }), postM = tmat('wood', 0x8c5a2e, { plank: 256 });
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2, r = 28.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x - 6.3) < 2 && z > 0) continue; // brama na ścieżce
      if (zooOn && x > 0 && Math.abs(z + 6.8) < 2.2) continue; // brama do zoo
      scene.add(mesh(postG, postM, x, .5, z));
      const a2 = (i + 1) / 64 * Math.PI * 2, x2 = Math.cos(a2) * r, z2 = Math.sin(a2) * r;
      if (Math.abs((x + x2) / 2 - 6.3) < 2 && z > 0) continue;
      if (zooOn && x > 0 && Math.abs((z + z2) / 2 + 6.8) < 2.2) continue;
      const len = Math.hypot(x2 - x, z2 - z);
      for (const y of [.4, .8]) { const rl = mesh(new THREE.BoxGeometry(len, .08, .06), railM, (x + x2) / 2, y, (z + z2) / 2); rl.rotation.y = -Math.atan2(z2 - z, x2 - x); scene.add(rl); }
    }
  }

  /* ---------- pole ---------- */
  const st = TX.soil(); st.map.repeat.set(1, 1); st.normalMap.repeat.set(1, 1);
  const soilM = new THREE.MeshStandardMaterial({ map: st.map, normalMap: st.normalMap, roughness: 1 }), wetM = new THREE.MeshStandardMaterial({ map: st.map, normalMap: st.normalMap, color: 0x8a7a72, roughness: .45 });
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
      case 'rp': for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + .3, d = i ? .17 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = (.75 + (i % 3) * .12) * (ripe ? 1 : .55 + .45 * Math.min(1, r)); // rzepak: kępa łodyg z żółtymi kwiatostanami
          g.add(cyl(.012, .016, h, G3.stem, x, h / 2, z, 4)); const lf = sph(.09, G3.leaf2, x * 1.4, .18, z * 1.4, { flat: true }, 6); lf.scale.set(.6, .3, 1.5); lf.rotation.y = -a; g.add(lf);
          if (ripe || r > .55) for (let p = 0; p < 9; p++) g.add(sph(.04, ripe ? (p % 2 ? col : 0xffe45c) : 0xa8cf5a, x + Math.cos(p * 2.4) * .055 * (1 - p / 12), h - .03 + p * .016, z + Math.sin(p * 2.4) * .055 * (1 - p / 12), {}, 5)); }
        break;
      case 'sa': case 'ka': leaves(6, k === 'ka' ? .22 : .17, .1, 0x7fbf4a); if (ripe) { const hd = sph(k === 'ka' ? .26 : .19, col, 0, .16, 0, { flat: false }, 12); hd.scale.y = .8; g.add(hd); } break;
      case 'ce': for (let i = 0; i < 6; i++) { const c = cone(.025, .55, G3.leaf, Math.cos(i) * .05, .35, Math.sin(i) * .05, 5); c.rotation.z = Math.cos(i) * .2; c.rotation.x = Math.sin(i) * .2; g.add(c); } if (ripe) g.add(sph(.13, col, 0, .1, 0, {}, 10)); break;
      case 'og': case 'ar': leaves(5, .24, .08, G3.leaf2); leaves(3, .16, .15); if (ripe) { if (k === 'ar') { const w = sph(.32, col, .1, .25, 0, {}, 14); w.scale.set(1.15, .9, .9); g.add(w); } else for (let i = 0; i < 3; i++) { const o = mesh(new THREE.CapsuleGeometry(.05, .2, 4, 8), mat(col), Math.cos(i * 2.1) * .25, .07, Math.sin(i * 2.1) * .25); o.rotation.z = Math.PI / 2; o.rotation.y = i * 2.1; g.add(o); } } break;
      case 'pa': case 'bk': g.add(cyl(.025, .03, .7, G3.stem, 0, .35, 0, 5)); leaves(5, .2, .35); leaves(4, .16, .6); if (ripe) for (let i = 0; i < 4; i++) { const o = mesh(new THREE.CapsuleGeometry(k === 'bk' ? .07 : .06, k === 'bk' ? .16 : .1, 4, 8), mat(col, { r: .3 }), Math.cos(i * 1.6) * .2, .3 + (i % 2) * .15, Math.sin(i * 1.6) * .2); g.add(o); } break;
      case 'tu': case 'ro': case 'la': case 'pi': case 'li': {
        const n = k === 'la' ? 7 : 3;
        for (let i = 0; i < n; i++) { const a = i / n * 6.28, ox = Math.cos(a) * (n > 3 ? .14 : .12), oz = Math.sin(a) * (n > 3 ? .14 : .12), h = k === 'la' ? .55 : .62 + (i % 2) * .1;
          g.add(cyl(.012, .015, h, G3.stem, ox, h / 2, oz, 4));
          if (k !== 'la') { const lf = sph(.08, G3.leaf, ox * 1.6, .2, oz * 1.6, { flat: true }, 6); lf.scale.set(.5, .3, 1.4); lf.rotation.y = -a; g.add(lf); }
          if (!(ripe || r > .66)) continue;
          const fc = ripe ? col : 0x9ccc4a;
          if (k === 'tu') { const b = cone(.07, .14, fc, ox, h + .04, oz, 8); b.rotation.x = Math.PI; g.add(b); g.add(sph(.072, fc, ox, h + .1, oz, {}, 8)); }
          else if (k === 'ro' || k === 'pi') { const b = sph(k === 'pi' ? .11 : .085, fc, ox, h + .05, oz, {}, 10); b.scale.y = .8; g.add(b); }
          else if (k === 'li') { for (let p = 0; p < 6; p++) { const pt = sph(.07, fc, ox + Math.cos(p) * .06, h + .04, oz + Math.sin(p) * .06, {}, 6); pt.scale.set(.5, .3, 1.3); pt.rotation.y = -p; g.add(pt); } g.add(sph(.025, 0xe8762a, ox, h + .08, oz, {}, 5)); }
          else for (let p = 0; p < 6; p++) g.add(sph(.028, ripe ? (p % 2 ? 0x8466c4 : col) : fc, ox, h - .12 + p * .035, oz, {}, 5));
        }
        break; }
    }
    g.scale.setScalar(s);
    return g;
  }
  {
    const rows = S.rows, sp = 1.55, w = 6 * sp, d = rows * sp, ox = -w / 2 + sp / 2, oz = -d / 2 + sp / 2 - 1;
    scene.add(tbox(w + .6, .12, d + .6, 'soil', 0, 0, .03, oz - sp / 2 + d / 2, { ns: .8 })); // obrzeże pola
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
    const glass = night ? mat(WIN, winMat) : mat(0x8fb8d0, { r: .04, m: .6 });
    const windows = (xs, y, z, w = .9, h = 1) => xs.forEach(x => { g.add(box(w, h, .06, WIN, x, y, z, night ? winMat : { r: .04, m: .6 }));
      for (const [fw, fh, fx, fy] of [[w + .16, .08, 0, h / 2], [w + .16, .08, 0, -h / 2], [.08, h, -w / 2, 0], [.08, h, w / 2, 0], [.04, h, 0, 0], [w, .04, 0, .05]]) g.add(box(fw, fh, .1, 0xffffff, x + fx, y + fy, z + .03));
      g.add(box(w + .3, .1, .2, 0xf0ece4, x, y - h / 2 - .08, z + .06));
      for (const sd of [-1, 1]) g.add(tbox(w * .45, h + .06, .05, 'wood', 0x3f6b4a, x + sd * (w / 2 + w * .27), y, z + .02, { plank: 32 })); });
    if (lv === 0) { // ruina
      g.add(tbox(6, 2.2, .45, 'stone', 0xb9a585, 0, 1.1, -2)); g.add(tbox(.45, 1.6, 4, 'stone', 0xb9a585, -3, .8, 0));
      g.add(box(2.4, 1, .45, 0xa89474, 2, .5, 2)); g.add(box(.45, 2.6, 2, 0xb9a585, 3, 1.3, -1));
      for (let i = 0; i < 8; i++) g.add(box(rnd(.3, .7), rnd(.2, .5), rnd(.3, .6), 0x9c8c70, rnd(-2.5, 2.5), .2, rnd(-1.5, 2.5)));
      const b = box(4, .15, .3, 0x6e5a44, -1, 2.3, -.5); b.rotation.z = .4; g.add(b);
      return g;
    }
    if (lv === 1 || lv === 2) {
      const H = lv === 1 ? 3.2 : 6;
      g.add(tbox(7, H, 5.5, 'plaster', 0xf4ead6, 0, H / 2, 0)); g.add(tbox(7.2, .45, 5.7, 'stone', 0xa49c90, 0, .22, 0));
      const r = roof(7.6, 6.4, 2.6, 0xb23a2a); r.position.y = H; g.add(r);
      g.add(tbox(1.3, 2.1, .1, 'wood', 0x7a4a24, 0, 1.05, 2.78, { plank: 32 })); g.add(box(1.5, .12, .16, 0xffffff, 0, 2.15, 2.8)); g.add(sph(.05, 0xd9b04a, .45, 1.05, 2.86, { m: .8, r: .3 }, 8)); g.add(tbox(1.6, .14, .5, 'stone', 0xa49c90, 0, .07, 3.0));
      windows([-2.3, 2.3], 1.8, 2.78);
      if (lv === 2) { windows([-2.3, 0, 2.3], 4.4, 2.78); g.add(box(3, .15, 1, 0x8c5a2e, 0, 3.4, 3.2)); for (let x = -1.4; x <= 1.4; x += .35) g.add(box(.06, .7, .06, 0x8c5a2e, x, 3.8, 3.65)); }
      g.add(tbox(.7, 1.8, .7, 'stone', 0x9a5a43, 2.2, H + 1.6, -1));
      return g;
    }
    if (lv === 3) { // willa
      g.add(tbox(10, 3.4, 6, 'plaster', 0xfbfaf5, 0, 1.7, 0)); g.add(tbox(6, 2.6, 4.4, 'plaster', 0xf4f1e8, 0, 4.7, -.4));
      g.add(box(10.6, .3, 6.6, 0xc2603a, 0, 3.5, 0)); g.add(box(6.6, .3, 5, 0xc2603a, 0, 6.1, -.4));
      for (const x of [-1.8, -.6, .6, 1.8]) g.add(cyl(.18, .18, 3.4, 0xe9e4d6, x, 1.7, 3.3, 10));
      windows([-3.8, 3.8], 1.8, 3.02, 1.6, 1.4); windows([-1.6, 1.6], 4.8, 1.82, 1, 1.1);
      g.add(box(1.4, 2.4, .1, 0x7a4a24, 0, 1.2, 3.02));
      const pool = mesh(new THREE.BoxGeometry(4.5, .1, 2.6), mat(0x5fb6e8, { r: .1, m: .2 }), -7.6, .06, 2.5, false); g.add(pool); g.add(box(5, .12, 3.1, 0xe8e2d0, -7.6, .03, 2.5));
      return g;
    }
    if (lv === 4) { // pałac
      g.add(tbox(16, 4.4, 6, 'plaster', 0xf6e7c8, 0, 2.2, 0)); g.add(tbox(5, 7, 6.6, 'plaster', 0xfbefd6, 0, 3.5, 0));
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
    g.add(tbox(15, 5, 6, 'stone', stone, 0, 2.5, 0)); g.add(tbox(5.5, 8, 6.4, 'stone', 0xb8b8c2, 0, 4, 0));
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
      for (let i = 0; i < 6; i++) { const p = sph(.35, night ? 0x6a7080 : 0xffffff, 0, 0, 0, { t: .5 }, 8); p.castShadow = false; scene.add(p); const ph = i / 6; animated.push(() => { const k = (performance.now() / 4000 + ph) % 1; const base = new THREE.Vector3(2.2, (lv === 1 ? 3.2 : lv === 2 ? 6 : 8) + 2.6, -1).applyEuler(h.rotation).add(h.position); p.position.set(base.x + k * 1.5, base.y + k * 4, base.z); p.scale.setScalar(.6 + k * 1.6); p.material.opacity = .55 * (1 - k); }); }
    }
  }

  /* ---------- młyn ---------- */
  if (S.mach.mlyn) {
    const g = group('Młyn');
    { const t = TX.plaster('#e9dcc0'), mp = t.map.clone(), nm = t.normalMap.clone(); [mp, nm].forEach(x => { x.needsUpdate = true; x.repeat.set(5, 3.5); });
      g.add(mesh(new THREE.CylinderGeometry(1.4, 2.4, 7, 28), new THREE.MeshStandardMaterial({ map: mp, normalMap: nm, roughness: .9 }), 0, 3.5, 0));
      const tt = TX.tiles('#7a4a2c'), rm = tt.map.clone(), rn = tt.normalMap.clone(); [rm, rn].forEach(x => { x.needsUpdate = true; x.repeat.set(3, 1.2); });
      g.add(mesh(new THREE.ConeGeometry(1.95, 2, 28), new THREE.MeshStandardMaterial({ map: rm, normalMap: rn, roughness: .85 }), 0, 8, 0)); }
    g.add(box(1, 1.8, .1, 0x7a4a24, 0, .9, 2.3)); g.add(box(.6, .6, .1, WIN, 0, 4.2, 1.95, winMat));
    const hub = new THREE.Group(); hub.position.set(0, 6.4, 1.9);
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; arm.add(tbox(.18, 4.2, .12, 'wood', 0x8c5a2e, 0, 2.1, 0, { plank: 256 })); arm.add(tbox(1.1, 3.2, .04, 'wood', 0xf4ead6, .6, 2.5, .05, { plank: 32 })); hub.add(arm); }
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
  const MCOL = { kuchnia: 0xe8b93c, kolowrotek: 0xc94f7c, piec: 0xc0763a, maselnica: 0xf2d36b, serownia: 0xf6c443, tlocznia: 0xd9b21a, pracownia: 0xa8622c, winiarnia: 0x7a2a4a, beczka: 0x8c6a3a, prasa: 0xd8a63a, kwiaciarnia: 0xe86a9a };
  Object.keys(M).filter(k => k !== 'mlyn' && S.mach[k]).forEach((k, i) => {
    const job = S.mach[k].job, end = job ? job.at + M[k].r[job.r].t * 1000 : 0, busy = job && now < end, ready = job && now >= end;
    const g = group(`${M[k].n}${busy ? ' — pracuje' : ready ? ' — gotowe do odebrania!' : ''}`);
    g.add(tbox(3, 2.4, 2.6, 'plaster', MCOL[k], 0, 1.2, 0)); g.add(tbox(3.1, .3, 2.7, 'stone', 0xa49c90, 0, .15, 0));
    const r = roof(3.4, 3.2, 1.4, 0x8c3a26); r.position.y = 2.4; g.add(r);
    g.add(tbox(.9, 1.5, .08, 'wood', 0x5a3a20, -.7, .75, 1.32, { plank: 32 }));
    g.add(tbox(.5, 1.4, .5, 'stone', 0x9a5a43, .9, 3.3, -.5));
    const sign = mesh(new THREE.CircleGeometry(.55, 28), new THREE.MeshStandardMaterial({ map: iconTex(produce(M[k].r[0].out)), roughness: .8 }), .55, 1.45, 1.33, false); g.add(sign);
    if (G.xmas) { xLine(g, -1.7, 2.3, 1.62, 1.7, 2.3, 1.62, .4); xWreath(g, -.7, 1.85, 1.36, .24); }
    if (ready) { const halo = mesh(new THREE.RingGeometry(.58, .72, 28), new THREE.MeshBasicMaterial({ color: 0xf2b632 }), .55, 1.45, 1.335, false); g.add(halo); animated.push(() => halo.scale.setScalar(1 + Math.sin(performance.now() / 250) * .08)); }
    const [mx, mz] = MSLOT[i] || MSLOT[MSLOT.length - 1];
    g.position.set(mx, 0, mz); g.rotation.y = mz < -8 ? 0 : Math.PI / 2;
    scene.add(g); pickables.push(g);
    if (busy) for (let s = 0; s < 4; s++) { const p = sph(.25, 0xf4f4f4, 0, 0, 0, { t: .5 }, 8); p.castShadow = false; scene.add(p); const ph = s / 4; animated.push(() => { const t = (performance.now() / 2600 + ph) % 1; p.position.set(g.position.x + .5 + t * .6, 4.1 + t * 2.6, g.position.z + .9); p.scale.setScalar(.6 + t * 1.4); p.material.opacity = .6 * (1 - t); }); }
  });

  /* ---------- zwierzęta ---------- */
  // miękka czapka Mikołaja dla farmerki: dopasowana do kształtu głowy ze skanu, czubek opada pod wpływem grawitacji
  const HATFIT = {"o": [-0.0022, 0.0254, 0.0128], "n": [-0.2516, 0.9678, 0.0], "u": [0.9678, 0.2516, 0.0], "base": [0.1094, 0.109, 0.1039, 0.0949, 0.0857, 0.0844, 0.0844, 0.0803, 0.1048, 0.1126, 0.1126, 0.1124, 0.1108, 0.1063, 0.0946, 0.0695, 0.0737, 0.0759, 0.0847, 0.0865, 0.0926, 0.1013, 0.1111, 0.1119], "dome": [[0.1094, 0.109, 0.1039, 0.0949, 0.0857, 0.0844, 0.0844, 0.0803, 0.1048, 0.1126, 0.1126, 0.1124, 0.1108, 0.1063, 0.0946, 0.0695, 0.0737, 0.0759, 0.0847, 0.0865, 0.0926, 0.1013, 0.1111, 0.1119], [0.1128, 0.1126, 0.1108, 0.0949, 0.0857, 0.0813, 0.0764, 0.0764, 0.0997, 0.1091, 0.1091, 0.1087, 0.1073, 0.1032, 0.0926, 0.0773, 0.0707, 0.0736, 0.0792, 0.0838, 0.0902, 0.1006, 0.1115, 0.1156], [0.1163, 0.1154, 0.1107, 0.0918, 0.0838, 0.0792, 0.0752, 0.0752, 0.0959, 0.103, 0.1044, 0.1037, 0.1027, 0.0971, 0.0891, 0.0774, 0.0648, 0.0701, 0.077, 0.0802, 0.0868, 0.0973, 0.1077, 0.1172], [0.1126, 0.1126, 0.0991, 0.0894, 0.0809, 0.0747, 0.0702, 0.0681, 0.0893, 0.0975, 0.0979, 0.0979, 0.0952, 0.0915, 0.0853, 0.0737, 0.0582, 0.0669, 0.071, 0.0779, 0.0831, 0.0894, 0.1071, 0.1162], [0.1018, 0.1011, 0.0917, 0.0836, 0.0731, 0.0676, 0.0637, 0.0653, 0.082, 0.089, 0.0895, 0.0895, 0.086, 0.0828, 0.0771, 0.0686, 0.056, 0.0624, 0.0676, 0.0725, 0.0786, 0.0846, 0.1003, 0.1066], [0.0924, 0.0909, 0.083, 0.0773, 0.0642, 0.0606, 0.0566, 0.063, 0.0739, 0.0778, 0.0785, 0.0772, 0.0762, 0.07, 0.0651, 0.0632, 0.0502, 0.0566, 0.0631, 0.0691, 0.0733, 0.0781, 0.091, 0.0924], [0.0827, 0.0827, 0.077, 0.0633, 0.0581, 0.0545, 0.0509, 0.0573, 0.0618, 0.0631, 0.0631, 0.0624, 0.0593, 0.0537, 0.0498, 0.0567, 0.0493, 0.0461, 0.0575, 0.0617, 0.0675, 0.0744, 0.0762, 0.0449], [0.0165, 0.0691, 0.0691, 0.0531, 0.0505, 0.0433, 0.0501, 0.0501, 0.0373, 0.0373, 0.0364, 0.0324, 0.0289, 0.0234, 0.0194, 0.0441, 0.0441, 0.0402, 0.0481, 0.0545, 0.0649, 0.0682, 0.0682, 0.0155], [0.0, 0.0564, 0.0564, 0.0433, 0.0391, 0.0378, 0.037, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0368, 0.0386, 0.0395, 0.0482, 0.0482, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]]};
  let hatUpd = null;
  animated.push(dt => hatUpd?.(dt));
  function santaHat(head) {
    const F = HATFIT, NA = 32, NK = 26, L = .32, O = new THREE.Vector3(...F.o), N = new THREE.Vector3(...F.n), U = new THREE.Vector3(...F.u), Vv = new THREE.Vector3().crossVectors(N, U);
    const circ = (arr, a) => { const n = arr.length, x = ((a / (2 * Math.PI) * n) % n + n) % n, i = Math.floor(x), f = x - i; return arr[i] * (1 - f) + arr[(i + 1) % n] * f; };
    const smooth = (arr, k = 2) => arr.map((_, i) => { let s = 0, w = 0; for (let j = -k; j <= k; j++) { const ww = k + 1 - Math.abs(j); s += arr[(i + j + arr.length) % arr.length] * ww; w += ww; } return s / w; });
    const base = smooth(F.base), mean = base.reduce((a, b) => a + b) / base.length;
    const dome = F.dome.map(r => { const m = r.filter(v => v > 0); const fill = m.length ? Math.min(...m) : 0; return smooth(r.map(v => v || fill * .9), 2); });
    const domeAt = (hh, a) => { const x = hh / .01; if (x >= dome.length - 1) return 0; const i = Math.max(0, Math.floor(x)), f = Math.max(0, x - i); return circ(dome[i], a) * (1 - f) + circ(dome[i + 1], a) * f; };
    const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const hat = new THREE.Group(); head.add(hat);
    // korpus czapki – siatka przeliczana co klatkę
    const NKx = 0; const pos = new Float32Array((NK + 1) * (NA + 1) * 3), idx = [];
    for (let k = 0; k < NK; k++) for (let j = 0; j < NA; j++) { const a = k * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const red = new THREE.MeshStandardMaterial({ color: 0xc41f2c, roughness: .92, side: THREE.DoubleSide });
    const body = new THREE.Mesh(g, red); body.castShadow = true; hat.add(body);
    // futrzane rondo wzdłuż konturu głowy
    const fur = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 1 });
    const fr = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const pts = []; for (let j = 0; j < 48; j++) { const a = j / 48 * Math.PI * 2, r = circ(base, a) + .009; pts.push(O.clone().addScaledVector(N, -.003).addScaledVector(U, Math.cos(a) * r).addScaledVector(Vv, Math.sin(a) * r)); }
    const bg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, .0125, 10, true);
    { const P = bg.attributes.position, nr = bg.attributes.normal; for (let i = 0; i < P.count; i++) { const k = .0028 * fr(i); P.setXYZ(i, P.getX(i) + nr.getX(i) * k, P.getY(i) + nr.getY(i) * k, P.getZ(i) + nr.getZ(i) * k); } bg.computeVertexNormals(); }
    const brim = new THREE.Mesh(bg, fur); brim.castShadow = true; hat.add(brim);
    const pg = new THREE.IcosahedronGeometry(.026, 5); { const P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .035 * fr(i + 7); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } pg.computeVertexNormals(); }
    const pom = new THREE.Mesh(pg, fur); pom.castShadow = true; hat.add(pom);
    // grawitacja w układzie głowy, ze sprężystym opóźnieniem – czubek buja się przy ruchu
    const gv = new THREE.Vector3(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), rv = new THREE.Vector3(), tgt = new THREE.Vector3(), tmp = new THREE.Vector3();
    const side0 = U.clone().multiplyScalar(-.8).addScaledVector(Vv, .6).normalize();
    const HT = .062, LT = .27, NH = 7, C0 = new THREE.Vector3(-.004, .012, 0), AX = new THREE.Vector3(.111, .106, .1);
    const C = Array.from({ length: NK + 1 }, () => new THREE.Vector3()), TT = Array.from({ length: NK + 1 }, () => new THREE.Vector3()), RR = new Float32Array(NK + 1);
    const rot = (from, to, t, out) => { const ang = from.angleTo(to) * t; tmp.crossVectors(from, to); if (tmp.lengthSq() < 1e-8) tmp.copy(Vv); tmp.normalize(); return out.copy(from).applyAxisAngle(tmp, ang); };
    const H = new THREE.Vector3(), G = new THREE.Vector3(), d1 = new THREE.Vector3(), dir = new THREE.Vector3(), e = new THREE.Vector3();
    let gl = null, time = 0;
    const update = dt => {
      head.updateWorldMatrix(true, false); head.getWorldQuaternion(q); tgt.set(0, -1, 0).applyQuaternion(q.invert());
      if (!gl) gl = tgt.clone();
      dt = Math.min(dt || 0, .05); time += dt;
      gv.addScaledVector(tmp.copy(tgt).sub(gl), 60 * dt).multiplyScalar(Math.max(0, 1 - 6 * dt)); gl.addScaledVector(gv, dt);
      G.copy(gl).normalize();
      H.copy(side0).addScaledVector(G, -side0.dot(G)).addScaledVector(Vv, Math.sin(time * 1.1) * .05).normalize();   // poziomo, w tył i w bok
      // 1) część dopasowana do głowy: prosto wzdłuż osi, przekroje = kształt czaszki
      for (let k = 0; k <= NH; k++) { const hh = HT * k / NH; C[k].copy(O).addScaledVector(N, hh); TT[k].copy(N); RR[k] = hh; }
      // 2) zwisający koniec: najpierw przewija się w bok przez czubek, potem opada zgodnie z grawitacją
      const ds = LT / (NK - NH);
      for (let k = NH + 1; k <= NK; k++) {
        const u = (k - NH) / (NK - NH);
        rot(N, H, sstep(0, .16, u), d1); rot(d1, G, sstep(.12, .7, u) * .97, dir);
        C[k].copy(C[k - 1]).addScaledVector(dir, ds);
        // nie wchodzi w głowę: wypchnij środek poza elipsoidę głowy powiększoną o grubość materiału
        const rr = .052 * Math.pow(1 - u, .75) + .007;
        e.copy(C[k]).sub(C0); const sx = AX.x + rr * .8, sy = AX.y + rr * .8, sz = AX.z + rr * .8, v = (e.x / sx) ** 2 + (e.y / sy) ** 2 + (e.z / sz) ** 2;
        if (v < 1) { e.multiplyScalar(1 / Math.sqrt(v)); C[k].copy(C0).add(e); }
        RR[k] = -rr;
      }
      for (let k = 0; k <= NK; k++) if (k > NH) { TT[k].subVectors(C[Math.min(NK, k + 1)], C[k - 1]).normalize(); }
      let vi = 0;
      for (let k = 0; k <= NK; k++) {
        qa.setFromUnitVectors(N, TT[k]);
        const tail = k > NH, u = tail ? (k - NH) / (NK - NH) : 0, blend = sstep(NH - 2, NH + 3, k);
        for (let j = 0; j <= NA; j++) {
          const a = j / NA * Math.PI * 2;
          const rh = domeAt(Math.min(RR[k] >= 0 ? RR[k] : HT, HT), a) + .007;
          let r = tail ? (-RR[k]) * (1 - blend) + (-RR[k]) * blend : rh;
          if (tail && k < NH + 3) r = rh * (1 - blend) + (-RR[k]) * blend;
          r *= 1 + .045 * Math.sin(a * 3 + k * .7) * sstep(.1, .5, u);   // fałdy materiału
          rv.copy(U).multiplyScalar(Math.cos(a) * r).addScaledVector(Vv, Math.sin(a) * r).applyQuaternion(qa).add(C[k]);
          pos[vi++] = rv.x; pos[vi++] = rv.y; pos[vi++] = rv.z;
        }
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
      pom.position.copy(C[NK]).addScaledVector(TT[NK], .014);
    };
    update(0);
    hatUpd = update;
    return hat;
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
    let g = new THREE.Group();
    if (k !== 'psz') {
      g = makeAnimal(k);
    } else { // ul z pszczołami
      g.add(box(.9, .2, .9, 0x8c5a2e, 0, .1, 0));
      for (let i = 0; i < 3; i++) g.add(box(.8, .32, .8, i % 2 ? 0xe0a64a : 0xc98a3c, 0, .36 + i * .32, 0));
      g.add(box(1, .12, 1, 0x8c5a2e, 0, 1.3, 0));
      for (let b = 0; b < 4; b++) { const bee = new THREE.Group(); const bb = sph(.07, 0xf2c21a, 0, 0, 0, {}, 6); bb.scale.x = 1.4; bee.add(bb); for (const sz of [-1, 1]) bee.add(sph(.018, 0x111111, .085, .02, sz * .03, {}, 5)); bee.add(sph(.05, 0xffffff, 0, .06, 0, { t: .7 }, 5)); g.add(bee); const ph = b * 1.6; animated.push(() => { const t = performance.now() / 700 + ph; bee.position.set(Math.cos(t) * .9, 1.1 + Math.sin(t * 2.3) * .3, Math.sin(t * 1.3) * .9); }); }
    }
    if (G.xmas) ({ kura: () => hat(g, .3, .96, 0, .8), owca: () => hat(g, .58, 1.15, 0, 1.1), krowa: () => hat(g, .84, 1.5, 0, 1.2, -.15), swinia: () => hat(g, .6, .95, 0, 1.15), psz: () => hat(g, 0, 1.38, 0, 1.4, 0) })[k]?.();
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
      const postG = TX.boxUV(new THREE.BoxGeometry(.14, .9, .14), .14, .9, .14), fM = tmat('wood', 0xf6f0e4, { plank: 256, ns: .5 });
      for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { pen.add(mesh(postG, fM, -W / 2 + i * W / 8, .45, s * D / 2)); if (i <= 7 && i > 0) pen.add(mesh(postG, fM, s * W / 2, .45, -D / 2 + i * D / 8)); }
      for (const s of [-1, 1]) for (const y of [.35, .75]) { pen.add(tbox(W, .07, .05, 'wood', 0xf6f0e4, 0, y, s * D / 2, { plank: 256, ns: .5 })); pen.add(tbox(.05, .07, D, 'wood', 0xf6f0e4, s * W / 2, y, 0, { plank: 256, ns: .5 })); }
      // budka
      if (hk !== 'pasieka') { const sh = tbox(2, 1.4, 1.6, 'wood', SHED[hk], -W / 2 + 1.3, .7, -D / 2 + 1.1, { plank: 48 }); pen.add(sh); const r = roof(2.2, 1.9, .8, 0x8c3a26); r.position.set(-W / 2 + 1.3, 1.4, -D / 2 + 1.1); pen.add(r); pen.add(box(.6, .8, .05, 0x3a2a1c, -W / 2 + 1.3, .4, -D / 2 + 1.92)); }
      // koryto / sianko
      pen.add(tbox(1.4, .3, .5, 'wood', 0x8c5a2e, W / 2 - 1.2, .15, -D / 2 + .7, { plank: 64 })); pen.add(box(1.25, .04, .36, 0xd9c27a, W / 2 - 1.2, .29, -D / 2 + .7));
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
          if (wait > 0) { wait -= dt; m.position.y = 0; if (a.k === 'kura') m.userData.head.position.y = .74 + Math.max(0, Math.sin(performance.now() / 120)) * .03; return; }
          const dx = tx - m.position.x, dz = tz - m.position.z, dist = Math.hypot(dx, dz);
          if (dist < .1) { wait = rnd(1, 5); tx = cx + rnd(-lim[0], lim[0]); tz = cz + rnd(-lim[1], lim[1]); return; }
          const want = Math.atan2(-dz, dx); let dr = want - m.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); m.rotation.y += dr * Math.min(1, dt * 5);
          const st = Math.min(dist, speed * dt); m.position.x += dx / dist * st; m.position.z += dz / dist * st;
          m.position.y = Math.abs(Math.sin(performance.now() / (a.k === 'kura' ? 90 : 160))) * .05;
        });
      });
    }
  }

  /* ---------- mini zoo ---------- */
  const zooAnimals = [];
  if (zooOn) {
    const LA = false, nmL = n => n; // gra tylko po polsku
    const today = G.today, ZB = { las: 0x4f6e2a, laka: 0x7fae46, piach: 0xd9bf84, bambus: 0x6a9a3a, woda: 0x5f8a3a, lod: 0xdfeaf2, snieg: 0xf1f5f8, eukaliptus: 0x7a9a5a };
    const signTex = (t1, t2) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#f6ead0'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#7a4a1a'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 88);
      x.fillStyle = '#5a2a08'; x.textAlign = 'center'; x.font = '900 30px Nunito,Arial,sans-serif'; x.fillText(t1, 128, 44); x.font = '700 20px Nunito,Arial,sans-serif'; x.fillStyle = t2.startsWith('!') ? '#c0281a' : '#3a5a1a'; x.fillText(t2.replace('!', ''), 128, 76);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    // brama „MINI ZOO” przy płocie
    { const gt = group('Mini zoo'), wm = tmat('wood', 0xc9913f, { plank: 128 });
      for (const s of [-1, 1]) gt.add(tbox(.4, 4, .4, 'wood', 0x8c5a2e, 0, 2, s * 2.2, { plank: 64 }));
      gt.add(mesh(new THREE.BoxGeometry(.5, .9, 5.2), wm, 0, 4.1, 0));
      const sg = mesh(new THREE.PlaneGeometry(4.6, 1.2), new THREE.MeshStandardMaterial({ map: signTex(LA ? 'VIVARIUM' : 'MINI ZOO', LA ? 'salvete!' : 'zaprasza!'), roughness: .8 }), -.27, 4.1, 0); sg.rotation.y = -Math.PI / 2; gt.add(sg);
      const sg2 = sg.clone(); sg2.position.x = .27; sg2.rotation.y = Math.PI / 2; gt.add(sg2);
      gt.position.set(ZX - .5, 0, -6.8); scene.add(gt); pickables.push(gt); }
    const slot = i => [ZX + 4.5 + Math.floor(i / 2) * 9.6, i % 2 ? -.6 : -13]; // na przemian po obu stronach alei
    const postG = TX.boxUV(new THREE.BoxGeometry(.16, 1.3, .16), .16, 1.3, .16), fM = tmat('wood', 0x8c6a42, { plank: 256 });
    ZOO.forEach((Z, i) => {
      const a = S.zoo.an[Z.k]; if (!a) return;
      const [cx, cz] = slot(i), W = 8.4, D = 8, enc = group(Z.n), esc = !!a.esc, fed = a.fed === today;
      const gp = mesh(new THREE.PlaneGeometry(W - .3, D - .3), new THREE.MeshStandardMaterial({ color: ZB[Z.bio], roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0, .09, 0, false); gp.rotation.x = -Math.PI / 2; gp.receiveShadow = true; enc.add(gp);
      // ogrodzenie (u uciekiniera wyłamane przęsło)
      const side = i % 2 ? -1 : 1, gapX = esc ? W / 2 - 1.4 : 99;
      for (let k = 0; k <= 8; k++) for (const s of [-1, 1]) { const x = -W / 2 + k * W / 8; if (!(s === side && Math.abs(x - gapX) < .6)) enc.add(mesh(postG, fM, x, .65, s * D / 2)); if (k > 0 && k < 8) enc.add(mesh(postG, fM, s * W / 2, .65, -D / 2 + k * D / 8)); }
      for (const s of [-1, 1]) for (const y of [.45, 1.05]) {
        if (s === side && esc) { for (const [x0, x1] of [[-W / 2, gapX - .6], [gapX + .6, W / 2]]) if (x1 > x0) enc.add(tbox(x1 - x0, .08, .06, 'wood', 0x8c6a42, (x0 + x1) / 2, y, s * D / 2, { plank: 256 })); const br = tbox(1.2, .08, .06, 'wood', 0x8c6a42, gapX, .1, s * D / 2 + s * .4, { plank: 256 }); br.rotation.y = .5; enc.add(br); }
        else enc.add(tbox(W, .08, .06, 'wood', 0x8c6a42, 0, y, s * D / 2, { plank: 256 }));
        enc.add(tbox(.06, .08, D, 'wood', 0x8c6a42, s * W / 2, y, 0, { plank: 256 })); }
      // tabliczka przy alei
      const sgn = mesh(new THREE.PlaneGeometry(1.8, .68), new THREE.MeshStandardMaterial({ map: signTex((n => n.length > 12 ? n.split(' ')[0] : n)(nmL(Z.n)), esc ? (LA ? '!fugit!' : '!uciekł!') : fed ? (LA ? 'satur ✓' : 'najedzony ✓') : (LA ? '!esurit' : '!głodny')), roughness: .8 }), 0, 1.45, side * (D / 2 + .05));
      if (side < 0) sgn.rotation.y = Math.PI; enc.add(sgn); enc.add(box(.1, 1.2, .1, 0x6a4426, 0, .6, side * (D / 2 + .02)));
      // koryto
      const tr = tbox(1.4, .3, .5, 'wood', 0x8c5a2e, W / 2 - 1.3, .15, -side * (D / 2 - .8), { plank: 64 }); enc.add(tr); if (fed) enc.add(box(1.25, .05, .36, 0xd9a03a, W / 2 - 1.3, .3, -side * (D / 2 - .8)));
      // wyposażenie wybiegu
      const rock = (x, z, r, c = 0x8f8f96) => { const o = sph(r, c, x, r * .35, z, { flat: true }, 7); o.scale.y = .6; enc.add(o); };
      if (Z.bio === 'las') { rock(-2.4, 2, .7); rock(2.6, 2.2, .45); enc.add(cyl(.18, .26, 1.6, 0x5a3a22, -2.8, .1, -2.2, 8)).children.at(-1).rotation.z = 1.45; }
      if (Z.bio === 'piach') { rock(-2.5, -2.4, .6, 0xc9a86a); for (let q = 0; q < 3; q++) enc.add(cone(.5, .5, 0x9aa84a, 2.4 - q * .5, .25, 2.4, 6)); }
      if (Z.bio === 'bambus') for (let q = 0; q < 14; q++) { const x = -3 + (q % 4) * .45 + rnd(-.1, .1), z = -3 + Math.floor(q / 4) * .45; enc.add(cyl(.05, .06, 2.6 + rnd(0, .8), 0x7fb24a, x, 1.4, z, 6)); enc.add(sph(.25, 0x5a9a3a, x, 2.8 + rnd(0, .5), z, { flat: true }, 6)); }
      if (Z.bio === 'woda' || Z.bio === 'lod') { const pd = mesh(new THREE.CircleGeometry(2, 32), new THREE.MeshStandardMaterial({ color: Z.bio === 'lod' ? 0x6ab0d8 : 0x3f7fa8, roughness: .15, metalness: .1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), -1.6, .11, -1.4, false); pd.rotation.x = -Math.PI / 2; enc.add(pd);
        if (Z.bio === 'woda') for (let q = 0; q < 7; q++) { const lg = cyl(.08, .1, 1.3, 0x6a4426, -1.6 + rnd(-1, 1), .3 + q * .05, .6, 6); lg.rotation.z = Math.PI / 2; lg.rotation.y = rnd(-.6, .6); enc.add(lg); }
        else { rock(1.8, 2, .8, 0xe6eef4); rock(2.8, 1.2, .5, 0xdde8f0); } }
      if (Z.bio === 'snieg') { rock(-2.5, 2.3, .9, 0xe6eef4); rock(2.4, -2.4, .6, 0x9aa0a8); }
      let perch = null;
      if (Z.bio === 'eukaliptus') { const t = group('Eukaliptus'); t.add(cyl(.18, .28, 3.4, 0xd8d2c4, 0, 1.7, 0, 10)); const br = cyl(.09, .11, 1.6, 0xd8d2c4, .55, 2.3, 0, 8); br.rotation.z = -1.1; t.add(br);
        for (let q = 0; q < 7; q++) t.add(sph(.7, q % 2 ? 0x7a9a6a : 0x8aac7a, rnd(-.9, .9), 3.3 + rnd(0, .9), rnd(-.9, .9), { flat: true }, 7)); t.position.set(-1.2, 0, 0); enc.add(t); perch = [-1.2 + .95, 2.62, 0]; }
      enc.position.set(cx, 0, cz); scene.add(enc); pickables.push(enc);
      // zwierzę
      const A = makeZooAnimal(Z.k), m = A.group; m.userData.label = `${Z.n} — ${esc ? 'uciekł! Złap go w zoo (w widoku 2D)' : fed ? 'najedzony, goście kupują bilety' : 'głodny! Nakarm go w zoo'}`;
      const lim = esc ? null : [W / 2 - 1.2, D / 2 - 1.2]; let tx, tz, wait = rnd(0, 2), ph = rnd(0, 6), hop = 0;
      const pick = () => { if (esc) { const ang = rnd(0, 6.28), r = rnd(9, 24); tx = Math.cos(ang) * r; tz = Math.sin(ang) * r; } else { tx = cx + rnd(-lim[0], lim[0]); tz = cz + rnd(-lim[1], lim[1]); } };
      if (perch) { m.position.set(cx + perch[0], perch[1], cz + perch[2]); m.rotation.y = rnd(-1, 1); }
      else if (esc) { pick(); m.position.set(tx, 0, tz); pick(); } else { m.position.set(cx + rnd(-lim[0], lim[0]), 0, cz + rnd(-lim[1], lim[1])); pick(); }
      m.rotation.y = rnd(0, 6.28); scene.add(m); pickables.push(m); dbgAnimals.push(m); zooAnimals.push({ k: Z.k, m, A });
      const sp = A.speed * (esc ? 1.6 : 1), base = A.head ? A.head.rotation.y : 0;
      animated.push(dt => {
        const t = performance.now() / 1000;
        if (A.head) A.head.rotation.y = base + Math.sin(t * .6 + ph) * .25;
        if (A.tail && A.gait !== 'hop') A.tail.rotation.y = Math.sin(t * 2 + ph) * .15;
        if (A.gait === 'sit' || !sp) { m.position.y = (perch ? perch[1] : 0) + Math.sin(t * 1.3 + ph) * .01; return; }
        const legsIdle = () => A.legs.forEach(l => l.rotation.z *= .8);
        if (wait > 0) { wait -= dt; legsIdle(); m.position.y = 0; return; }
        const dx = tx - m.position.x, dz = tz - m.position.z, dist = Math.hypot(dx, dz);
        if (dist < .15) { wait = esc ? rnd(.3, 1.5) : rnd(1.5, 6); pick(); return; }
        const want = Math.atan2(-dz, dx); let dr = want - m.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); m.rotation.y += dr * Math.min(1, dt * 4);
        const st = Math.min(dist, sp * dt); m.position.x += dx / dist * st; m.position.z += dz / dist * st; ph += dt * sp * 7;
        if (A.gait === 'hop') { hop = (hop + dt * 2.2) % 1; m.position.y = Math.sin(hop * Math.PI) * .45; if (A.tail) A.tail.rotation.z = Math.sin(hop * Math.PI) * .2; }
        else if (A.gait === 'biped') { A.legs.forEach((l, j) => l.rotation.z = Math.sin(ph + j * Math.PI) * .55); m.position.y = Math.abs(Math.sin(ph)) * .05; }
        else { A.legs.forEach((l, j) => l.rotation.z = Math.sin(ph + ((j === 0 || j === 3) ? 0 : Math.PI)) * .45); m.position.y = Math.abs(Math.sin(ph)) * .025; }
      });
    });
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
      const fc = document.createElement('canvas'); fc.width = fc.height = 32; { const x = fc.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
      const flake = new THREE.CanvasTexture(fc);
      const pm = new THREE.PointsMaterial({ color: wk === 'snow' ? 0xffffff : 0xcfe0ee, map: flake, size: wk === 'snow' ? .3 : .14, transparent: true, opacity: wk === 'snow' ? .95 : .6, depthWrite: false });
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
  let farmer, farmerRoot, setOutfit3d, greet = () => {}, danceCtl = null, disposed = false;
  {
    const f = new THREE.Group(); f.userData.label = 'Farmerka'; farmerRoot = f;
    const build = k => { if (farmer) { f.remove(farmer.group); farmer.group.traverse(o => o.geometry?.dispose()); farmer.dispose(); }
      farmer = makeFarmer({ low: LOW, outfit: k }); hatUpd = null; if (G.xmas && k !== 'cesarz' && k !== 'opiekun') santaHat(farmer.head); farmer.group.position.y = .038; f.add(farmer.group); ov.__farmerObj = farmer; if (danceCtl?.on) farmer.dance(danceCtl.k); }; // stopy nad żwirem ścieżki
    build(G.outfit || 'ogrodniczki'); setOutfit3d = build; ov.__setOutfit = build;
    loadScan().then(sc => { if (sc && !disposed) build(G.outfit || 'ogrodniczki'); }); // prawdziwa twarz ze skanu, gdy się wczyta
    scene.add(f); pickables.push(f); ov.__farmer = f;
    // spacer między ciekawymi miejscami farmy
    const SPOTS = [[6.3, 18], [6.3, 8], [6.3, -2], [4.5, -6.8], [-3, -6.8], [-9, -6.8], [-2.5, 5.5], [-6.5, 0], [9.5, 2], [9.5, 9], [12.5, 13.5], [6.3, -9.5]];
    const nS = SPOTS.length, nZ = zooOn ? Object.keys(S.zoo.an).length : 0, ZS = [];
    if (zooOn) { ZS.push([18, -6.8], [ZX - 1.5, -6.8]); const far = ZX + 4.5 + Math.floor(Math.max(0, Math.max(...ZOO.map((Z, i) => S.zoo.an[Z.k] ? i : 0))) / 2) * 9.6; for (let x = ZX + 4.5; x <= far + .1; x += 9.6) ZS.push([x + 1, -7.6], [x - 1.2, -6]); }
    const ALL = SPOTS.concat(ZS), hub = [[6.3, -6.8], [14, -6.8]]; // między farmą a zoo idzie główną drogą
    let cur = 1, tgt = 2, wait = 1, ph = 0, greetT = 0, route = [ALL[2]]; f.position.set(SPOTS[cur][0], 0, SPOTS[cur][1]);
    const plan = () => { const zf = cur >= nS, zt = tgt >= nS; route = zf === zt ? [ALL[tgt]] : zf ? [hub[1], hub[0], ALL[tgt]] : [hub[0], hub[1], ALL[tgt]]; };
    // przywitanie: zatrzymuje się, odwraca do kamery, macha prawą ręką i mówi jednym z nagranych głosów
    const VOICES = [2.1, 1.5, 1.0, 1.15, .95]; let lastV = -1, voice = null;
    greet = () => { let i; do i = Math.floor(Math.random() * VOICES.length); while (i === lastV); lastV = i;
      let muted = false; try { muted = localStorage.getItem('farma-odglosy') === '0'; } catch (e) {}
      if (!muted) { try { voice?.pause(); voice = new Audio('snd/julia' + (i + 1) + '.mp3?v=1'); voice.volume = 1; voice.play().catch(() => {}); } catch (e) {} }
      const d = Math.max(2.4, VOICES[i] + .9); greetT = d; wait = Math.max(wait, d + .3); farmer.wave(d); };
    // taniec: zatrzymuje się twarzą do kamery, co ~10 s zmienia taniec
    danceCtl = { on: false, k: -1, t: 0,
      start() { this.on = true; this.k = (this.k + 1) % farmer.DANCES.length; this.t = 0; return farmer.dance(this.k); },
      stop() { this.on = false; farmer.stopDance(); wait = 1; } };
    ov.__walkGo = i => { tgt = i; plan(); wait = 0; return { nS, n: ALL.length, route: JSON.stringify(route) }; };
    animated.push(ov.__walk = dt => {
      let walking = false;
      if (danceCtl.on) { danceCtl.t += dt; wait = Math.max(wait, .5); if (danceCtl.t > 10) { danceCtl.t = 0; danceCtl.k = (danceCtl.k + 1) % farmer.DANCES.length; danceCtl.onName?.(farmer.dance(danceCtl.k)); }
        const want = Math.atan2(-(camera.position.z - f.position.z), camera.position.x - f.position.x); let dr = want - f.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); f.rotation.y += dr * Math.min(1, dt * 3); }
      if (greetT > 0) { greetT -= dt; const want = Math.atan2(-(camera.position.z - f.position.z), camera.position.x - f.position.x); let dr = want - f.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); f.rotation.y += dr * Math.min(1, dt * 5); }
      if (wait > 0) wait -= dt;
      else {
        const [tx, tz] = route[0], dx = tx - f.position.x, dz = tz - f.position.z, d = Math.hypot(dx, dz);
        if (d < .08) { route.shift(); if (!route.length) { cur = tgt; do tgt = Math.floor(Math.random() * ALL.length); while (tgt === cur); plan(); wait = 1.5 + Math.random() * 3.5; } }
        else {
          walking = true; const want = Math.atan2(-dz, dx); let dr = want - f.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); f.rotation.y += dr * Math.min(1, dt * 6);
          const st = Math.min(d, 1.5 * dt); f.position.x += dx / d * st; f.position.z += dz / d * st; ph += dt * 8;
        }
      }
      farmer.update(dt, walking, ph);
    });
  }

  /* ---------- sterowanie kamerą ---------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(1, 0, -2);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }; // jeden palec przesuwa widok, dwa obracają (i przybliżają)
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
  let post = null;
  const hdrOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  if (hdrOK) try { post = makePost(renderer, scene, camera, { low: LOW, exposure: night ? 1.95 : 1.18, bloom: night ? .55 : .3, bloomTh: night ? .6 : 1.2, ao: .8, aoRadius: .5, aoStrength: 1.5, sat: night ? 1.0 : 1.04, contrast: 1.05, vignette: .32, tint: night ? 0xe6ecff : dusk ? 0xfff0e0 : 0xfffaf2 }); } catch (e) { post = null; }
  function resize() { const w = ov.clientWidth, h = ov.clientHeight, pr = renderer.getPixelRatio(); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post?.setSize(Math.round(w * pr), Math.round(h * pr)); }
  addEventListener('resize', resize); resize();
  { // odległość startowa tak, żeby cała farma zmieściła się także na pionowym ekranie
    const hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const dist = Math.min(80, Math.max(40, 24 / Math.tan(hf) * .62));
    camera.position.copy(controls.target).add(new THREE.Vector3(-.16, .58, .8).normalize().multiplyScalar(dist));
    controls.update();
  }
  // tryb "podejdź do farmerki": kamera płynnie podąża za postacią z bliska
  // przycisk: przejdź do zoo i z powrotem na farmę
  { const zb = ov.querySelector('[data-z]'); if (zooOn) { zb.hidden = false; let inZoo = false;
    zb.onclick = () => { inZoo = !inZoo; if (follow) setFollow(false); controls.autoRotate = false; hint.style.opacity = '0';
      const n = Object.keys(S.zoo.an).length, zx = inZoo ? ZX + 6 + Math.min(6, Math.ceil(n / 2)) * 4.2 : 1, zz = inZoo ? -6.8 : -2;
      const off = camera.position.clone().sub(controls.target); if (off.length() > 40) off.setLength(40); if (inZoo && off.length() < 22) off.setLength(22);
      controls.target.set(zx, 0, zz); camera.position.copy(controls.target).add(off); controls.update(); zb.textContent = inZoo ? '🌾 Farma' : '🦝 Zoo'; }; } }
  let follow = false; const fBtn = ov.querySelector('[data-f]'), prevT = new THREE.Vector3(), fT = new THREE.Vector3();
  const setFollow = on => { follow = on; fBtn.style.background = on ? '#f2b632' : '';
    if (on) { controls.autoRotate = false; controls.minDistance = 1.2; fT.copy(farmerRoot.position).y += 1.25; const dir = camera.position.clone().sub(controls.target).normalize(); dir.y = Math.max(.15, Math.min(.45, dir.y)); dir.normalize();
      controls.target.copy(fT); camera.position.copy(fT).addScaledVector(dir, 3.6); prevT.copy(fT); }
    else { controls.minDistance = 8; } };
  fBtn.onclick = () => { setFollow(!follow); if (follow) greet(); };
  { const dBtn = ov.querySelector('[data-d]'), ttl = ov.querySelector('.top span'); let tt;
    const say = n => { ttl.textContent = 'Taniec: ' + n; clearTimeout(tt); tt = setTimeout(() => ttl.textContent = 'Farma Julii w 3D', 2500); };
    danceCtl.onName = say;
    dBtn.onclick = () => { if (danceCtl.on) { danceCtl.stop(); dBtn.style.background = ''; ttl.textContent = 'Farma Julii w 3D'; return; }
      say(danceCtl.start()); dBtn.style.background = '#f2b632'; if (!follow) setFollow(true); }; }
  // muzyka i odgłosy: te same przełączniki co w widoku 2D
  [['[data-m]', 'mus'], ['[data-s]', 'odg']].forEach(([sel, id]) => { const b = ov.querySelector(sel), src = document.getElementById(id); if (!b) return;
    const sync = () => { if (!src || src.hidden) { b.style.display = 'none'; return; } b.style.display = ''; b.textContent = src.textContent; b.style.opacity = src.classList.contains('off') ? '.55' : ''; };
    b.onclick = e => { e.stopPropagation(); src?.click(); sync(); }; sync(); setTimeout(sync, 400); });
  { const oBtn = ov.querySelector('[data-o]'), ttl = ov.querySelector('.top span'), keys = Object.keys(OUTFITS).filter(k => !G.owned || G.owned.includes(k)); let tt;
    oBtn.onclick = () => { if (keys.length < 2) { ttl.textContent = 'Kup nowe stroje w garderobie (Sklep)'; clearTimeout(tt); tt = setTimeout(() => ttl.textContent = 'Farma Julii w 3D', 3000); return; } const cur = keys.indexOf(G.outfit || 'ogrodniczki'), k = keys[(cur + 1) % keys.length]; G.outfit = k; setOutfit3d(k); G.setOutfit?.(k);
      ttl.textContent = 'Strój: ' + OUTFITS[k].n; clearTimeout(tt); tt = setTimeout(() => ttl.textContent = 'Farma Julii w 3D', 2500); if (!follow) setFollow(true); }; }
  const clock = new THREE.Clock(); let raf = 0;
  const v = new THREE.Vector3();
  // automatyczna jakość: jeśli urządzenie nie wyrabia, najpierw wyłącz SSAO i zmniejsz rozdzielczość, potem efekty
  let qN = 0, qT = 0, qLvl = 0;
  const adapt = rd => { if (frozen || qLvl > 1) return; qN++; qT += rd; if (qN < 90) return; const avg = qT / qN; qN = 0; qT = 0;
    if (avg > 1 / 26) { qLvl++; if (qLvl === 1) { if (post) post.uniforms.aoK.value = 0; renderer.setPixelRatio(1); resize(); } else { post?.dispose(); post = null; } } };
  function loop() {
    raf = requestAnimationFrame(loop);
    const rawDt = clock.getDelta(), dt = Math.min(.05, rawDt); adapt(Math.min(.2, rawDt));
    if (!frozen) animated.forEach(f => f(dt));
    if (follow) { fT.copy(farmerRoot.position).y += 1.25; const d = fT.clone().sub(prevT).multiplyScalar(Math.min(1, dt * 4)); controls.target.add(d); camera.position.add(d); prevT.add(d); }
    controls.update();
    skyMat.uniforms.tm.value += dt;
    if (post) post.render(); else renderer.render(scene, camera);
    if (labObj) {
      if (performance.now() - labT > 4000) { lab.style.display = 'none'; labObj = null; }
      else { v.copy(labObj).project(camera); lab.style.left = ((v.x + 1) / 2 * ov.clientWidth) + 'px'; lab.style.top = ((1 - v.y) / 2 * ov.clientHeight) + 'px'; }
    }
  }
  loop();

  function close() {
    disposed = true; cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('keydown', onKey);
    controls.dispose();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
    if (scene.environment) scene.environment.dispose(); pmrem.dispose(); post?.dispose(); farmer?.dispose(); disposeAnimals(); disposeZoo(); disposeDeco(); TX.disposeAll(); renderer.dispose(); renderer.forceContextLoss?.();
    ov.remove(); active = null;
  }
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  ov.querySelector('[data-x]').onclick = close;
  ov.__debug = { camera, controls, animals: dbgAnimals, post, scene, freeze: () => { frozen = true; }, unfreeze: () => { frozen = false; }, noPost: () => { post?.dispose(); post = null; } };
  return { close };
}
