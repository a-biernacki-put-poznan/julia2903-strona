// Proceduralne tekstury farmy 3D: kolor + mapa normalnych liczona z mapy wysokości.
// Wszystko rysowane na canvasie, bez plików z zewnątrz.
import * as THREE from '../../lib/three/three.module.min.js';

const R = (a, b) => a + Math.random() * (b - a);
const cv = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
const cache = new Map();

function normalFrom(hc, k = 2) {
  const s = hc.width, src = hc.getContext('2d').getImageData(0, 0, s, s).data, out = cv(s), ctx = out.getContext('2d'), img = ctx.createImageData(s, s), d = img.data;
  const H = (x, y) => src[(((y + s) % s) * s + ((x + s) % s)) * 4] / 255;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
    d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return out;
}
function pack(col, hc, k, rep = 1) {
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace;
  const nm = new THREE.CanvasTexture(normalFrom(hc, k));
  for (const t of [map, nm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(rep, rep); }
  return { map, normalMap: nm };
}
// miękki szum: wiele półprzezroczystych plamek w kilku skalach (bezszwowo, z zawijaniem)
function blots(c, s, n, r0, r1, cols, a0 = .08, a1 = .3) {
  for (let i = 0; i < n; i++) {
    const x = R(0, s), y = R(0, s), r = R(r0, r1); c.globalAlpha = R(a0, a1); c.fillStyle = cols[i % cols.length];
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { if (x + ox + r < 0 || x + ox - r > s || y + oy + r < 0 || y + oy - r > s) continue; c.beginPath(); c.arc(x + ox, y + oy, r, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
}
function two(s) { const a = cv(s), b = cv(s); return [a, a.getContext('2d'), b, b.getContext('2d')]; }
const once = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };
export function disposeAll() { cache.forEach(v => { v.map?.dispose(); v.normalMap?.dispose(); }); cache.clear(); }

export const grass = (snow, night) => once('grass' + snow + night, () => {
  const s = 512, [a, c, b, h] = two(s);
  c.fillStyle = snow ? (night ? '#9aa8b4' : '#eef3f6') : night ? '#4f8240' : '#6aa83c'; c.fillRect(0, 0, s, s);
  h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
  const cols = snow ? ['#ffffff', '#dfe8ee', '#cfdbe4'] : night ? ['#3f6a33', '#5a8a44', '#46733a'] : ['#86c24f', '#5d9a30', '#9bd060', '#4f8a2a', '#7fb848', '#a5c95a'];
  blots(c, s, 60, 30, 70, cols, .05, .18); blots(c, s, 900, 2, 7, cols, .1, .35);
  for (let i = 0; i < 9000; i++) { // źdźbła
    const x = R(0, s), y = R(0, s), l = R(3, 9), an = R(-.6, .6) - Math.PI / 2;
    c.strokeStyle = cols[i % cols.length]; c.globalAlpha = R(.25, .7); c.lineWidth = R(.6, 1.4);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); c.stroke();
    h.strokeStyle = `rgba(255,255,255,${R(.2, .6)})`; h.lineWidth = 1; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); h.stroke();
  }
  c.globalAlpha = 1; return pack(a, b, 2.5);
});

export const gravel = () => once('gravel', () => {
  const s = 512, [a, c, b, h] = two(s);
  c.fillStyle = '#c8ad84'; c.fillRect(0, 0, s, s); h.fillStyle = '#606060'; h.fillRect(0, 0, s, s);
  blots(c, s, 50, 20, 60, ['#b89a6c', '#d8c29a', '#a88a5c'], .06, .16);
  for (let i = 0; i < 2600; i++) {
    const x = R(0, s), y = R(0, s), r = R(1.2, 4.5), g = R(150, 230) | 0;
    c.fillStyle = `rgb(${g},${g * .9 | 0},${g * .75 | 0})`; c.globalAlpha = R(.5, 1); c.beginPath(); c.ellipse(x, y, r, r * R(.6, 1), R(0, 3), 0, 7); c.fill();
    const gr = h.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(96,96,96,0)'); h.fillStyle = gr; h.beginPath(); h.arc(x, y, r, 0, 7); h.fill();
  }
  c.globalAlpha = 1; return pack(a, b, 3);
});

export const soil = () => once('soil', () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = '#6a4a32'; c.fillRect(0, 0, s, s); h.fillStyle = '#707070'; h.fillRect(0, 0, s, s);
  blots(c, s, 500, 1.5, 5, ['#5e3a1f', '#93633a', '#4a2e18', '#a0703f'], .2, .5);
  for (let i = 0; i < 700; i++) { const x = R(0, s), y = R(0, s), r = R(1.5, 4); const gr = h.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#e0e0e0'); gr.addColorStop(1, 'rgba(112,112,112,0)'); h.fillStyle = gr; h.beginPath(); h.arc(x, y, r, 0, 7); h.fill(); }
  return pack(a, b, 3);
});

export const plaster = (base = '#f4ead6') => once('plaster' + base, () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = base; c.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
  blots(c, s, 400, 2, 9, ['#ffffff', '#e2d6bf', '#ece0c8'], .06, .2); blots(h, s, 2500, .6, 2.2, ['#ffffff', '#404040'], .1, .35);
  return pack(a, b, 1.6);
});

export const wood = (base = '#a8784a', dark = '#7a5230', plank = 64) => once('wood' + base + plank, () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = base; c.fillRect(0, 0, s, s); h.fillStyle = '#909090'; h.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += plank) {
    c.fillStyle = `rgba(${R(-20, 20) > 0 ? '255,255,255' : '0,0,0'},${R(.02, .08)})`; c.fillRect(x, 0, plank, s);
    for (let i = 0; i < 26; i++) { const xx = x + R(2, plank - 2); c.strokeStyle = dark; c.globalAlpha = R(.08, .3); c.lineWidth = R(.5, 2); c.beginPath(); c.moveTo(xx, 0); for (let y = 0; y <= s; y += 16) c.lineTo(xx + Math.sin(y * .05 + i) * 1.5, y); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = dark; c.fillRect(x, 0, 2, s); h.fillStyle = '#202020'; h.fillRect(x, 0, 2.5, s);
    for (let k = 0; k < 2; k++) { const y = R(0, s), xx = x + R(8, plank - 8); c.fillStyle = dark; c.globalAlpha = .5; c.beginPath(); c.ellipse(xx, y, 3, 6, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  }
  return pack(a, b, 2);
});

export const tiles = (base = '#b23a2a') => once('tiles' + base, () => {
  const s = 256, [a, c, b, h] = two(s), rows = 8, cols = 8, tw = s / cols, th = s / rows, bc = new THREE.Color(base);
  for (let r = 0; r < rows; r++) for (let k = -1; k < cols + 1; k++) {
    const x = k * tw + (r % 2 ? tw / 2 : 0), y = r * th, j = R(-.08, .08), cc = bc.clone().offsetHSL(R(-.01, .01), R(-.05, .05), j);
    const g = c.createLinearGradient(0, y, 0, y + th); g.addColorStop(0, '#' + cc.clone().offsetHSL(0, 0, .06).getHexString()); g.addColorStop(1, '#' + cc.clone().offsetHSL(0, 0, -.12).getHexString());
    c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + tw, y); c.lineTo(x + tw, y + th * .7); c.quadraticCurveTo(x + tw / 2, y + th * 1.15, x, y + th * .7); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.stroke();
    const hg = h.createLinearGradient(0, y, 0, y + th); hg.addColorStop(0, '#303030'); hg.addColorStop(.85, '#ffffff'); hg.addColorStop(1, '#202020');
    h.fillStyle = hg; h.beginPath(); h.moveTo(x, y); h.lineTo(x + tw, y); h.lineTo(x + tw, y + th * .7); h.quadraticCurveTo(x + tw / 2, y + th * 1.15, x, y + th * .7); h.closePath(); h.fill();
  }
  return pack(a, b, 3);
});

export const stone = (base = '#a9a9b3') => once('stone' + base, () => {
  const s = 256, [a, c, b, h] = two(s), bc = new THREE.Color(base);
  c.fillStyle = '#6a6a72'; c.fillRect(0, 0, s, s); h.fillStyle = '#000'; h.fillRect(0, 0, s, s);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
    const x = k * 64 + (r % 2 ? 32 : 0), y = r * 32; c.fillStyle = '#' + bc.clone().offsetHSL(0, 0, R(-.07, .07)).getHexString(); c.fillRect(x + 2, y + 2, 60, 28);
    h.fillStyle = '#c8c8c8'; h.fillRect(x + 2, y + 2, 60, 28);
  }
  blots(c, s, 600, 1, 4, ['#ffffff', '#55555d'], .05, .2); blots(h, s, 1500, .6, 2, ['#ffffff', '#505050'], .1, .3);
  return pack(a, b, 3);
});

export const denim = () => once('denim', () => {
  const s = 128, [a, c, b, h] = two(s);
  c.fillStyle = '#3d6aa8'; c.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
  for (let i = -s; i < s * 2; i += 3) { c.strokeStyle = i % 6 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,40,.12)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + s, s); c.stroke(); h.strokeStyle = i % 6 ? '#b0b0b0' : '#505050'; h.beginPath(); h.moveTo(i, 0); h.lineTo(i + s, s); h.stroke(); }
  blots(c, s, 200, 2, 8, ['#5c86c0', '#2f5690'], .05, .15);
  return pack(a, b, 1.2, 6);
});

export const fur = (base, spots = []) => once('fur' + base + spots, () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = base; c.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
  const bc = new THREE.Color(base);
  for (let i = 0; i < 7000; i++) { const x = R(0, s), y = R(0, s), l = R(2, 6), an = R(1.2, 1.9); const cc = bc.clone().offsetHSL(0, 0, R(-.08, .06));
    c.strokeStyle = '#' + cc.getHexString(); c.globalAlpha = R(.3, .8); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); c.stroke();
    h.strokeStyle = `rgba(${R(0, 1) > .5 ? 255 : 0},${R(0, 1) > .5 ? 255 : 0},0,.25)`; h.strokeStyle = R(0, 1) > .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)'; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); h.stroke(); }
  c.globalAlpha = 1; return pack(a, b, 1.5, 3);
});

export const wool = () => once('wool', () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = '#f2ece0'; c.fillRect(0, 0, s, s); h.fillStyle = '#404040'; h.fillRect(0, 0, s, s);
  for (let i = 0; i < 1400; i++) { const x = R(0, s), y = R(0, s), r = R(3, 7);
    for (const [cx, cy] of [[x, y], [x - s, y], [x + s, y], [x, y - s], [x, y + s]]) {
      const g = c.createRadialGradient(cx - r * .3, cy - r * .3, 0, cx, cy, r); g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#d9cfbd'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      const hg = h.createRadialGradient(cx, cy, 0, cx, cy, r); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#404040'); h.fillStyle = hg; h.beginPath(); h.arc(cx, cy, r, 0, 7); h.fill(); }
  }
  return pack(a, b, 3, 3);
});

export const bark = () => once('bark', () => {
  const s = 128, [a, c, b, h] = two(s);
  c.fillStyle = '#6e4626'; c.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
  for (let i = 0; i < 120; i++) { const x = R(0, s), w = R(1, 4); c.fillStyle = R(0, 1) > .5 ? 'rgba(40,22,10,.4)' : 'rgba(150,110,70,.25)'; c.fillRect(x, 0, w, s); h.fillStyle = R(0, 1) > .5 ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.3)'; h.fillRect(x, 0, w, s); }
  return pack(a, b, 3, 1);
});

export const leaves = () => once('leaves', () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s); h.fillStyle = '#303030'; h.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) { const x = R(0, s), y = R(0, s), l = R(6, 12), an = R(0, 6.28), sh = R(.72, 1);
    c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = `rgb(${sh * 255 | 0},${sh * 255 | 0},${sh * 255 | 0})`; c.beginPath(); c.ellipse(0, 0, l, l * .45, 0, 0, 7); c.fill(); c.restore();
    h.save(); h.translate(x, y); h.rotate(an); const g = h.createLinearGradient(0, -l * .45, 0, l * .45); g.addColorStop(0, '#606060'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#606060'); h.fillStyle = g; h.beginPath(); h.ellipse(0, 0, l, l * .45, 0, 0, 7); h.fill(); h.restore(); }
  return pack(a, b, 2.2, 2);
});

// UV skrzynki skalowane do rozmiaru w metrach, żeby tekstury się nie rozciągały
export function boxUV(g, w, h, d, m = 1) {
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / m, uv.getY(i) * dims[f][1] / m); }
  uv.needsUpdate = true; return g;
}

export const water = () => once('water', () => {
  const s = 256, [a, c, b, h] = two(s);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
  blots(h, s, 260, 6, 22, ['#ffffff', '#000000'], .05, .14); blots(h, s, 900, 2, 6, ['#ffffff', '#000000'], .05, .12);
  return pack(a, b, 1.2, 6);
});
// postrzępione brzegi ścieżki (alfa wzdłuż szerokości)
export function edgeAlpha(len = 512) {
  const c = cv(len), g = c.getContext('2d'); c.width = 64; c.height = len;
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, len);
  for (let y = 0; y < len; y++) { const l = 6 + Math.sin(y * .11) * 2 + R(-2.5, 2.5), r = 6 + Math.cos(y * .09 + 1) * 2 + R(-2.5, 2.5); g.fillStyle = '#fff'; g.fillRect(l, y, 64 - l - r, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t;
}
