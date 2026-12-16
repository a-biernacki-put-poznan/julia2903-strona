// Farmerka w stylu "Sims": rzeźbiona głowa z malowaną twarzą (piegi, usta, brwi),
// oczy z powiekami i rzęsami (mrugają), długie rude falowane włosy z pojedynczych pasm,
// ciało z gładkich brył obrotowych, ogrodniczki, kalosze i animacja chodu/oddechu.
// Postać jest narysowana od zera — nie używa żadnych zdjęć.
import * as THREE from '../../lib/three/three.module.min.js';
import * as TX from './tex.js?v=20261213k';

const V = THREE.Vector3;
const SKIN = '#f4c0ac', HAIR = ['#b85d2c', '#cf7840', '#a24e24', '#dc8a4e', '#9a4520'];
const RX = .104, RY = .124, RZ = .088; // półosie głowy (x = przód, z = bok)

const gauss = (a, b, ca, cb, sa, sb) => Math.exp(-(((a - ca) / sa) ** 2) - (((b - cb) / sb) ** 2));
function sculpt(d) {
  const x = d.x, y = d.y, z = d.z, az = Math.abs(z), fx = Math.max(0, x), sz = Math.sign(z);
  let px = x * RX, py = y * RY, pz = z * RZ;
  if (y > .2) pz *= 1 - .07 * (y - .2);                       // węższe skronie
  if (y < 0) { const t = -y; pz *= 1 - .1 * t - .26 * t * t * t; px *= 1 - (x < 0 ? .3 * t * t : .03 * t * t); py *= 1 - .03 * t; } // owalna twarz zwężająca się ku brodzie
  if (x < 0) px *= 1.08;                                       // pełna potylica
  px += .006 * gauss(y, z, -.45, 0, .3, .3) * fx;              // lekko wysunięta dolna część twarzy
  px += .013 * gauss(y, z, -.15, 0, .1, .075) * fx;            // czubek nosa
  px += .008 * gauss(y, z, -.03, 0, .15, .05) * fx;            // grzbiet nosa
  px += .006 * (gauss(y, z, -.2, .085, .05, .04) + gauss(y, z, -.2, -.085, .05, .04)) * fx; // skrzydełka nosa
  px -= .013 * gauss(y, az, .1, .34, .08, .13) * fx;           // oczodoły
  px += .007 * gauss(y, az, .3, .36, .05, .2) * fx;            // łuk brwiowy
  px += .009 * gauss(y, az, -.14, .5, .12, .13) * fx; // kości policzkowe
  px -= .008 * gauss(y, az, -.42, .55, .15, .15) * fx;           // lekkie zapadnięcie pod policzkami
  px += .007 * gauss(y, z, -.315, 0, .04, .12) * fx;            // górna warga
  px += .008 * gauss(y, z, -.4, 0, .045, .11) * fx;           // dolna warga
  px -= .004 * gauss(y, z, -.49, 0, .04, .15) * fx;            // bruzda pod wargą
  px += .014 * gauss(y, z, -.76, 0, .1, .2) * fx; py -= .006 * gauss(y, z, -.85, 0, .12, .3) * fx;               // broda
  return new V(px, py, pz);
}
const dirEA = (e, a) => new V(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
const nrm = p => new V(p.x / (RX * RX), p.y / (RY * RY), p.z / (RZ * RZ)).normalize();

// --- tekstura twarzy (mapowanie sferyczne: α = azymut od przodu, e = wysokość) ---
function faceTexture(scan) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const X = a => (.5 - a / (2 * Math.PI)) * W, Y = e => (.5 - e / Math.PI) * H, R = (a, b) => a + Math.random() * (b - a);
  g.fillStyle = scan ? '#d6a493' : SKIN; g.fillRect(0, 0, W, H);
  // delikatne zróżnicowanie skóry
  for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,240,230,.05)' : 'rgba(200,120,100,.04)'; g.beginPath(); g.arc(R(0, W), R(0, H), R(2, 10), 0, 7); g.fill(); }
  // rumieńce
  for (const s of [-1, 1]) { const gr = g.createRadialGradient(X(s * .55), Y(-.15), 0, X(s * .55), Y(-.15), 30); gr.addColorStop(0, 'rgba(235,130,120,.32)'); gr.addColorStop(1, 'rgba(235,130,120,0)'); g.fillStyle = gr; g.fillRect(X(s * .55) - 32, Y(-.15) - 32, 64, 64); }
  // cień powiek i kreska rzęs wokół oka
  for (const s of [-1, 1]) {
    const cx = X(s * .365), cy = Y(.12);
    const gr = g.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, 34); gr.addColorStop(0, 'rgba(170,110,100,.28)'); gr.addColorStop(1, 'rgba(170,110,100,0)'); g.fillStyle = gr; g.fillRect(cx - 36, cy - 40, 72, 72);
  }
  // brwi: łagodny łuk, cieńsze na końcach
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) {
    const t = i / 25, a = s * (.15 + t * .43), e = .3 + Math.sin(t * Math.PI * .85) * .045 - t * .01, w = 5.2 * (1 - t * .6);
    g.fillStyle = `rgba(150,78,40,${.75 - t * .25})`; g.beginPath(); g.ellipse(X(a), Y(e), 3.4, w / 2, s * (.4 - t * .8), 0, 7); g.fill();
  }
  // nozdrza
  for (const s of [-1, 1]) { g.fillStyle = 'rgba(150,80,70,.45)'; g.beginPath(); g.ellipse(X(s * .055), Y(-.165), 3, 2, 0, 0, 7); g.fill(); }
  // usta z łukiem Kupidyna i lekkim uśmiechem
  {
    const cx = X(0), cy = Y(-.355), w = 31, up = 6;
    g.fillStyle = '#c4474c';
    g.beginPath(); g.moveTo(cx - w, cy - 2); g.quadraticCurveTo(cx - w * .5, cy - up - 3, cx - 5, cy - up); g.quadraticCurveTo(cx, cy - up + 3, cx + 5, cy - up); g.quadraticCurveTo(cx + w * .5, cy - up - 3, cx + w, cy - 2); g.quadraticCurveTo(cx, cy + 1, cx - w, cy - 2); g.fill();
    g.fillStyle = '#cf545a'; g.beginPath(); g.moveTo(cx - w, cy - 2); g.quadraticCurveTo(cx, cy + 13, cx + w, cy - 2); g.quadraticCurveTo(cx, cy + 2, cx - w, cy - 2); g.fill();
    g.strokeStyle = '#7d2b30'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - w - 2, cy - 4); g.quadraticCurveTo(cx, cy + 3, cx + w + 2, cy - 4); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(cx + 6, cy + 5, 8, 2, 0, 0, 7); g.fill();
  }
  // piegi — najgęściej na nosie i policzkach
  for (let i = 0; i < 150; i++) {
    const a = (Math.random() - .5) * (Math.random() < .55 ? .7 : 1.3), e = R(-.26, .05);
    if (Math.abs(a) < .25 && e < -.3) continue;
    g.fillStyle = `rgba(${R(180, 205) | 0},${R(110, 135) | 0},${R(80, 100) | 0},${R(.2, .45)})`; g.beginPath(); g.arc(X(a), Y(e), R(.8, 1.9), 0, 7); g.fill();
  }
  // linia włosów (skóra głowy w kolorze włosów, żeby między pasmami nie prześwitywało)
  const hl = a => { a = Math.abs(a); const pts = [[0, .66], [.9, .48], [1.3, .12], [1.62, -.08], [2.1, -.42], [Math.PI, -.5]]; for (let i = 1; i < pts.length; i++) if (a <= pts[i][0]) { const t = (a - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t; } return -.5; };
  for (let px = 0; px < W; px += 2) {
    const a = (.5 - px / W) * 2 * Math.PI, y0 = Y(hl(a));
    const gr = g.createLinearGradient(0, y0 - 12, 0, y0 + 6); gr.addColorStop(0, HAIR[2]); gr.addColorStop(1, 'rgba(162,78,36,0)');
    g.fillStyle = HAIR[2]; g.fillRect(px, 0, 2, y0 - 10); g.fillStyle = gr; g.fillRect(px, y0 - 12, 2, 18);
  }
  const t = new THREE.CanvasTexture(scan ? scanFaceCanvas(c) : c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function eyeTexture() {
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#f4efe9'; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2, rx = W * .075, ry = H * .15;
  g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
  let gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, '#3c5566'); gr.addColorStop(.35, '#6f93a8'); gr.addColorStop(.75, '#86a7b4'); gr.addColorStop(.92, '#4f6878'); gr.addColorStop(1, '#2c3a44');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill();
  for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; g.strokeStyle = i % 2 ? 'rgba(220,235,240,.25)' : 'rgba(40,60,70,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(a) * rx * .35, Math.sin(a) * rx * .35); g.lineTo(Math.cos(a) * rx * .9, Math.sin(a) * rx * .9); g.stroke(); }
  g.fillStyle = '#121212'; g.beginPath(); g.arc(0, 0, rx * .36, 0, 7); g.fill();
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#f7b6c2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d6394f'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 6);
  for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * 64, Math.random() * 64, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 5); return t;
}
function hairTexture() {
  const W = 256, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#7a7a7a'); gr.addColorStop(.15, '#ffffff'); gr.addColorStop(1, '#f0f0f0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { const y = Math.random() * H; g.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${Math.random() * .35})` : `rgba(0,0,0,${Math.random() * .3})`; g.fillRect(0, y, W, Math.random() * 1.5 + .5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function merge(geos) {
  let nv = 0, ni = 0; geos.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of geos) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); uv.set(g.attributes.uv.array, ov * 2);
    if (g.attributes.color) col.set(g.attributes.color.array, ov * 3);
    const I = g.index.array; for (let i = 0; i < I.length; i++) idx[oi + i] = I[i] + ov; ov += n; oi += I.length; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  m.setIndex(new THREE.BufferAttribute(idx, 1)); return m;
}

// --- włosy: pasma od przedziałka, przez czaszkę, potem w dół z falami, drapowane na ramionach ---
function buildHair(low) {
  const CP = new Map(), clumpPh = k => { if (!CP.has(k)) CP.set(k, Math.random() * 6.28); return CP.get(k); };
  const geos = [], N = low ? 240 : 420, col = new THREE.Color(), tmp = new THREE.Color();
  for (let k = 0; k < N; k++) {
    const side = k % 2 ? 1 : -1, t = Math.pow(Math.random(), .85), lay = Math.random();
    const psi = .64 + t * (2.32 - .64); // pozycja na przedziałku: od czoła do tyłu głowy
    const front = t < .24;
    const eR = psi < Math.PI / 2 ? psi : Math.PI - psi, aR = psi < Math.PI / 2 ? 0 : side * Math.PI;
    const aX = side * (1.22 + t * (Math.PI - .12 - 1.22)) + (Math.random() - .5) * .12, eX = -.12 - t * .32 + (Math.random() - .5) * .08;
    const pts = [];
    for (let i = 0; i <= 12; i++) { // po czaszce: najpierw na bok, potem w dół
      const u = i / 12, a = aR + (aX - aR) * Math.pow(u, .55), e = eR + (eX - eR) * Math.pow(u, 1.5);
      const d = dirEA(e, a), p = sculpt(d), n = nrm(p); p.addScaledVector(n, .004 + lay * .007 + Math.sin(u * Math.PI) * .005); pts.push(p);
    }
    const cl = (side + 2) * 31 + Math.floor(t * 16), last = pts[pts.length - 1].clone(), len = .36 + t * .12 + Math.random() * .06, ph = clumpPh(cl) + Math.random() * .5, amp = .014 + (clumpPh(cl + 7) / 6.28) * .012;
    const out = new V(last.x, 0, last.z).normalize();
    for (let i = 1; i <= 16; i++) { // swobodne fale w dół
      const u = i / 16, y = last.y - u * len, p = new V(last.x + out.x * u * .02, y, last.z + out.z * u * .03);
      const w = Math.sin(u * 9 + ph) * amp * (.3 + u); p.x += w * -out.z * .6 + Math.cos(u * 7 + ph) * amp * .4; p.z += w * out.x * .6 + w * .5 * Math.sign(p.z);
      // ramiona i plecy: przednie pasma kładą się na piersi, reszta za plecami
      const ry = y, b = Math.min(1, Math.max(0, (-.08 - ry) / .14)); if (b > 0) {
        const rx = ry > -.24 ? .07 + (-.08 - ry) / .16 * .065 : .138, rz = ry > -.24 ? .07 + (-.08 - ry) / .16 * .17 : .245;
        if (Math.abs(p.z) < rz) { const need = rx * Math.sqrt(Math.max(0, 1 - (p.z / rz) ** 2)) * 1.05; if (front) { if (p.x < need) p.x += (need - p.x) * b; } else if (p.x > -need) p.x += (-need - p.x) * b; }
      }
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts), segs = low ? 26 : 38, rad = .0075 + Math.random() * .0035;
    const g = new THREE.TubeGeometry(curve, segs, rad, low ? 4 : 5, false);
    const P = g.attributes.position, U = g.attributes.uv, c3 = new Float32Array(P.count * 3);
    tmp.set(HAIR[k % HAIR.length]); col.copy(tmp).offsetHSL(0, 0, (Math.random() - .5) * .06);
    for (let i = 0; i < P.count; i++) { // zwężenie na końcu
      const u = U.getX(i), cp = curve.getPointAt(Math.min(1, u)), tp = 1 - Math.pow(u, 4) * .8;
      P.setXYZ(i, cp.x + (P.getX(i) - cp.x) * tp, cp.y + (P.getY(i) - cp.y) * tp, cp.z + (P.getZ(i) - cp.z) * tp);
      c3[i * 3] = col.r; c3[i * 3 + 1] = col.g; c3[i * 3 + 2] = col.b;
      // wygładzone normalne: pasma cieniują się jak jedna fryzura, nie jak osobne rurki
      const tn = new V(P.getX(i) - cp.x, P.getY(i) - cp.y, P.getZ(i) - cp.z).normalize(), on = u < .42 ? cp.clone().normalize() : new V(cp.x, (cp.y > -.1 ? cp.y : 0) * .3, cp.z).normalize();
      tn.multiplyScalar(.3).addScaledVector(on, .7).normalize(); g.attributes.normal.setXYZ(i, tn.x, tn.y, tn.z);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c3, 3)); geos.push(g);
  }
  return merge(geos);
}


// --- tułów: przekroje superelipsy (y, pół-szerokość W, pół-głębokość D) ---
const TORSO = [[.82, .124, .088], [.84, .13, .092], [.9, .161, .104], [.96, .158, .1], [1.04, .121, .086], [1.08, .114, .084], [1.13, .121, .088], [1.18, .136, .094], [1.25, .146, .098], [1.31, .152, .096], [1.35, .161, .09], [1.378, .165, .081], [1.4, .158, .071], [1.417, .136, .063], [1.431, .106, .056], [1.444, .078, .051], [1.456, .058, .048], [1.468, .048, .045], [1.485, .043, .042], [1.51, .041, .04], [1.545, .0405, .0395]];
function tRow(y) { for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][0]) { const a = TORSO[i - 1], b = TORSO[i], t = (y - a[0]) / (b[0] - a[0]), k = (1 - Math.cos(t * Math.PI)) / 2; return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } const l = TORSO[TORSO.length - 1]; return [l[1], l[2]]; }
// zaokrąglona kopułka: q < 1 wewnątrz elipsy, płynnie do zera na brzegu
const dome = q => q >= 1 ? 0 : (1 - q) ** 1.7;
function bust(y, z) {
  const az = Math.abs(z), zb = .066, dy = y - 1.232, sy = dy > 0 ? dy / .088 : dy / .056; // dłuższy spadek u góry, pełniejszy dół
  const dz = az > zb ? (az - zb) / .056 : 0, f = .042 * dome(sy * sy + dz * dz);
  return az > zb ? f : f * (1 - .22 * (1 - az / zb) ** 2); // między piersiami materiał lekko przysiada
}
function glutes(y, z) {
  const az = Math.abs(z), zb = .056, dy = y - .935, sy = dy > 0 ? dy / .11 : dy / .07;
  const dz = az > zb ? (az - zb) / .068 : 0, f = .034 * dome(sy * sy + dz * dz);
  return az > zb ? f : f * (1 - .3 * (1 - az / zb) ** 3);
}
function torsoPt(y, a, off = 0) {
  const [W, D] = tRow(y), c = Math.cos(a), s = Math.sin(a), e = 2 / 2.3;
  let x = D * Math.sign(c) * Math.abs(c) ** e, z = W * Math.sign(s) * Math.abs(s) ** e;
  if (c > 0) x += bust(y, z) * c ** .7; // biust
  if (c < 0) x -= glutes(y, z) * (-c) ** .6; // pośladki
  if (c < 0) { const az = Math.abs(z); x -= (.006 * Math.exp(-(((y - 1.3) / .055) ** 2)) * Math.exp(-(((az - .075) / .035) ** 2)) - .0035 * Math.exp(-((az / .012) ** 2)) * sstep(1.0, 1.1, y) * (1 - sstep(1.4, 1.44, y))) * (-c); } // łopatki i kręgosłup
  if (c > 0) { const az = Math.abs(z), yl = 1.433 - .2 * (az - .03); x += .0045 * Math.exp(-(((y - yl) / .0075) ** 2)) * sstep(.02, .05, az) * (1 - sstep(.12, .15, az)) * c; x -= .003 * Math.exp(-(((y - yl + .016) / .01) ** 2)) * sstep(.03, .06, az) * (1 - sstep(.11, .14, az)) * c; } // obojczyki i dołek pod nimi
  return new V(x + off * c, y, z + off * s);
}
function torsoR(y, ang) { let best = 0, bd = 9; for (let j = 0; j < 96; j++) { const p = torsoPt(y, j / 96 * Math.PI * 2), d = Math.abs(Math.atan2(Math.sin(Math.atan2(p.z, p.x) - ang), Math.cos(Math.atan2(p.z, p.x) - ang))); if (d < bd) { bd = d; best = Math.hypot(p.x, p.z); } } return best; }
function torsoGeo(y0, y1, a0, a1, off, rows = 34, segs = 44) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rows; i++) { const y = y0 + (y1 - y0) * i / rows; for (let j = 0; j <= segs; j++) { const p = torsoPt(y, a0 + (a1 - a0) * j / segs, off); pos.push(p.x, p.y, p.z); uv.push(j / segs, (y - .8) / .7); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (Math.abs(a1 - a0 - Math.PI * 2) < 1e-6) { const N = g.attributes.normal; for (let i = 0; i <= rows; i++) { const p = i * (segs + 1), q = p + segs, nx = N.getX(p) + N.getX(q), ny = N.getY(p) + N.getY(q), nz = N.getZ(p) + N.getZ(q), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(p, nx / l, ny / l, nz / l); N.setXYZ(q, nx / l, ny / l, nz / l); } }
  return g;
}
// --- kończyna: jedna bryła obrotowa z dwiema kośćmi i płynnym przejściem w stawie ---
function limb(prof, jointY, blend, m, seg) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), P = g.attributes.position, si = [], sw = [];
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = Math.min(1, Math.max(0, (jointY + blend - y) / (2 * blend))), w = t * t * (3 - 2 * t); si.push(0, 1, 0, 0); sw.push(1 - w, w, 0, 0); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(g, m), b0 = new THREE.Bone(), b1 = new THREE.Bone(); b1.position.y = jointY; b0.add(b1); mesh.add(b0);
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([b0, b1])); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, b0, b1 };
}


// --- stroje ---
export const OUTFITS = {
  ogrodniczki: { n: 'Ogrodniczki', top: 'tee', topT: 'stripes', bottom: 'overalls', shoes: 'boots' },
  kwiaty: { n: 'Sukienka w kwiaty', top: 'strap', topT: 'floralCoral', bottom: 'dress', hem: .56, shoes: 'sandals', bows: true },
  letnia: { n: 'Letnia sukienka', top: 'puff', topT: 'floralCream', bottom: 'dress', hem: .52, shoes: 'sandals' },
  zolta: { n: 'Żółta bluzka i spódniczka', top: 'cami', topT: 'yellow', bottom: 'skirt', skirtT: 'denim', hem: .74, shoes: 'sneakers' },
  czarna: { n: 'Czarna bluzka i dżinsy', top: 'long', topT: 'ribbed', bottom: 'jeans', shoes: 'sneakers' },
  zimowa: { n: 'Kurtka zimowa', top: 'jacket', topT: 'puffer', bottom: 'jeans', shoes: 'boots', scarf: true },
  pilkarka: { n: 'Strój piłkarski', top: 'tee', topT: 'football', bottom: 'shorts', shoes: 'cleats', socks: '#1b2f73' },
  opiekun: { n: 'Strój leśniczego', top: 'tee', topT: 'ranger', bottom: 'jeans', pants: '#61763a', shoes: 'boots', ranger: true },
  cesarz: { n: 'Strój cesarza rzymskiego', top: 'tee', topT: 'tunic', bottom: 'dress', hem: .5, shoes: 'sandals', toga: true, laurel: true }
};
const texCache = new Map();
function clothTex(key) {
  if (key === 'stripes') return stripeTexture();
  if (key === 'football' || key === 'tunic' || key === 'ranger') { // koszulka z numerem 10 i imieniem na plecach / tunika ze złotym brzegiem
    const c2 = document.createElement('canvas'); c2.width = c2.height = 512; const q = c2.getContext('2d');
    if (key === 'football') {
      q.fillStyle = '#1b2f73'; q.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 64) { q.fillStyle = '#9b1d3a'; q.fillRect(x, 0, 32, 512); } // pasy bordowo-granatowe
      q.fillStyle = '#f2c21a'; q.fillRect(0, 0, 512, 14); // kołnierzyk
      q.save(); q.translate(512, 0); q.scale(-1, 1); // napisy w lustrze, bo UV biegnie w drugą stronę
      q.fillStyle = '#ffffff'; q.font = '900 128px Nunito,Arial,sans-serif'; q.textAlign = 'center'; q.fillText('10', 256, 318); // nad spodenkami
      q.font = '900 52px Nunito,Arial,sans-serif'; q.fillText('JULIA', 256, 186);
      q.font = '900 46px Nunito,Arial,sans-serif'; q.fillStyle = '#f2c21a'; q.fillText('10', 34, 250); q.restore();
    } else if (key === 'ranger') { // koszula leśniczego: khaki-zielona, listwa z guzikami, dwie kieszenie z patkami, złota odznaka
      q.fillStyle = '#6f8440'; q.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { q.fillStyle = Math.random() < .5 ? 'rgba(255,255,230,.05)' : 'rgba(0,0,0,.06)'; q.fillRect(Math.random() * 512, Math.random() * 512, 3, 1); }
      for (const x of [0, 506]) { q.fillStyle = '#5f7436'; q.fillRect(x, 0, 6, 512); } for (let y = 40; y < 470; y += 60) for (const x of [7]) { q.fillStyle = '#d9c9a0'; q.beginPath(); q.arc(x, y, 4, 0, 6.3); q.fill(); }
      for (const x of [28, 438]) { q.fillStyle = '#62783a'; q.fillRect(x, 160, 46, 52); q.fillStyle = '#566a30'; q.fillRect(x - 2, 152, 50, 16); q.strokeStyle = '#3f4f22'; q.lineWidth = 2; q.strokeRect(x, 160, 46, 52); }
      q.fillStyle = '#e8c35a'; q.beginPath(); q.arc(461, 120, 13, 0, 6.3); q.fill(); q.strokeStyle = '#a8831a'; q.lineWidth = 3; q.stroke();
      q.fillStyle = '#4f6230'; q.fillRect(0, 0, 512, 12);
    } else {
      q.fillStyle = '#f6f1e4'; q.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 18) { q.fillStyle = 'rgba(180,160,120,.12)'; q.fillRect(x, 0, 6, 512); }
      q.fillStyle = '#d9a520'; q.fillRect(0, 0, 512, 16); q.fillRect(0, 492, 512, 20);
    }
    const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.anisotropy = 8; return t2;
  }
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a);
  const flower = (x, y, r, col, mid) => { g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .5, r * .32, a, 0, 7); g.fill(); } g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * .22, 0, 7); g.fill(); };
  if (key === 'floralCoral') { g.fillStyle = '#fbe9e2'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { const x = R(0, 128), y = R(0, 128), r = R(9, 18); for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { flower(x + ox, y + oy, r, ['#f2645a', '#ef8a7a', '#f7a59a', '#e8503f'][i % 4], '#f9c7b8'); } } for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(120,190,200,.35)'; g.beginPath(); g.ellipse(R(0, 128), R(0, 128), 4, 2, R(0, 3), 0, 7); g.fill(); } }
  else if (key === 'floralCream') { g.fillStyle = '#fbf5e6'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 40; i++) { const x = R(0, 128), y = R(0, 128); for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) flower(x + ox, y + oy, 6, i % 3 ? '#f2b632' : '#f7c95a', '#e07a1a'); } for (let i = 0; i < 30; i++) { g.fillStyle = '#9bbf6a'; g.beginPath(); g.ellipse(R(0, 128), R(0, 128), 2.5, 1.2, R(0, 3), 0, 7); g.fill(); } }
  else if (key === 'yellow') { g.fillStyle = '#f4e48c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,240,.7)'; g.lineWidth = 1.4; for (let i = 0; i < 14; i++) { const x = R(0, 128), y = R(0, 128); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 2, a, 0, 7); g.stroke(); } } }
  else if (key === 'ribbed') { g.fillStyle = '#1f1d22'; g.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 4) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, 0, 1.6, 128); } }
  else if (key === 'puffer') { g.fillStyle = '#c8282e'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#8e161b'); gr.addColorStop(.25, '#d8363c'); gr.addColorStop(.55, '#e04a50'); gr.addColorStop(1, '#8e161b'); g.fillStyle = gr; g.fillRect(0, y, 128, 32); } }
  else if (key === 'knit') { g.fillStyle = '#efe6d4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(160,140,110,.45)'; g.lineWidth = 2; for (let x = 0; x < 128; x += 8) for (let y = 0; y < 128; y += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 6); g.lineTo(x + 8, y); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function skinW(g, jointY, blend) { const P = g.attributes.position, si = [], sw = []; for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = Math.min(1, Math.max(0, (jointY + blend - y) / (2 * blend))), w = t * t * (3 - 2 * t); si.push(0, 1, 0, 0); sw.push(1 - w, w, 0, 0); } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
// --- ręka: stała nasada barku (R), kość „pół-barku” (H) obracana o połowę kąta ramienia, ramię (b0) i przedramię (b1).
// Dzięki temu bark przy unoszeniu ręki wygina się łagodnie jak mięsień, a nie łamie w stawie jak u lalki.
function armW(y, jointY, blend) {
  const e = sstep(jointY - blend, jointY + blend, y), s1 = sstep(-.13, .03, y), s2 = sstep(-.015, .05, y);
  const wR = s1 * s2 * .42, wH = s1 - wR;
  return [wR, wH, (1 - s1) * e, (1 - s1) * (1 - e)];
}
function armSkin(g, jointY, blend) { const P = g.attributes.position, si = [], sw = []; for (let i = 0; i < P.count; i++) { si.push(0, 1, 2, 3); sw.push(...armW(P.getY(i), jointY, blend)); } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
// przekrój ręki: mięsień naramienny wypukły na zewnątrz, płaska pacha, ramię nieco głębsze niż szersze, przedramię spłaszczone ku nadgarstkowi
function armShape(g, s) {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z); if (r < 1e-6) continue;
    const out = s * z / r, fr = x / r, b = (c, w) => Math.exp(-(((y - c) / w) ** 2));
    let k = 1 + .09 * b(-.035, .05) * Math.max(0, out) + .045 * b(-.05, .05) * Math.abs(fr) - .16 * b(-.005, .06) * Math.max(0, -out) ** 1.5;
    k *= 1 + .035 * b(-.17, .045) * Math.max(0, fr); // biceps z przodu
    let kx = 1, kz = 1;
    if (y < -.06 && y > -.26) { const t = b(-.16, .07); kx = 1 + .04 * t; kz = 1 - .04 * t; }
    if (y < -.28) { const t = sstep(-.3, -.36, y) * (1 - sstep(-.44, -.49, y)); kx *= 1 + .06 * t; kz *= 1 - .06 * t; }
    P.setX(i, x * k * kx); P.setZ(i, z * k * kz);
  }
}
function armLimb(prof, jointY, blend, m, seg, s) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); armShape(g, s); armSkin(g, jointY, blend);
  const mesh = new THREE.SkinnedMesh(g, m), R = new THREE.Bone(), H = new THREE.Bone(), b0 = new THREE.Bone(), b1 = new THREE.Bone();
  b1.position.y = jointY; b0.add(b1); R.add(H); R.add(b0); mesh.add(R);
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([R, H, b0, b1])); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, b0, b1, half: H };
}
function armLayer(L, prof, jointY, blend, m, s, seg = 22, uvFix) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); armShape(g, s); uvFix?.(g); armSkin(g, jointY, blend); g.computeVertexNormals(); const sm = new THREE.SkinnedMesh(g, m); sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false; L.mesh.add(sm); sm.bind(L.mesh.skeleton, L.mesh.bindMatrix); return sm; }
// płaska tkanina wzdłuż krzywej (szarfa, peleryna): lekko wypukła w środku i pofałdowana, odsunięta od ciała na zewnątrz
function ribbon(curve, w, segs = 80, K = 8, fold = .01, waves = 3, closed = false) {
  const pos = [], uv = [], idx = [], n = new V(), b = new V(), p = new V(), t = new V();
  for (let i = 0; i <= segs; i++) { const u = i / segs; curve.getPointAt(u % 1 || (closed ? 0 : u), p); curve.getTangentAt(u % 1 || (closed ? 0 : u), t);
    n.set(p.x, p.y - Math.min(1.3, Math.max(.95, p.y)), p.z).normalize(); /* na barkach normalna odchyla się ku górze */ b.crossVectors(t, n).normalize(); const ww = typeof w === 'function' ? w(u) : w;
    for (let k = 0; k <= K; k++) { const sx = k / K * 2 - 1, bulge = fold * (1 - sx * sx) + fold * .45 * Math.sin(sx * Math.PI * waves + u * 23) * (1 - Math.abs(sx) * .5);
      pos.push(p.x + b.x * sx * ww + n.x * bulge, p.y + b.y * sx * ww + n.y * bulge, p.z + b.z * sx * ww + n.z * bulge); uv.push(k / K, u * 4); } }
  for (let i = 0; i < segs; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, c = a + K + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// warstwa ubrania na kończynie: osobna bryła z tymi samymi kośćmi
function layer(L, prof, jointY, blend, m, seg = 20) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); skinW(g, jointY, blend); const sm = new THREE.SkinnedMesh(g, m); sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false; L.mesh.add(sm); sm.bind(L.mesh.skeleton, L.mesh.bindMatrix); return sm; }

// --- stopa: wyrzeźbiona kula (pięta, podbicie, szerszy przód, płaska podeszwa); kostka w (0,0,0), ziemia na y = -0.1 ---
const QI = new THREE.Quaternion();
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function footGeo(side, inf = 0, slab = 0, toes = false) {
  const g = new THREE.SphereGeometry(1, 36, 22), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i), y = P.getY(i), z = P.getZ(i), inner = Math.sign(z) === -side ? 1 : 0; // strona palucha = wewnętrzna
    const shoeK = inf > .005 ? 1 : 0, w = .034 + .016 * sstep(-.6, .45, u) - (shoeK ? .004 : .01) * sstep(.75, 1, u) + inf;
    const h = (slab ? slab : (shoeK ? .03 : .016) + (shoeK ? .042 : .056) * (1 - sstep(-.45, .75, u))) + (slab ? 0 : inf);
    const toe = toes && !inf ? -.022 : 0; let px = .0575 + toe / 2 + u * (.1175 + toe / 2 + inf) + (u > 0 ? (shoeK ? .004 : .012) * sstep(.4, 1, u) * (inner ? 1 : -.6) : 0) - (shoeK ? .006 * sstep(.6, 1, u) : 0);
    let py = -.1 + .012 + (y >= 0 ? y * h : y * (.012 + (slab ? 0 : inf * .3)));
    if (!slab && y < 0 && inner) py += .008 * sstep(.9, .2, Math.abs(u - .05)) * -y; // łuk stopy
    if (slab) py = -.1 + (y >= 0 ? y * slab : y * .004) + .004;
    P.setXYZ(i, px, py, z * w);
  }
  g.computeVertexNormals(); return g;
}
// --- dłoń: dłoń właściwa + palce z trzech członów lekko zgiętych, kciuk z dwóch, paznokcie ---
function buildHand(s, skinM, mesh, M) {
  const h = new THREE.Group(), nailM = M({ color: '#f6cfc4', roughness: .25 });
  const pg = new THREE.SphereGeometry(1, 22, 16), P = pg.attributes.position;
  const se = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), wdt = .0235 + .0155 * sstep(.95, -.3, y); P.setXYZ(i, se(x, .75) * wdt, se(y, .8) * .046, z * (.0128 + .0025 * sstep(.2, 1, y) + .002 * sstep(0, -.8, y)) * (1 - .3 * Math.abs(x) ** 2)); }
  pg.computeVertexNormals(); h.add(mesh(pg, skinM, 0, -.046, 0));
  const F = [[.0255, .066, .0083], [.0085, .073, .0085], [-.0085, .068, .0082], [-.025, .054, .0074]];
  F.forEach(([x, len, r], fi) => {
    let par = new THREE.Group(); par.position.set(x, -.086 + Math.abs(fi - 1.3) * .004, -s * .001); par.rotation.z = (fi - 1.5) * -.06; par.rotation.x = s * .22; h.add(par);
    const segs = [.45, .32, .23];
    segs.forEach((f, k) => { const l = len * f; par.add(mesh(new THREE.CapsuleGeometry(r * (1 - k * .05), l, 5, 12), skinM, 0, -l / 2, 0));
      if (k === 2) { const n = mesh(new THREE.SphereGeometry(r * .8, 8, 6), nailM, 0, -l * .55, s * r * .55); n.scale.set(.9, 1.3, .35); n.castShadow = false; par.add(n); }
      const j = new THREE.Group(); j.position.y = -l; j.rotation.x = s * (k === 0 ? .32 : .28); par.add(j); par = j; });
  });
  let th = new THREE.Group(); th.position.set(.03, -.03, -s * .008); th.rotation.z = .3; th.rotation.x = s * .5; h.add(th);
  [.032, .027].forEach((l, k) => { th.add(mesh(new THREE.CapsuleGeometry(.0098 - k * .001, l, 4, 10), skinM, 0, -l / 2, 0));
    if (k === 1) { const n = mesh(new THREE.SphereGeometry(.0075, 8, 6), nailM, 0, -l * .6, s * .006); n.scale.set(1, 1.2, .35); n.castShadow = false; th.add(n); }
    const j = new THREE.Group(); j.position.y = -l; j.rotation.x = s * .25; th.add(j); th = j; });
  return h;
}

// --- prawdziwa twarz ze skanu 3D (KIRI Engine): kształt + kolor wypalone we współrzędnych sferycznych głowy ---
const HEAD_K = 1.15; // skan głowy był za mały w stosunku do ciała
const SCAN_CROP = [388,248,1170,758]; // x, y, szer., wys. wycinka koloru na teksturze 2048×1024
let scanP = null, SCAN = null;
export function loadScan(base = './gfx/') {
  if (!scanP) scanP = Promise.all(['scan_shape.png?v=12', 'scan_face.jpg?v=12', 'scan_mask.png?v=12'].map(n => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = new URL(base + n, location.href).href; })))
    .then(([sh, col, mk]) => { const c = document.createElement('canvas'); c.width = sh.width; c.height = sh.height; const g = c.getContext('2d'); g.drawImage(sh, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
      const n = c.width * c.height, R = new Float32Array(n), Wt = new Float32Array(n); for (let i = 0; i < n; i++) { R[i] = ((d[i * 4] << 8) | d[i * 4 + 1]) / 65535 * .25; Wt[i] = d[i * 4 + 2] / 255; }
      SCAN = { w: c.width, h: c.height, R, Wt, col, mk }; return SCAN; })
    .then(sc => { if (!sc) return null; const bin = n => fetch(new URL(base + n, location.href).href).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
      const img = n => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL(base + n, location.href).href; });
      return Promise.all([bin('scan_head.bin?v=6'), img('scan_head.jpg?v=5'), bin('scan_cap.bin?v=1'), img('scan_cap.jpg?v=1')])
        .then(([buf, im, cbuf, cim]) => { if (buf && im) sc.head = { buf, img: im, cap: cbuf && cim ? { buf: cbuf, img: cim } : null }; return sc; }).catch(() => sc); })
    .catch(() => null);
  return scanP;
}
function scanSample(a, e) { // dwuliniowo z siatki 512×256 (kolumna = .5 - a/2π, wiersz = .5 - e/π)
  const { w, h, R, Wt } = SCAN, x = ((.5 - a / (2 * Math.PI)) * w - .5 + w) % w, y = Math.min(h - 1.001, Math.max(0, (.5 - e / Math.PI) * h - .5));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, x1 = (x0 + 1) % w, i00 = y0 * w + x0, i10 = y0 * w + x1, i01 = (y0 + 1) * w + x0, i11 = (y0 + 1) * w + x1;
  const L = A => (A[i00] * (1 - fx) + A[i10] * fx) * (1 - fy) + (A[i01] * (1 - fx) + A[i11] * fx) * fy;
  return [L(R), L(Wt)];
}
// cała głowa ze skanu (twarz, uszy i włosy): siatka w układzie głowy + tekstura atlasu ze skanu
function scanHeadGeo(b = SCAN.head.buf) { const h = new DataView(b), mn = [0, 1, 2].map(i => h.getFloat32(i * 4, true)), mx = [3, 4, 5].map(i => h.getFloat32(i * 4, true)), nV = h.getUint32(24, true), nI = h.getUint32(28, true);
  let o = 32; const qp = new Uint16Array(b, o, nV * 3); o += nV * 6; const quv = new Uint16Array(b, o, nV * 2); o += nV * 4; const qn = new Int8Array(b, o, nV * 3); o += nV * 3; o += (4 - o % 4) % 4;
  const idx = nV < 65536 ? new Uint16Array(b, o, nI) : new Uint32Array(b, o, nI);
  const pos = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), nr = new Float32Array(nV * 3);
  for (let i = 0; i < nV; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = mn[k] + qp[i * 3 + k] / 65535 * (mx[k] - mn[k]); nr[i * 3 + k] = qn[i * 3 + k] / 127; } uv[i * 2] = quv[i * 2] / 65535; uv[i * 2 + 1] = quv[i * 2 + 1] / 65535; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g; }
function scanOverlay() { // naprawiony kolor twarzy (z odbiciem lustrzanym) z maską w kanale alfa
  const m = document.createElement('canvas'); m.width = SCAN.mk.width; m.height = SCAN.mk.height; const mg = m.getContext('2d'); mg.drawImage(SCAN.mk, 0, 0);
  const id = mg.getImageData(0, 0, m.width, m.height); for (let i = 0; i < id.data.length; i += 4) id.data[i + 3] = id.data[i]; mg.putImageData(id, 0, 0);
  const t = document.createElement('canvas'); t.width = 2048; t.height = 1024; const tg = t.getContext('2d'); const [x, y, w, h] = SCAN_CROP; tg.drawImage(SCAN.col, x, y, w, h);
  tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0, 2048, 1024); return t; }
function scanFaceCanvas(base) { // malowana twarz + kolor ze skanu nałożony przez maskę wagi
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.drawImage(base, 0, 0, 2048, 1024);
  const m = document.createElement('canvas'); m.width = SCAN.mk.width; m.height = SCAN.mk.height; const mg = m.getContext('2d'); mg.drawImage(SCAN.mk, 0, 0);
  const id = mg.getImageData(0, 0, m.width, m.height); for (let i = 0; i < id.data.length; i += 4) { id.data[i + 3] = id.data[i]; } mg.putImageData(id, 0, 0);
  const t = document.createElement('canvas'); t.width = 2048; t.height = 1024; const tg = t.getContext('2d');
  const [x, y, w, h] = SCAN_CROP; tg.drawImage(SCAN.col, x, y, w, h);
  tg.globalCompositeOperation = 'destination-in'; tg.imageSmoothingEnabled = true; tg.drawImage(m, 0, 0, 2048, 1024);
  g.drawImage(t, 0, 0); return c;
}
export function makeFarmer(opt = {}) {
  const low = !!opt.low;
  const disp = [];
  const M = (o) => { const m = new THREE.MeshStandardMaterial(o); disp.push(m); return m; };
  const skinM = new THREE.MeshPhysicalMaterial({ color: SKIN, roughness: .55, sheen: .35, sheenColor: new THREE.Color('#ff9a7a'), sheenRoughness: .5 }); disp.push(skinM);
  const useScan = !!SCAN && opt.scan !== false;
  if (useScan) { skinM.color.set('#dcab9b'); skinM.sheen = .15; }
  const faceM = new THREE.MeshPhysicalMaterial({ map: faceTexture(useScan), roughness: .55, sheen: .35, sheenColor: new THREE.Color('#ff9a7a'), sheenRoughness: .5 }); disp.push(faceM);
  if (useScan) { faceM.sheen = .12; faceM.roughness = .62; }
  const O = OUTFITS[opt.outfit] || OUTFITS.ogrodniczki;
  const tex = (key, rx, ry) => { const t = clothTex(key); t.repeat.set(rx, ry); return t; };
  const dn = TX.denim(); const denimM = O.pants ? M({ color: O.pants, normalMap: dn.normalMap, normalScale: new THREE.Vector2(.5, .5), roughness: .88, side: THREE.DoubleSide }) : M({ map: dn.map, normalMap: dn.normalMap, roughness: .9, side: THREE.DoubleSide });
  const topM = O.topT === 'denim' ? denimM : M({ map: tex(O.topT, O.topT === 'stripes' ? 6 : O.topT === 'football' || O.topT === 'tunic' || O.topT === 'ranger' ? 1 : 4, O.topT === 'stripes' ? 5 : O.topT === 'puffer' ? 1.4 : O.topT === 'football' || O.topT === 'tunic' || O.topT === 'ranger' ? 1 : 3), roughness: O.topT === 'puffer' ? .45 : .85, side: THREE.DoubleSide });
  const skirtM = O.bottom === 'dress' ? topM : O.skirtT === 'denim' ? denimM : topM;
  const shirtM = topM;
  const bootM = M({ color: '#6d4022', roughness: .45 }), soleM = M({ color: '#3a2618', roughness: .8 }), goldM = M({ color: '#e5c15a', roughness: .3, metalness: .8 });
  const hairM = new THREE.MeshPhysicalMaterial({ map: hairTexture(), vertexColors: true, roughness: .42, sheen: .5, sheenColor: new THREE.Color('#ffb070'), sheenRoughness: .35 }); disp.push(hairM);
  const eyeM = M({ map: eyeTexture(), roughness: .08 }), lashM = M({ color: '#2a1810', roughness: .7 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  const lathe = (pts, m, seg = 28, ps = 0, pl = Math.PI * 2) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, ps, pl), m);

  const f = new THREE.Group(); f.userData.label = 'Farmerka';
  const body = new THREE.Group(); f.add(body);
  // skóra tułowia (pod ubraniem) i ubranie jako warstwy dopasowane do sylwetki
  const torso = mesh(torsoGeo(.84, 1.545, 0, Math.PI * 2, 0, 48, 56), skinM); body.add(torso);
  const topY = { tee: 1.456, long: 1.452, jacket: 1.462, strap: 1.3, cami: 1.31, puff: 1.335 }[O.top], topY0 = O.top === 'cami' ? .99 : O.top === 'jacket' ? .82 : .84;
  body.add(mesh(torsoGeo(topY0, topY, 0, Math.PI * 2, O.top === 'jacket' ? .024 : .004), topM));
  if (O.top === 'jacket') { const col = lathe([[.07, 1.43], [.074, 1.46], [.066, 1.5], [.06, 1.51]], topM, 22); col.scale.x = .9; body.add(col); for (let y = .9; y < 1.42; y += .085) { const r = mesh(torsoGeo(y - .006, y + .006, 0, Math.PI * 2, .029, 1, 44), M({ color: '#9c1a20', roughness: .6 })); body.add(r); } body.add(mesh(new THREE.BoxGeometry(.006, .55, .012), M({ color: '#d8d8d8', metalness: .8, roughness: .3 }), torsoPt(1.15, 0, .03).x, 1.15, 0)); }
  if (O.top === 'strap' || O.top === 'cami') for (const s of [-1, 1]) { // ramiączka
    const P = (y, a, o) => torsoPt(y, s * a, o);
    const c = new THREE.CatmullRomCurve3([P(1.295, .55, .006), P(1.38, .72, .007), P(1.425, 1.25, .008), P(1.38, 2.3, .007), P(1.295, 2.5, .006)]);
    body.add(mesh(new THREE.TubeGeometry(c, 24, O.top === 'cami' ? .005 : .009, 5, false), topM));
    if (O.bows) { const bp = P(1.43, 1.25, .02); for (const d of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(.022, 10, 8), topM, bp.x + d * .018, bp.y + .004, bp.z); b.scale.set(1, .55, .55); body.add(b); } }
  }
  if (O.top === 'cami') { const rf = mesh(torsoGeo(.975, 1.0, 0, Math.PI * 2, .012, 2, 60), topM); body.add(rf); } // falbanka
  if (O.scarf) { const sc = M({ map: tex('knit', 6, 1), roughness: .95 }); const t = mesh(new THREE.TorusGeometry(.068, .03, 10, 24), sc, .008, 1.45, 0); t.rotation.x = Math.PI / 2; t.scale.set(.95, 1, 1); body.add(t); const tail = mesh(new THREE.BoxGeometry(.02, .24, .07), sc, .1, 1.32, .045); tail.rotation.z = .12; body.add(tail); }
  if (O.toga) { // purpurowa toga przez ramię i pas
    const tg = M({ color: '#9a2a86', roughness: .75, side: THREE.DoubleSide }), gold = M({ color: '#d9a520', metalness: .7, roughness: .3 });
    const P = (y, a, o) => torsoPt(y, a, o);
    const band = new THREE.CatmullRomCurve3([P(1.415, -1.35, .012), P(1.36, -.62, .012), P(1.24, 0, .014), P(1.1, .7, .014), P(.99, 1.35, .016), P(1.05, 2.1, .014), P(1.25, 2.72, .012), P(1.405, -2.1, .012)], true);
    body.add(mesh(ribbon(band, u => .048 + .012 * Math.sin(u * Math.PI * 2) ** 2, 120, 10, .011, 3, true), tg)); // szarfa przez ramię
    const cape = new THREE.CatmullRomCurve3([P(1.41, -1.75, .016), P(1.25, -2.25, .03), P(1.0, -2.45, .05), P(.7, -2.55, .08), P(.5, -2.6, .1)]);
    body.add(mesh(ribbon(cape, u => .05 + .06 * u, 60, 10, .014, 4), tg)); // peleryna z tyłu
    body.add(mesh(torsoGeo(1.0, 1.04, 0, Math.PI * 2, .02, 2), gold)); // złoty pas
    const br = mesh(new THREE.SphereGeometry(.022, 10, 8), gold); br.position.copy(P(1.4, -1.0, .06)); body.add(br); // zapinka
  }
  // dół stroju
  const shortsM = M({ color: '#1d2f5a', roughness: .7, side: THREE.DoubleSide });
  if (O.bottom === 'shorts') body.add(mesh(torsoGeo(.82, 1.06, 0, Math.PI * 2, .01, 14), shortsM));
  if (O.bottom === 'overalls' || O.bottom === 'jeans') body.add(mesh(torsoGeo(.82, O.bottom === 'jeans' ? 1.055 : 1.075, 0, Math.PI * 2, O.top === 'jacket' ? .006 : .008, 14), denimM));
  if (O.bottom === 'jeans' && O.top !== 'jacket') body.add(mesh(torsoGeo(1.03, 1.055, 0, Math.PI * 2, .011, 2), M({ color: '#5a3a22', roughness: .5 })));
  if (O.bottom === 'overalls') {
    body.add(mesh(torsoGeo(1.05, 1.31, -.82, .82, .011, 14, 20), denimM));
    { const pk = torsoPt(1.2, 0, .016); body.add(mesh(new THREE.BoxGeometry(.008, .065, .085), denimM, pk.x, pk.y, 0)); }
    for (const s of [-1, 1]) {
      const P = (y, a, o = .016) => torsoPt(y, s * a, o);
      const c = new THREE.CatmullRomCurve3([P(1.305, .62), P(1.375, .8), P(1.43, 1.1, .02), P(1.43, 2.05, .02), P(1.37, 2.4), P(1.24, 2.75), P(1.08, 3.4)]);
      body.add(mesh(new THREE.TubeGeometry(c, 30, .011, 5, false), denimM));
      const bp = P(1.298, .62, .02), bt = mesh(new THREE.CylinderGeometry(.012, .012, .006, 12), goldM, bp.x, bp.y, bp.z); bt.rotation.z = Math.PI / 2; bt.rotation.x = -s * .5; body.add(bt);
    }
  }
  if (O.bottom === 'skirt' || O.bottom === 'dress') { // rozkloszowana spódnica
    const top = O.bottom === 'dress' ? 1.02 : 1.065, hem = O.hem, g = new THREE.LatheGeometry([[.27, hem], [.24, hem + (top - hem) * .3], [.19, hem + (top - hem) * .62], [.15, top - .05], [.128, top]].map(([r, y]) => new THREE.Vector2(r, y)), 40), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - hem) / (top - hem); P.setX(i, P.getX(i) * (.98 - .24 * t)); const w = Math.sin(Math.atan2(P.getZ(i), P.getX(i)) * 9) * .006 * (1 - t); P.setX(i, P.getX(i) * (1 + w / .2)); P.setZ(i, P.getZ(i) * (1 + w / .2)); }
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); if (y < .84 || r < 1e-6) continue; const ang = Math.atan2(z, x), need = torsoR(Math.min(y, 1.06), ang) + .012, t = sstep(.84, .9, y); if (r < need) { const k = 1 + (need / r - 1) * t; P.setX(i, x * k); P.setZ(i, z * k); } }
    g.computeVertexNormals(); body.add(mesh(g, skirtM));
    if (O.bottom === 'skirt') body.add(mesh(torsoGeo(1.04, 1.07, 0, Math.PI * 2, .012, 2), skirtM));
  }
  { const nk = lathe([[0, 1.46], [.036, 1.465], [.036, 1.54], [0, 1.55]], skinM, 16); nk.scale.x = .92; nk.position.x = .006; body.add(nk); } // szyja
  const chest = torso;

  // nogi: skóra zginana w kolanie + nogawki jako warstwa na tym samym szkielecie
  const legs = [];
  for (const s of [-1, 1]) {
    const L = limb([[0, -.8], [.03, -.795], [.034, -.77], [.037, -.72], [.047, -.62], [.057, -.53], [.054, -.45], [.053, -.41], [.058, -.33], [.068, -.2], [.078, -.08], [.08, .02], [0, .03]], -.41, .055, skinM, 20);
    L.mesh.position.set(0, .87, s * .078); body.add(L.mesh);
    if (O.bottom === 'overalls' || O.bottom === 'jeans') layer(L, [[.056, -.775], [.062, -.75], [.06, -.72], [.058, -.66], [.062, -.56], [.064, -.48], [.063, -.41], [.068, -.33], [.077, -.2], [.086, -.08], [.087, .02], [0, .03]], -.41, .055, denimM, 22);
    if (O.bottom === 'shorts') layer(L, [[.084, -.2], [.087, -.12], [.089, -.04], [.087, .02], [0, .035]], -.41, .055, shortsM, 20);
    if (O.socks) layer(L, [[.037, -.76], [.04, -.72], [.05, -.62], [.06, -.53], [.058, -.46], [.057, -.43]], -.41, .055, M({ color: O.socks, roughness: .8, side: THREE.DoubleSide }), 18);
    const ankle = new THREE.Group(); ankle.position.y = -.36; L.b1.add(ankle);
    if (O.bottom === 'overalls') { const cuff = mesh(new THREE.TorusGeometry(.058, .011, 8, 22), denimM, 0, .07, 0); cuff.rotation.x = Math.PI / 2; ankle.add(cuff); }
    const shoe = (m, inf, sole, soleH = .016) => { ankle.add(mesh(footGeo(s, inf), m)); ankle.add(mesh(footGeo(s, inf + .004, soleH), sole)); };
    if (O.shoes === 'boots') {
      shoe(bootM, .012, soleM, .02);
      ankle.add(lathe([[.05, -.03], [.055, .0], [.055, .08], [.057, .135], [.052, .14]], bootM, 20));
    } else if (O.shoes === 'sneakers') {
      const wm = M({ color: '#f4f2ee', roughness: .6 }), gm = M({ color: '#d9d4cc', roughness: .7 });
      shoe(wm, .009, gm, .02);
      ankle.add(lathe([[.04, -.05], [.043, -.03], [.041, -.012], [.036, -.008]], wm, 16));
      for (let k = 0; k < 3; k++) { const lc = mesh(new THREE.BoxGeometry(.006, .004, .04), M({ color: '#c8c2b8' }), .05 + k * .022, -.035 - k * .009, 0); lc.rotation.z = -.35; ankle.add(lc); }
    } else if (O.shoes === 'cleats') { // korki
      const bm = M({ color: '#1a1a1e', roughness: .4 }), sm = M({ color: '#f2c21a', roughness: .5 });
      shoe(bm, .008, bm, .014);
      for (const x of [-.03, .03, .09, .14]) for (const z of [-.024, .024]) ankle.add(mesh(new THREE.CylinderGeometry(.007, .006, .014, 6), sm, x, -.104, z));
      const sw = mesh(new THREE.BoxGeometry(.1, .006, .004), sm, .055, -.06, s * .046); sw.rotation.z = .3; ankle.add(sw);
    } else { // bose stopy w sandałach
      ankle.add(mesh(footGeo(s, 0, 0, true), skinM));
      const toes = [[.162, -.027, .0118], [.154, -.01, .009], [.147, .004, .0084], [.138, .016, .0078], [.127, .027, .0072]];
      for (const [x, z, r] of toes) { const t = mesh(new THREE.SphereGeometry(r, 10, 8), skinM, x, -.092 + r * .7, s * z); t.scale.set(1.25, .8, 1); ankle.add(t);
        const nl = mesh(new THREE.SphereGeometry(r * .62, 8, 6), M({ color: '#f6cfc4', roughness: .3 }), x + r * .45, -.092 + r * 1.3, s * z); nl.scale.set(1, .35, .9); nl.castShadow = false; ankle.add(nl); }
      ankle.add(mesh(footGeo(s, .006, .012), M({ color: '#c89a6a', roughness: .6 })));
      const st = M({ color: '#8a5a33', roughness: .5 });
      for (const [x, w, sy] of [[.112, .05, .78], [.035, .046, 1.38]]) { const b = mesh(new THREE.TorusGeometry(w, .0055, 6, 20, Math.PI), st, x, -.091, 0); b.rotation.y = Math.PI / 2; b.scale.set(1, sy, 1); ankle.add(b); }
      const ak = mesh(new THREE.TorusGeometry(.038, .004, 5, 20), st, -.005, -.03, 0); ak.rotation.x = Math.PI / 2; ankle.add(ak);
    }
    legs.push({ hip: L.b0, knee: L.b1, ankle });
  }
  // ręce: skóra z jednej bryły zginana w łokciu + rękawy zależne od stroju
  const arms = [];
  const ARM = [[0, -.53], [.022, -.525], [.028, -.508], [.0295, -.49], [.031, -.465], [.0345, -.425], [.0395, -.375], [.0425, -.335], [.0418, -.302], [.039, -.272], [.0405, -.247], [.044, -.205], [.046, -.165], [.0455, -.13], [.0485, -.095], [.0535, -.05], [.0548, -.012], [.051, .018], [.042, .04], [.026, .053], [0, .057]].map(([r, y]) => [r * (1 - .06 * sstep(-.47, -.4, y)), y]); // smuklejsza ręka, nadgarstek bez zmian
  for (const s of [-1, 1]) {
    const L = armLimb(ARM, -.272, .045, skinM, 26, s);
    L.mesh.position.set(0, 1.366, s * .158); body.add(L.mesh);
    { const P = L.mesh.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setZ(i, P.getZ(i) * (1 - .32 * sstep(-.4, -.515, y))); P.setX(i, P.getX(i) * (1 - .06 * sstep(-.4, -.515, y))); } L.mesh.geometry.computeVertexNormals(); } // płaski nadgarstek
    const off = (d, y0) => ARM.filter(([r, y]) => y >= y0 && r > 0).map(([r, y]) => [r + d, y]).concat([[0, .057 + d]]);
    const sleeveUV = g => { const U = g.attributes.uv, Pp = g.attributes.position; for (let i = 0; i < U.count; i++) U.setY(i, (Pp.getY(i) + 1.366 - .8) / .7); };
    if (O.top === 'tee') armLayer(L, [[.06, -.15], ...off(.0105, -.135)], -.272, .045, topM, s, 26, sleeveUV);
    else if (O.top === 'puff') armLayer(L, [[.052, -.1], [.062, -.09], [.074, -.055], [.077, -.01], [.066, .03], [.042, .055], [0, .066]], -.272, .045, topM, s, 26, sleeveUV);
    else if (O.top === 'long' || O.top === 'jacket') { const k = O.top === 'jacket' ? .019 : .006; armLayer(L, [[.0345 + k, -.49], ...off(.006 + k, -.475)], -.272, .045, topM, s, 24); }
    const hand = buildHand(s, skinM, mesh, M); hand.position.y = -.236; L.b1.add(hand);
    arms.push({ sh: L.b0, el: L.b1, half: L.half, hand, s });
  }

  // głowa
  const neck = new THREE.Group(); neck.position.set(0, 1.5, 0); body.add(neck);
  const head = new THREE.Group(); head.position.set(.012, .105, 0); neck.add(head);
  const fullHead = useScan && !!SCAN.head;
  if (fullHead) {
    const at = new THREE.Texture(SCAN.head.img); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 8; at.needsUpdate = true;
    const ov = new THREE.CanvasTexture(scanOverlay()); ov.anisotropy = 8;
    const hm = new THREE.MeshStandardMaterial({ map: at, roughness: .78, side: THREE.DoubleSide }); disp.push(hm); disp.push({ dispose: () => { at.dispose(); ov.dispose(); } });
    hm.onBeforeCompile = sh => { sh.uniforms.faceMap = { value: ov };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHeadP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeadP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHeadP;\nuniform sampler2D faceMap;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 hd = normalize(vHeadP); vec2 fuv = vec2(.5 - atan(hd.z, hd.x) / 6.2831853, .5 + asin(clamp(hd.y, -1., 1.)) / 3.1415926);
          vec4 fc = texture2D(faceMap, fuv); diffuseColor.rgb = mix(diffuseColor.rgb, pow(fc.rgb, vec3(2.2)), fc.a);`); };
    head.add(mesh(scanHeadGeo(), hm));
    if (SCAN.head.cap) { // zamknięty tył głowy i czubek: skan nie objął tyłu, więc czapa z włosów wypełnia dziurę
      const ct = new THREE.Texture(SCAN.head.cap.img); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8; ct.needsUpdate = true;
      const cm = new THREE.MeshStandardMaterial({ map: ct, roughness: .85 }); disp.push(cm); disp.push({ dispose: () => ct.dispose() });
      head.add(mesh(scanHeadGeo(SCAN.head.cap.buf), cm)); }
    head.scale.setScalar(HEAD_K); head.position.y += .012;
  } else {
    const g = useScan ? new THREE.SphereGeometry(1, 220, 150) : new THREE.SphereGeometry(1, 72, 54), P = g.attributes.position, d = new V();
    for (let i = 0; i < P.count; i++) { d.set(P.getX(i), P.getY(i), P.getZ(i)); const p = sculpt(d);
      if (useScan) { const [r, w] = scanSample(Math.atan2(d.z, d.x), Math.asin(Math.max(-1, Math.min(1, d.y)))); if (w > 0 && r > 0) p.lerp(d.clone().multiplyScalar(r), w); }
      P.setXYZ(i, p.x, p.y, p.z); }
    g.computeVertexNormals(); head.add(mesh(g, faceM));
  }
  // uszy
  if (!useScan) for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(1, 12, 10), skinM, -.008, .0, s * .088); e.scale.set(.018, .028, .01); e.rotation.x = s * .25; head.add(e); }
  // oczy z powiekami i rzęsami
  const lids = [], re = .0178;
  if (!useScan) for (const s of [-1, 1]) {
    const a = s * .365, d = dirEA(.12, a), S = sculpt(d), n = nrm(S);
    const eg = new THREE.Group(); eg.position.copy(S).addScaledVector(n, -re * .62); eg.rotation.y = -a * .85; head.add(eg);
    const ball = mesh(new THREE.SphereGeometry(re, 24, 16), eyeM); ball.rotation.y = a * .85 - s * .05; ball.castShadow = false; eg.add(ball);
    const rl = re * 1.13;
    const up = new THREE.Group(); eg.add(up);
    const ul = mesh(new THREE.SphereGeometry(rl, 24, 10, 0, Math.PI * 2, 0, .95), skinM); ul.material = skinM; ul.castShadow = false; up.add(ul);
    const lw = new THREE.Group(); lw.position.y = Math.cos(.95) * rl; up.add(lw);
    const lash = mesh(new THREE.TorusGeometry(Math.sin(.95) * rl, .0017, 5, 20, Math.PI * .95), lashM); lash.rotation.set(-Math.PI / 2, 0, -Math.PI * .475); lash.castShadow = false; lw.add(lash);
    for (let i = 0; i < 4; i++) { const an = (i / 3 - .5) * 1.2 + s * .0, fl = mesh(new THREE.CylinderGeometry(.0006, .0012, .006, 4), lashM, Math.cos(an) * Math.sin(.95) * rl, .002, Math.sin(an) * Math.sin(.95) * rl); fl.rotation.z = -.9; fl.castShadow = false; lw.add(fl); }
    up.rotation.z = -.25;
    const lo = mesh(new THREE.SphereGeometry(rl * .98, 24, 8, 0, Math.PI * 2, Math.PI - 1.0, 1.0), skinM); lo.rotation.z = .22; lo.castShadow = false; eg.add(lo);
    lids.push(up);
  }
  if (O.ranger) { // kapelusz leśniczego: szerokie rondo, główka z wgnieceniami, ciemna wstążka
    const fm = M({ color: '#a07c46', roughness: .85 }), hg = new THREE.Group(); hg.position.set(-.008, .07, 0); hg.rotation.z = .1; head.add(hg);
    const brim = mesh(new THREE.CylinderGeometry(.215, .215, .012, 40), fm); brim.scale.set(1.05, 1, 1); hg.add(brim);
    const cg = new THREE.CylinderGeometry(.085, .118, .1, 28, 3); { const P = cg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)); if (y > .02) { const k = 1 - .12 * Math.max(0, Math.cos(a * 4)) * (y / .05); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } } cg.computeVertexNormals(); }
    hg.add(mesh(cg, fm, 0, .056, 0)); const top = mesh(new THREE.SphereGeometry(.085, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), fm, 0, .104, 0); top.scale.y = .35; hg.add(top);
    hg.add(mesh(new THREE.CylinderGeometry(.119, .121, .022, 28, 1, true), M({ color: '#4f3a1a', roughness: .6 }), 0, .018, 0));
  }
  if (O.laurel) { // złoty wieniec laurowy
    const lg = M({ color: '#d9a520', metalness: .6, roughness: .35 }), wr = new THREE.Group(); wr.position.set(-.012, .05, 0); wr.rotation.z = .12; if (fullHead) wr.scale.set(.86, .86, .88); head.add(wr);
    const ring = mesh(new THREE.TorusGeometry(.112, .006, 6, 32), lg); ring.rotation.x = Math.PI / 2; ring.scale.set(1.08, 1, 1); wr.add(ring);
    for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .35) continue; const l = mesh(new THREE.SphereGeometry(.016, 6, 5), lg, Math.cos(a) * .121, .006 * (k % 2 ? 1 : -1), Math.sin(a) * .112); l.scale.set(.45, .3, 1.1); l.rotation.y = -a + (k % 2 ? .5 : -.5); wr.add(l); }
  }
  // włosy + spinka
  if (!fullHead) { const hair = mesh(buildHair(low), hairM); head.add(hair); }
  if (!fullHead) { const p = sculpt(dirEA(.78, .5)); p.multiplyScalar(1.09); const clip = mesh(new THREE.CapsuleGeometry(.0055, .034, 4, 8), M({ color: '#f2e6d8', roughness: .35 }), p.x, p.y, p.z); clip.rotation.set(.5, 0, Math.PI / 2 - .3); clip.rotation.order = 'YXZ'; head.add(clip); }

  f.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; } });

  // --- animacja ---
  let blinkT = 2 + Math.random() * 3, blink = 0, lookT = 0, look = 0, lookTo = 0, time = 0, waveT = 0, waveD = 1;
  // machanie prawą ręką (prawa strona postaci patrzącej w +x to +z, czyli s = 1)
  function wave(d = 2.6) { waveD = Math.max(1, d); waveT = waveD; }
  // --- tańce: każda funkcja dostaje czas t [s] i zwraca pozę ---
  // ręka: ax = odwiedzenie w bok, fz = uniesienie w przód, ty = skręt ramienia, el = zgięcie łokcia
  // noga: h = biodro w przód, k = kolano (ujemne = zgięte), ax = w bok, an = stopa (ujemne = na palcach)
  const sm = x => x * x * (3 - 2 * x), sq = (x, e = 6) => Math.tanh(Math.sin(x) * e) / Math.tanh(e), PI = Math.PI;
  const R = (ax = .09, fz = 0, ty = 0, el = .2) => ({ ax, fz, ty, el }), Lg = (h = 0, k = 0, ax = 0, an = 0) => ({ h, k, ax, an });
  const DANCES = [
    { n: 'Disco', bpm: 116, f: b => { const up = sm(.5 + .5 * sq(b * PI / 2)), bo = Math.abs(Math.sin(b * PI)); // wskazywanie w górę i w dół jak w latach 70.
      return { arms: [R(.5, -.2, 0, 1.3), R(.25 + up * 2.0, .5 - up * .2, 0, .1)], legs: [Lg(.12 + bo * .1, -.25 * bo, .06), Lg(.05, -.08 * bo, .1)], rx: Math.sin(b * PI) * .05, ry: .15 + up * -.1, nz: bo * .08, nx: Math.sin(b * PI) * .08 }; } },
    { n: 'Kaczuchy', bpm: 124, f: b => { const ph = Math.floor(b / 4) % 4, q = b * PI * 2;
      if (ph === 0) { const o = Math.sin(q) * .12; return { arms: [R(.05, 1.35 + o, 0, .15), R(.05, 1.35 - o, 0, .15)], legs: [Lg(.05, -.1), Lg(.05, -.1)], nz: o * .5 }; } // dzióbki
      if (ph === 1) { const fl = .5 + .5 * Math.sin(q); return { arms: [R(.35 + fl * .75, .15, 0, 2.5), R(.35 + fl * .75, .15, 0, 2.5)], legs: [Lg(.08, -.15), Lg(.08, -.15)], nz: fl * .05 }; } // skrzydełka
      if (ph === 2) { const w = Math.sin(q); return { arms: [R(.4, .6, 1.2, 2.2), R(.4, .6, 1.2, 2.2)], legs: [Lg(.55, -1.0, .12), Lg(.55, -1.0, .12)], rx: w * .12, ry: w * .1 }; } // kuper w dół
      const c = sm(.5 + .5 * Math.sin(q)); return { arms: [R(.35 - c * .5, 1.25, 0, .25), R(.35 - c * .5, 1.25, 0, .25)], legs: [Lg(.05, -.1), Lg(.05, -.1)], nz: c * .06 }; } }, // klaskanie
    { n: 'Twist', bpm: 132, f: b => { const w = Math.sin(b * PI), d = .5 + .2 * Math.sin(b * PI / 4);
      return { arms: [R(.35, .3 + w * .5, 0, 1.5), R(.35, .3 - w * .5, 0, 1.5)], legs: [Lg(d, -d * 1.6, .05, -.1), Lg(d - .1, -d * 1.4, .05, -.1)], ry: w * .4, rx: w * .04, nz: .05 }; } },
    { n: 'Pajacyki', bpm: 110, f: b => { const o = sm(.5 - .5 * Math.cos(b * PI)), j = Math.abs(Math.sin(b * PI));
      return { arms: [R(.1 + o * 2.65, .1, 0, .15), R(.1 + o * 2.65, .1, 0, .15)], legs: [Lg(.06, -.12 * (1 - j), .03 + o * .22, -.3 * j), Lg(.06, -.12 * (1 - j), .03 + o * .22, -.3 * j)], y: j * .1 - .015 }; } },
    { n: 'Robot', bpm: 100, f: b => { const st = Math.floor(b) % 8, P = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, -1], [0, 0]][st], fr = b % 1, e = fr < .2 ? sm(fr / .2) : 1, P0 = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, -1], [0, 0]][(st + 7) % 8], a = P0[0] + (P[0] - P0[0]) * e, c = P0[1] + (P[1] - P0[1]) * e;
      return { arms: [R(.25, .1 + c * .9, 0, 1.57 - c * .5), R(.25, .1 + a * .9, 0, 1.57 - a * .5)], legs: [Lg(.03, -.06), Lg(.03, -.06)], ry: a * .3, nx: c * .25, nz: -a * .1 }; } },
    { n: 'Balet', bpm: 90, f: b => { const ph = b % 8, spin = ph < 4 ? sm(ph / 4) : 1, ar = ph < 4 ? 1 : sm(Math.min(1, (8 - ph) / 1.2));
      return { arms: [R(.3 + ar * 2.25, .25, 0, .7), R(.3 + ar * 2.25, .25, 0, .7)], legs: ph < 4 ? [Lg(.02, -.02, 0, -.55), Lg(.25, -.9, .2, -.55)] : [Lg(.02, 0, 0, -.2), Lg(-.55 * (1 - ar) - .15, -.05, .05, -.4)], spin: spin * PI * 2 * 2, y: ph < 4 ? .05 : .02, nz: ph < 4 ? -.05 : -.15 }; } }
  ];
  let danceK = -1, danceT = 0, danceW = 0, spinY = 0;
  function dance(k) { danceK = ((k % DANCES.length) + DANCES.length) % DANCES.length; danceT = 0; return DANCES[danceK].n; }
  function stopDance() { danceK = -1; }
  const A_ = .41, B_ = .36, lift = (h, k) => (A_ + B_) - (A_ * Math.cos(h) + B_ * Math.cos(h + k));
  function update(dt, walking, ph) {
    time += dt;
    const w = walking ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const p = ph + i * Math.PI, L = legs[i];
      L.hip.rotation.z = w * Math.sin(p) * .42;
      L.knee.rotation.z = -w * (Math.max(0, Math.sin(p - 1.3)) * .8 + .05);
      L.ankle.rotation.z = w * Math.max(0, -Math.sin(p)) * .2;
      const A = arms[i]; const sw = w ? -Math.sin(p) * .35 : Math.sin(time * 1.1 + i) * .02;
      A.sh.rotation.z = sw; A.sh.rotation.x = -A.s * .09; A.sh.rotation.y = 0; A.el.rotation.z = .2 + (w ? Math.max(0, Math.sin(-p)) * .35 : .03);
      if (A.s === 1 && waveT > 0) {
        const r = Math.min(1, waveT / .4, (waveD - waveT) / .4), k = r * r * (3 - 2 * r), lp = (a, b) => a + (b - a) * k;
        A.sh.rotation.x = lp(A.sh.rotation.x, -.12); A.sh.rotation.y = lp(0, -1.2); A.sh.rotation.z = lp(sw, 1.32);
        A.el.rotation.z = lp(A.el.rotation.z, 1.5 + Math.sin((waveD - waveT) * 11) * .38);
      }
    }
    if (waveT > 0) waveT = Math.max(0, waveT - dt);
    body.position.y = w ? Math.abs(Math.cos(ph)) * .025 - .01 : 0;
    body.rotation.y = w ? Math.sin(ph) * .05 : 0;
    lookT -= dt; if (lookT < 0) { lookT = 2 + Math.random() * 4; lookTo = (Math.random() - .5) * (w ? .3 : .9); }
    look += (lookTo - look) * Math.min(1, dt * 2.5); neck.rotation.y = look; neck.rotation.z = w ? -.04 : Math.sin(time * .7) * .03;
    // taniec nakładany na zwykłą pozę z płynnym wejściem i wyjściem
    danceW = Math.max(0, Math.min(1, danceW + (danceK >= 0 ? dt : -dt) * 2.5));
    if (danceK >= 0) danceT += dt;
    if (danceW > 0) {
      const D = DANCES[Math.max(0, danceK)], P = D.f(danceT * D.bpm / 60), k = sm(danceW), lp = (o, key, v) => { o[key] += (v - o[key]) * k; };
      for (let i = 0; i < 2; i++) { const s2 = i ? 1 : -1, A = arms[i], a = P.arms[i], L = legs[i], l = P.legs[i];
        lp(A.sh.rotation, 'x', -s2 * a.ax); lp(A.sh.rotation, 'y', -s2 * a.ty); lp(A.sh.rotation, 'z', a.fz); lp(A.el.rotation, 'z', a.el);
        lp(L.hip.rotation, 'x', -s2 * l.ax); lp(L.hip.rotation, 'z', l.h); lp(L.knee.rotation, 'z', l.k); lp(L.ankle.rotation, 'z', -(l.h + l.k) + l.an); }
      const drop = Math.min(lift(P.legs[0].h, P.legs[0].k) * Math.cos(P.legs[0].ax), lift(P.legs[1].h, P.legs[1].k) * Math.cos(P.legs[1].ax));
      lp(body.position, 'y', (P.y || 0) - drop - (A_ + B_) * (1 - Math.cos(Math.max(P.legs[0].ax, P.legs[1].ax))) * .5);
      lp(body.rotation, 'y', P.ry || 0); lp(body.rotation, 'x', P.rx || 0); lp(neck.rotation, 'z', P.nz || 0); lp(neck.rotation, 'x', P.nx || 0);
      if (danceK >= 0) spinY = P.spin || 0; f.rotation.y = spinY * k;
    } else { body.rotation.x = 0; neck.rotation.x = 0; for (const L of legs) L.hip.rotation.x = 0; f.rotation.y = 0; spinY = 0; }
    const br = Math.sin(time * 1.6) * .5 + .5; body.children[0].scale.x = 1 + br * .004;
    for (const A of arms) A.half.quaternion.slerpQuaternions(QI, A.sh.quaternion, .5);
    // mruganie
    blinkT -= dt; if (blinkT < 0) { blink = 1; blinkT = 2.5 + Math.random() * 4; }
    if (blink > 0) blink = Math.max(0, blink - dt * 7);
    const cl = Math.sin(blink * Math.PI); lids.forEach(l => l.rotation.z = -.25 - cl * 1.0);
  }
  update(0, false, 0);
  function dispose() { disp.forEach(m => { m.map?.dispose(); m.dispose(); }); }
  return { group: f, head, update, wave, dance, stopDance, DANCES: DANCES.map(d => d.n), get dancing() { return danceK >= 0; }, get waving() { return waveT > 0; }, dispose, hands: arms.map(a => a.hand), feet: legs.map(l => l.ankle) };
}
