// Farmerka w stylu "Sims": rzeźbiona głowa z malowaną twarzą (piegi, usta, brwi),
// oczy z powiekami i rzęsami (mrugają), długie rude falowane włosy z pojedynczych pasm,
// ciało z gładkich brył obrotowych, ogrodniczki, kalosze i animacja chodu/oddechu.
// Postać jest narysowana od zera — nie używa żadnych zdjęć.
import * as THREE from '../../lib/three/three.module.min.js';
import * as TX from './tex.js?v=20261206a';

const V = THREE.Vector3;
const SKIN = '#f4c0ac', HAIR = ['#b85d2c', '#cf7840', '#a24e24', '#dc8a4e', '#9a4520'];
const RX = .104, RY = .122, RZ = .092; // półosie głowy (x = przód, z = bok)

const gauss = (a, b, ca, cb, sa, sb) => Math.exp(-(((a - ca) / sa) ** 2) - (((b - cb) / sb) ** 2));
function sculpt(d) {
  const x = d.x, y = d.y, z = d.z, az = Math.abs(z), fx = Math.max(0, x), sz = Math.sign(z);
  let px = x * RX, py = y * RY, pz = z * RZ;
  if (y > .2) pz *= 1 - .07 * (y - .2);                       // węższe skronie
  if (y < 0) { const t = -y; pz *= 1 - .2 * t * t - .07 * t; px *= 1 - (x < 0 ? .28 * t * t : .04 * t * t); py *= 1 - .09 * t; } // zaokrąglona żuchwa
  if (x < 0) px *= 1.08;                                       // pełna potylica
  px += .013 * gauss(y, z, -.42, 0, .3, .45) * fx;              // lekko wysunięta dolna część twarzy
  px += .016 * gauss(y, z, -.15, 0, .09, .075) * fx;            // czubek nosa
  px += .008 * gauss(y, z, -.03, 0, .15, .05) * fx;            // grzbiet nosa
  px += .006 * (gauss(y, z, -.2, .085, .05, .04) + gauss(y, z, -.2, -.085, .05, .04)) * fx; // skrzydełka nosa
  px -= .013 * gauss(y, az, .1, .36, .08, .13) * fx;           // oczodoły
  px += .007 * gauss(y, az, .3, .36, .05, .2) * fx;            // łuk brwiowy
  px += .008 * gauss(y, az, -.18, .52, .12, .13) * fx; pz += .005 * sz * gauss(y, az, -.2, .62, .16, .15); // policzki
  px += .008 * gauss(y, z, -.37, 0, .04, .17) * fx;            // górna warga
  px += .009 * gauss(y, z, -.46, 0, .045, .15) * fx;           // dolna warga
  px -= .004 * gauss(y, z, -.54, 0, .04, .15) * fx;            // bruzda pod wargą
  px += .012 * gauss(y, z, -.74, 0, .1, .22) * fx;               // broda
  return new V(px, py, pz);
}
const dirEA = (e, a) => new V(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
const nrm = p => new V(p.x / (RX * RX), p.y / (RY * RY), p.z / (RZ * RZ)).normalize();

// --- tekstura twarzy (mapowanie sferyczne: α = azymut od przodu, e = wysokość) ---
function faceTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const X = a => (.5 - a / (2 * Math.PI)) * W, Y = e => (.5 - e / Math.PI) * H, R = (a, b) => a + Math.random() * (b - a);
  g.fillStyle = SKIN; g.fillRect(0, 0, W, H);
  // delikatne zróżnicowanie skóry
  for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,240,230,.05)' : 'rgba(200,120,100,.04)'; g.beginPath(); g.arc(R(0, W), R(0, H), R(2, 10), 0, 7); g.fill(); }
  // rumieńce
  for (const s of [-1, 1]) { const gr = g.createRadialGradient(X(s * .55), Y(-.15), 0, X(s * .55), Y(-.15), 30); gr.addColorStop(0, 'rgba(235,130,120,.32)'); gr.addColorStop(1, 'rgba(235,130,120,0)'); g.fillStyle = gr; g.fillRect(X(s * .55) - 32, Y(-.15) - 32, 64, 64); }
  // cień powiek i kreska rzęs wokół oka
  for (const s of [-1, 1]) {
    const cx = X(s * .39), cy = Y(.12);
    const gr = g.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, 34); gr.addColorStop(0, 'rgba(170,110,100,.28)'); gr.addColorStop(1, 'rgba(170,110,100,0)'); g.fillStyle = gr; g.fillRect(cx - 36, cy - 40, 72, 72);
  }
  // brwi: łagodny łuk, cieńsze na końcach
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) {
    const t = i / 25, a = s * (.16 + t * .46), e = .3 + Math.sin(t * Math.PI * .85) * .045 - t * .01, w = 5.2 * (1 - t * .6);
    g.fillStyle = `rgba(150,78,40,${.75 - t * .25})`; g.beginPath(); g.ellipse(X(a), Y(e), 3.4, w / 2, s * (.4 - t * .8), 0, 7); g.fill();
  }
  // nozdrza
  for (const s of [-1, 1]) { g.fillStyle = 'rgba(150,80,70,.45)'; g.beginPath(); g.ellipse(X(s * .055), Y(-.165), 3, 2, 0, 0, 7); g.fill(); }
  // usta z łukiem Kupidyna i lekkim uśmiechem
  {
    const cx = X(0), cy = Y(-.41), w = 36, up = 6;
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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
const TORSO = [[.82, .116, .088], [.84, .118, .09], [.9, .148, .102], [.97, .146, .1], [1.04, .122, .088], [1.1, .124, .09], [1.18, .138, .097], [1.25, .146, .1], [1.31, .152, .096], [1.355, .166, .088], [1.39, .174, .074], [1.415, .148, .062], [1.435, .092, .053], [1.452, .05, .046]];
function tRow(y) { for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][0]) { const a = TORSO[i - 1], b = TORSO[i], t = (y - a[0]) / (b[0] - a[0]), k = (1 - Math.cos(t * Math.PI)) / 2; return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } const l = TORSO[TORSO.length - 1]; return [l[1], l[2]]; }
function torsoPt(y, a, off = 0) {
  const [W, D] = tRow(y), c = Math.cos(a), s = Math.sin(a), e = 2 / 2.3;
  let x = D * Math.sign(c) * Math.abs(c) ** e, z = W * Math.sign(s) * Math.abs(s) ** e;
  if (c > 0) x += .022 * Math.exp(-(((y - 1.225) / .05) ** 2)) * (Math.exp(-(((z - .062) / .045) ** 2)) + Math.exp(-(((z + .062) / .045) ** 2))) * c; // biust
  if (c < 0) x -= .008 * Math.exp(-(((y - .94) / .06) ** 2)) * (-c); // pośladki
  return new V(x + off * c, y, z + off * s);
}
function torsoGeo(y0, y1, a0, a1, off, rows = 34, segs = 44) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rows; i++) { const y = y0 + (y1 - y0) * i / rows; for (let j = 0; j <= segs; j++) { const p = torsoPt(y, a0 + (a1 - a0) * j / segs, off); pos.push(p.x, p.y, p.z); uv.push(j / segs, (y - .8) / .7); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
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

export function makeFarmer(opt = {}) {
  const low = !!opt.low;
  const disp = [];
  const M = (o) => { const m = new THREE.MeshStandardMaterial(o); disp.push(m); return m; };
  const skinM = new THREE.MeshPhysicalMaterial({ color: SKIN, roughness: .55, sheen: .35, sheenColor: new THREE.Color('#ff9a7a'), sheenRoughness: .5 }); disp.push(skinM);
  const faceM = new THREE.MeshPhysicalMaterial({ map: faceTexture(), roughness: .55, sheen: .35, sheenColor: new THREE.Color('#ff9a7a'), sheenRoughness: .5 }); disp.push(faceM);
  const shirtM = M({ map: stripeTexture(), roughness: .85, side: THREE.DoubleSide });
  const dn = TX.denim(); const denimM = M({ map: dn.map, normalMap: dn.normalMap, roughness: .9 });
  const bootM = M({ color: '#6d4022', roughness: .45 }), soleM = M({ color: '#3a2618', roughness: .8 }), goldM = M({ color: '#e5c15a', roughness: .3, metalness: .8 });
  const hairM = new THREE.MeshPhysicalMaterial({ map: hairTexture(), vertexColors: true, roughness: .42, sheen: .5, sheenColor: new THREE.Color('#ffb070'), sheenRoughness: .35 }); disp.push(hairM);
  const eyeM = M({ map: eyeTexture(), roughness: .08 }), lashM = M({ color: '#2a1810', roughness: .7 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  const lathe = (pts, m, seg = 28, ps = 0, pl = Math.PI * 2) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, ps, pl), m);

  const f = new THREE.Group(); f.userData.label = 'Farmerka';
  const body = new THREE.Group(); f.add(body);
  // tułów z jednej gładkiej bryły: biodra, talia, biust, barki i mięśnie czworoboczne
  const torso = mesh(torsoGeo(.84, 1.452, 0, Math.PI * 2, 0), shirtM); body.add(torso);
  const pants = mesh(torsoGeo(.82, 1.075, 0, Math.PI * 2, .008, 14), denimM); body.add(pants);
  const bib = mesh(torsoGeo(1.05, 1.31, -.82, .82, .011, 14, 20), M({ map: dn.map, normalMap: dn.normalMap, roughness: .9, side: THREE.DoubleSide })); body.add(bib);
  { const pk = torsoPt(1.2, 0, .016); const pocket = mesh(new THREE.BoxGeometry(.008, .065, .085), denimM, pk.x, pk.y, 0); body.add(pocket); }
  for (const s of [-1, 1]) { // szelki przez barki, krzyżują się na plecach
    const P = (y, a, o = .016) => torsoPt(y, s * a, o);
    const c = new THREE.CatmullRomCurve3([P(1.305, .62), P(1.375, .8), P(1.43, 1.1, .02), P(1.43, 2.05, .02), P(1.37, 2.4), P(1.24, 2.75), P(1.08, 3.4)]);
    body.add(mesh(new THREE.TubeGeometry(c, 30, .011, 5, false), denimM));
    const bp = P(1.298, .62, .02), bt = mesh(new THREE.CylinderGeometry(.012, .012, .006, 12), goldM, bp.x, bp.y, bp.z); bt.rotation.z = Math.PI / 2; bt.rotation.x = -s * .5; body.add(bt);
  }
  { const nk = lathe([[0, 1.395], [.056, 1.4], [.05, 1.44], [.045, 1.49], [.043, 1.53], [0, 1.545]], skinM, 22); nk.scale.x = .92; nk.position.x = .006; body.add(nk); } // szyja
  const chest = torso;

  // nogi: jedna gładka nogawka zginana w kolanie (skinning), kalosze
  const legs = [];
  for (const s of [-1, 1]) {
    const L = limb([[0, -.775], [.058, -.772], [.064, -.75], [.06, -.72], [.053, -.66], [.052, -.58], [.057, -.48], [.06, -.41], [.066, -.33], [.074, -.18], [.08, -.06], [.079, .02], [0, .03]], -.41, .055, denimM, 20);
    L.mesh.position.set(0, .87, s * .078); body.add(L.mesh);
    const ankle = new THREE.Group(); ankle.position.y = -.36; L.b1.add(ankle);
    ankle.add(lathe([[0, -.02], [.052, -.02], [.05, .02], [.047, .1], [.044, .13], [0, .132]], bootM, 18));
    const foot = mesh(new THREE.SphereGeometry(1, 20, 12), bootM, .05, -.045, 0); foot.scale.set(.13, .055, .056); ankle.add(foot);
    ankle.add(mesh(new THREE.BoxGeometry(.25, .025, .1), soleM, .045, -.085, 0));
    legs.push({ hip: L.b0, knee: L.b1, ankle });
  }
  // ręce: rękaw z bufką na barku, ręka z jednej bryły zginana w łokciu (bez widocznych przegubów)
  const arms = [];
  for (const s of [-1, 1]) {
    const L = limb([[0, -.512], [.027, -.506], [.031, -.475], [.035, -.4], [.039, -.32], [.037, -.272], [.04, -.24], [.045, -.17], [.048, -.08], [.048, .0], [.03, .045], [0, .05]], -.272, .045, skinM, 18);
    L.mesh.position.set(0, 1.372, s * .168); body.add(L.mesh);
    const sl = new THREE.LatheGeometry([[.058, -.145], [.061, -.1], [.064, -.03], [.063, .01], [.054, .038], [.034, .056], [0, .062]].map(([r, y]) => new THREE.Vector2(r, y)), 22);
    { const U = sl.attributes.uv, Pp = sl.attributes.position; for (let i = 0; i < U.count; i++) U.setY(i, (Pp.getY(i) + 1.372 - .8) / .7); }
    const sleeve = mesh(sl, shirtM); L.b0.add(sleeve);
    const hand = new THREE.Group(); hand.position.y = -.234; L.b1.add(hand);
    const palm = mesh(new THREE.SphereGeometry(1, 18, 14), skinM, 0, -.044, 0); palm.scale.set(.037, .05, .021); hand.add(palm);
    const wr = mesh(new THREE.SphereGeometry(1, 14, 10), skinM, 0, -.004, 0); wr.scale.set(.03, .03, .025); hand.add(wr);
    for (let i = 0; i < 4; i++) { const fg = mesh(new THREE.CapsuleGeometry(.0075, .036 - Math.abs(i - 1.2) * .004, 3, 8), skinM, .024 - i * .016, -.098 + Math.abs(i - 1.5) * .006, -s * .004); fg.rotation.z = .15; hand.add(fg); }
    const th = mesh(new THREE.CapsuleGeometry(.0085, .028, 3, 8), skinM, .03, -.056, -s * .014); th.rotation.z = .38; th.rotation.x = s * .2; hand.add(th);
    arms.push({ sh: L.b0, el: L.b1, hand, s });
  }

  // głowa
  const neck = new THREE.Group(); neck.position.set(0, 1.5, 0); body.add(neck);
  const head = new THREE.Group(); head.position.set(.012, .105, 0); neck.add(head);
  {
    const g = new THREE.SphereGeometry(1, 72, 54), P = g.attributes.position, d = new V();
    for (let i = 0; i < P.count; i++) { d.set(P.getX(i), P.getY(i), P.getZ(i)); const p = sculpt(d); P.setXYZ(i, p.x, p.y, p.z); }
    g.computeVertexNormals(); head.add(mesh(g, faceM));
  }
  // uszy
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(1, 12, 10), skinM, -.008, .0, s * .088); e.scale.set(.018, .028, .01); e.rotation.x = s * .25; head.add(e); }
  // oczy z powiekami i rzęsami
  const lids = [], re = .0165;
  for (const s of [-1, 1]) {
    const a = s * .39, d = dirEA(.12, a), S = sculpt(d), n = nrm(S);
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
  // włosy + spinka
  const hair = mesh(buildHair(low), hairM); head.add(hair);
  { const p = sculpt(dirEA(.78, .5)); p.multiplyScalar(1.09); const clip = mesh(new THREE.CapsuleGeometry(.0055, .034, 4, 8), M({ color: '#f2e6d8', roughness: .35 }), p.x, p.y, p.z); clip.rotation.set(.5, 0, Math.PI / 2 - .3); clip.rotation.order = 'YXZ'; head.add(clip); }

  f.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; } });

  // --- animacja ---
  let blinkT = 2 + Math.random() * 3, blink = 0, lookT = 0, look = 0, lookTo = 0, time = 0;
  function update(dt, walking, ph) {
    time += dt;
    const w = walking ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const p = ph + i * Math.PI, L = legs[i];
      L.hip.rotation.z = w * Math.sin(p) * .42;
      L.knee.rotation.z = -w * (Math.max(0, Math.sin(p - 1.3)) * .8 + .05);
      L.ankle.rotation.z = w * Math.max(0, -Math.sin(p)) * .2;
      const A = arms[i]; const sw = w ? -Math.sin(p) * .35 : Math.sin(time * 1.1 + i) * .02;
      A.sh.rotation.z = sw; A.sh.rotation.x = -A.s * .09; A.el.rotation.z = .2 + (w ? Math.max(0, Math.sin(-p)) * .35 : .03);
    }
    body.position.y = w ? Math.abs(Math.cos(ph)) * .025 - .01 : 0;
    body.rotation.y = w ? Math.sin(ph) * .05 : 0;
    const br = Math.sin(time * 1.6) * .5 + .5; torso.scale.x = 1 + br * .02;
    // rozglądanie się i mruganie
    lookT -= dt; if (lookT < 0) { lookT = 2 + Math.random() * 4; lookTo = (Math.random() - .5) * (w ? .3 : .9); }
    look += (lookTo - look) * Math.min(1, dt * 2.5); neck.rotation.y = look; neck.rotation.z = w ? -.04 : Math.sin(time * .7) * .03;
    blinkT -= dt; if (blinkT < 0) { blink = 1; blinkT = 2.5 + Math.random() * 4; }
    if (blink > 0) blink = Math.max(0, blink - dt * 7);
    const cl = Math.sin(blink * Math.PI); lids.forEach(l => l.rotation.z = -.25 - cl * 1.0);
  }
  update(0, false, 0);
  function dispose() { disp.forEach(m => { m.map?.dispose(); m.dispose(); }); }
  return { group: f, head, update, dispose };
}
