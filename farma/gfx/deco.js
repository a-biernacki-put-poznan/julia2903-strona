// Ozdoby ogrodu w 3D: krasnale, flamingi, ławka, klomby, budka dla ptaków, taczka,
// strach na wróble, huśtawka, studnia, fontanna i altana. Każda funkcja zwraca grupę (i opcjonalnie animację).
import * as THREE from '../../lib/three/three.module.min.js';

const cache = new Map();
const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .7, metalness: o.m ?? 0, transparent: !!o.t, opacity: o.t ?? 1, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide })); return cache.get(k); };
export function disposeDeco() { cache.forEach(m => m.dispose()); cache.clear(); }
const mk = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, o) => { const m = mk(new THREE.SphereGeometry(r, 16, 12), M(c, o), x, y, z); m.scale.set(sx, sy, sz); return m; };
const cyl = (rt, rb, h, c, x, y, z, seg = 14, o) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), M(c, o), x, y, z);
const box = (w, h, d, c, x, y, z, o) => mk(new THREE.BoxGeometry(w, h, d), M(c, o), x, y, z);
const cone = (r, h, c, x, y, z, seg = 14, o) => mk(new THREE.ConeGeometry(r, h, seg), M(c, o), x, y, z);
const tube = (pts, r, c, o) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 6), M(c, o));
const lathe = (pts, c, seg = 24, o) => mk(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), M(c, o));

const GNOME_SHIRT = [0x2f6fd0, 0x3a9a3a, 0xe0a020, 0x8a3ac0, 0xd0402a];
export const DECO_MAKERS = {
  krasnal(i = 0) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { g.add(cyl(.045, .05, .14, 0x6b4426, 0, .07, s * .06, 10)); g.add(sph(.06, 0x241a14, .03, .03, s * .06, 1.4, .6, 1)); }
    g.add(lathe([[0, .12], [.14, .13], [.16, .2], [.14, .32], [.1, .38], [0, .4]], GNOME_SHIRT[i % 5], 20));
    g.add(cyl(.15, .15, .03, 0x3a2418, 0, .2, 0, 20));
    g.add(sph(.03, 0xe8c040, .145, .2, 0, .5, 1, 1, { m: .6, r: .3 }));
    for (const s of [-1, 1]) { const a = cyl(.035, .04, .18, GNOME_SHIRT[i % 5], .02, .3, s * .15, 8); a.rotation.x = s * .5; g.add(a); g.add(sph(.035, 0xf2c4a8, .05, .22, s * .19)); }
    g.add(sph(.105, 0xf2c4a8, .02, .48, 0));
    const beard = cone(.11, .22, 0xf6f4ee, .07, .36, 0, 14); beard.rotation.z = Math.PI + .2; g.add(beard);
    g.add(sph(.028, 0xe88a7a, .125, .48, 0));
    for (const s of [-1, 1]) g.add(sph(.012, 0x1a1210, .1, .52, s * .04, 1, 1, 1, { r: .2 }));
    g.add(cyl(.12, .12, .025, 0xd62f3a, 0, .56, 0, 18));
    const hat = cone(.11, .32, 0xd62f3a, -.02, .72, 0, 16); hat.rotation.z = .15; g.add(hat);
    return { group: g, r: .35 };
  },
  flaming(i = 0) {
    const g = new THREE.Group(), pk = 0xf27aa0;
    for (const s of [-1, 1]) g.add(tube([[0, 0, s * .05], [.01, .3, s * .05], [-.02, .55, s * .04]], .008, 0xe0607f));
    const b = sph(.17, pk, 0, .65, 0, 1.4, .8, .8); g.add(b);
    g.add(tube([[.18, .66, 0], [.26, .8, 0], [.2, .98, 0], [.26, 1.1, 0]], .028, pk));
    g.add(sph(.05, pk, .28, 1.12, 0));
    const bk = cone(.025, .1, 0x222222, .35, 1.09, 0, 8); bk.rotation.z = -2; g.add(bk);
    for (const s of [-1, 1]) g.add(sph(.008, 0x111111, .3, 1.14, s * .03));
    const tail = sph(.08, 0xe0607f, -.23, .7, 0, 1, .5, .7); g.add(tail);
    g.rotation.y = i ? 2.4 : .6;
    return { group: g, r: .4 };
  },
  lawka() {
    const g = new THREE.Group(), w = 0x9a6a3a, ir = 0x2e2e33;
    for (let k = 0; k < 4; k++) g.add(box(1.6, .04, .1, w, 0, .45, -.2 + k * .13));
    for (let k = 0; k < 3; k++) { const b = box(1.6, .1, .03, w, 0, .62 + k * .13, -.33); b.rotation.x = -.15; g.add(b); }
    for (const x of [-.7, .7]) { g.add(box(.05, .45, .05, ir, x, .22, .15)); g.add(box(.05, .9, .05, ir, x, .45, -.3)); g.add(box(.05, .05, .5, ir, x, .43, -.07)); g.add(box(.05, .05, .4, ir, x, .65, -.1)); }
    return { group: g, r: 1 };
  },
  klomb(i = 0) {
    const g = new THREE.Group(), cols = [[0xe8406a, 0xffd23f, 0xffffff], [0x9b7fd4, 0xf28ab0, 0xffb347]][i % 2];
    const rim = mk(new THREE.TorusGeometry(.75, .1, 8, 28), M(0xa49c90, { r: .9 }), 0, .08, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
    const soil = mk(new THREE.CircleGeometry(.72, 28), M(0x5a3a22, { r: 1 }), 0, .12, 0); soil.rotation.x = -Math.PI / 2; g.add(soil);
    const fg = new THREE.SphereGeometry(.055, 8, 6), lg = new THREE.SphereGeometry(.07, 6, 5);
    for (let k = 0; k < 46; k++) { const a = k * 2.4, r = Math.sqrt((k + .5) / 46) * .62, h = .2 + Math.random() * .18;
      const l = mk(lg, M(0x4f9e36), Math.cos(a) * r, h - .06, Math.sin(a) * r); l.scale.set(1, .5, 1); g.add(l);
      g.add(mk(fg, M(cols[k % 3], { r: .5 }), Math.cos(a) * r, h, Math.sin(a) * r)); }
    return { group: g, r: .9 };
  },
  budka() {
    const g = new THREE.Group(), wd = 0x8c5a2e;
    g.add(cyl(.04, .05, 1.6, wd, 0, .8, 0, 8));
    g.add(box(.32, .34, .3, 0xe8d0a0, 0, 1.75, 0));
    for (const s of [-1, 1]) { const r = box(.26, .02, .38, 0xb23a2a, 0, 1.98, s * .1); r.rotation.x = s * .6; g.add(r); }
    const hole = mk(new THREE.CircleGeometry(.05, 16), M(0x1a1210), .161, 1.78, 0); hole.rotation.y = Math.PI / 2; g.add(hole);
    { const pe = cyl(.01, .01, .1, wd, .2, 1.68, 0, 6); pe.rotation.z = Math.PI / 2; g.add(pe); }
    const bird = new THREE.Group(); bird.add(sph(.05, 0x4a7ad8, 0, 0, 0, 1.3, 1, 1)); bird.add(sph(.035, 0x4a7ad8, .06, .04, 0)); { const bk = cone(.012, .03, 0xf2b632, .1, .04, 0, 6); bk.rotation.z = -Math.PI / 2; bird.add(bk); } bird.position.set(0, 2.08, .05); g.add(bird);
    return { group: g, r: .3, tick: (t) => { bird.rotation.y = Math.sin(t * 1.3) * .8; bird.position.y = 2.08 + Math.max(0, Math.sin(t * 5)) * .01; } };
  },
  taczka() {
    const g = new THREE.Group(), gr = 0x3a8a4a;
    const tray = lathe([[.0, .0], [.3, .02], [.4, .3], [.0, .3]], gr, 4); tray.rotation.y = Math.PI / 4; tray.scale.set(1.5, 1, 1); tray.position.y = .3; g.add(tray);
    const wh = mk(new THREE.TorusGeometry(.16, .05, 8, 18), M(0x222222), .62, .18, 0); g.add(wh);
    for (const s of [-1, 1]) { g.add(box(.9, .04, .04, 0x8c5a2e, -.35, .45, s * .22)); g.add(box(.04, .3, .04, 0x2e2e33, -.3, .17, s * .2)); }
    for (let k = 0; k < 22; k++) { const a = k * 2.4, r = Math.sqrt((k + .5) / 22) * .32; g.add(sph(.06, [0xe8406a, 0xffd23f, 0xf28ab0, 0xffffff][k % 4], Math.cos(a) * r * 1.4, .62 + Math.random() * .08, Math.sin(a) * r)); g.add(sph(.07, 0x4f9e36, Math.cos(a) * r * 1.4, .56, Math.sin(a) * r, 1, .5, 1)); }
    return { group: g, r: .8 };
  },
  strach() {
    const g = new THREE.Group(), wd = 0x8c5a2e, st = 0xe8c86a;
    g.add(cyl(.04, .05, 1.9, wd, 0, .95, 0, 8));
    const arm = cyl(.035, .035, 1.4, wd, 0, 1.35, 0, 8); arm.rotation.x = Math.PI / 2; g.add(arm);
    g.add(lathe([[0, .85], [.2, .9], [.24, 1.15], [.22, 1.42], [.1, 1.48], [0, 1.5]], 0xc0392b, 16));
    for (let k = 0; k < 4; k++) g.add(cyl(.205 + k * .004, .205 + k * .004, .02, 0x2a5a9a, 0, .95 + k * .14, 0, 16));
    for (const s of [-1, 1]) { const sl = cyl(.07, .09, .5, 0xc0392b, 0, 1.36, s * .42, 10); sl.rotation.x = Math.PI / 2; g.add(sl); for (let k = 0; k < 5; k++) { const c = cone(.012, .14, st, 0, 1.36 + (k - 2) * .02, s * (.72 + Math.random() * .04), 4); c.rotation.x = s * Math.PI / 2 + (k - 2) * .2; g.add(c); } }
    for (let k = 0; k < 8; k++) { const c = cone(.015, .2, st, Math.cos(k) * .15, .8, Math.sin(k) * .15, 4); c.rotation.x = Math.PI + Math.sin(k) * .3; g.add(c); }
    g.add(sph(.17, 0xd9c08a, 0, 1.7, 0, 1, 1.1, 1, { r: 1 }));
    for (const s of [-1, 1]) g.add(box(.02, .04, .04, 0x222222, .16, 1.74, s * .06));
    g.add(box(.02, .015, .12, 0x222222, .16, 1.62, 0));
    g.add(cyl(.32, .32, .02, st, 0, 1.84, 0, 20)); g.add(cyl(.15, .17, .16, st, 0, 1.92, 0, 16)); g.add(cyl(.172, .172, .04, 0xd62f3a, 0, 1.87, 0, 16));
    return { group: g, r: .6 };
  },
  hustawka() {
    const g = new THREE.Group(), wd = 0x9a6a3a;
    for (const s of [-1, 1]) for (const d of [-1, 1]) { const p = cyl(.06, .07, 2.4, wd, d * .27, 1.12, s * 1.05, 8); p.rotation.z = d * .22; g.add(p); }
    const bar = cyl(.07, .07, 2.3, wd, 0, 2.25, 0, 10); bar.rotation.x = Math.PI / 2; g.add(bar);
    const sw = new THREE.Group(); sw.position.y = 2.22; g.add(sw);
    for (const s of [-1, 1]) sw.add(cyl(.012, .012, 1.65, 0xd9c8a0, 0, -.82, s * .3, 5));
    sw.add(box(.3, .05, .7, 0xd62f3a, 0, -1.65, 0));
    return { group: g, r: 1.3, tick: t => { sw.rotation.z = Math.sin(t * 1.4) * .22; } };
  },
  studnia() {
    const g = new THREE.Group(), stn = 0x9a958a, wd = 0x7a4f2a;
    g.add(lathe([[.62, 0], [.62, .8], [.5, .8], [.5, .1], [0, .1]], stn, 20, { r: .95 }));
    for (let y = .1; y < .8; y += .17) { const tr = mk(new THREE.TorusGeometry(.625, .025, 4, 20), M(0x7d786e), 0, y, 0); tr.rotation.x = Math.PI / 2; g.add(tr); }
    const water = mk(new THREE.CircleGeometry(.5, 20), M(0x2a5a7a, { r: .1, m: .2 }), 0, .55, 0); water.rotation.x = -Math.PI / 2; g.add(water);
    for (const s of [-1, 1]) g.add(box(.1, 1.3, .1, wd, 0, 1.3, s * .58));
    for (const s of [-1, 1]) { const r = box(1.0, .04, .8, 0xb23a2a, 0, 2.12 - .0, s * .3); r.rotation.x = s * .62; g.add(r); }
    const ax = cyl(.04, .04, 1.3, wd, 0, 1.55, 0, 8); ax.rotation.x = Math.PI / 2; g.add(ax);
    const cr = box(.04, .25, .04, wd, 0, 1.45, .7); g.add(cr);
    g.add(cyl(.004, .004, .5, 0x8a7a5a, 0, 1.3, 0, 4));
    { const bu = lathe([[0, 0], [.1, 0], [.12, .16], [.125, .17]], 0x8a6a3a, 14); bu.position.set(0, .98, 0); g.add(bu); }
    return { group: g, r: .9 };
  },
  fontanna() {
    const g = new THREE.Group(), stn = 0xd8d2c6;
    g.add(lathe([[0, 0], [1.4, 0], [1.45, .45], [1.3, .48], [1.3, .15], [0, .15]], stn, 32, { r: .8 }));
    const w1 = mk(new THREE.CircleGeometry(1.3, 32), M(0x4a9fd8, { r: .05, m: .2, t: .85 }), 0, .4, 0); w1.rotation.x = -Math.PI / 2; g.add(w1);
    g.add(cyl(.18, .25, 1.0, stn, 0, .8, 0, 14));
    g.add(lathe([[0, 1.25], [.7, 1.28], [.75, 1.45], [.65, 1.46], [.62, 1.35], [0, 1.35]], stn, 28));
    const w2 = mk(new THREE.CircleGeometry(.63, 24), M(0x4a9fd8, { r: .05, m: .2, t: .85 }), 0, 1.42, 0); w2.rotation.x = -Math.PI / 2; g.add(w2);
    g.add(cyl(.06, .09, .5, stn, 0, 1.65, 0, 10)); g.add(sph(.12, stn, 0, 1.95, 0));
    const jetM = M(0xbfe6ff, { r: .1, t: .28, ds: true });
    const spray = mk(new THREE.ConeGeometry(.75, .55, 24, 1, true), jetM, 0, 1.7, 0); spray.rotation.x = Math.PI; g.add(spray);
    const fall = mk(new THREE.CylinderGeometry(.72, 1.0, 1.0, 28, 1, true), jetM, 0, .92, 0); g.add(fall);
    const drops = []; const dg = new THREE.SphereGeometry(.025, 6, 5), dm = M(0xe6f6ff, { r: .1, t: .8 });
    for (let k = 0; k < 24; k++) { const d = mk(dg, dm); d.castShadow = false; g.add(d); drops.push([d, Math.random(), k / 24 * 6.283]); }
    return { group: g, r: 1.6, tick: t => { for (const [d, ph, a] of drops) { const u = (t * .9 + ph) % 1, r = .1 + u * .62; d.position.set(Math.cos(a) * r, 2.05 + u * .25 - u * u * .9, Math.sin(a) * r); } spray.scale.y = 1 + Math.sin(t * 6) * .04; } };
  },
  altana() {
    const g = new THREE.Group(), wd = 0xf2ece0, rf = 0x3f6b4a;
    g.add(cyl(1.9, 1.95, .18, 0xb9a585, 0, .09, 0, 8, { r: .9 }));
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + Math.PI / 8, x = Math.cos(a) * 1.7, z = Math.sin(a) * 1.7; g.add(cyl(.07, .08, 2.3, wd, x, 1.33, z, 8));
      if (k !== 2) { const a2 = (k + 1) / 8 * 6.283 + Math.PI / 8, x2 = Math.cos(a2) * 1.7, z2 = Math.sin(a2) * 1.7, len = Math.hypot(x2 - x, z2 - z), rail = box(len, .06, .06, wd, (x + x2) / 2, .85, (z + z2) / 2); rail.rotation.y = -Math.atan2(z2 - z, x2 - x); g.add(rail);
        for (let q = 1; q < 5; q++) g.add(box(.035, .6, .035, wd, x + (x2 - x) * q / 5, .5, z + (z2 - z) * q / 5)); } }
    const roof = cone(2.4, 1.3, rf, 0, 3.1, 0, 8); roof.rotation.y = Math.PI / 8; g.add(roof);
    g.add(sph(.12, 0xe8c040, 0, 3.8, 0, 1, 1, 1, { m: .6, r: .3 }));
    g.add(cyl(.5, .5, .05, 0x9a6a3a, 0, .75, 0, 16)); g.add(cyl(.06, .08, .6, 0x9a6a3a, 0, .45, 0, 8));
    return { group: g, r: 2.2 };
  }
};

// ---------- Imperium rzymskie ----------
const MARBLE = 0xf1ece2, TRAV = 0xdcc9a2, TERRA = 0xc0623a;
function archShape(w, h, holes) { // prostokąt z łukowymi otworami: holes = [[cx, w, hRect]]
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
  for (const [cx, hw, hr, y0 = 0] of holes) { const p = new THREE.Path(); p.moveTo(cx - hw / 2, y0); p.lineTo(cx + hw / 2, y0); p.lineTo(cx + hw / 2, y0 + hr); p.absarc(cx, y0 + hr, hw / 2, 0, Math.PI, false); p.lineTo(cx - hw / 2, y0); sh.holes.push(p); }
  return sh;
}
const extr = (sh, d, c, o) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -d / 2); return mk(g, M(c, o)); };
function column(h, r, c = MARBLE) {
  const g = new THREE.Group();
  g.add(box(r * 2.8, r * .6, r * 2.8, c, 0, r * .3, 0));
  g.add(cyl(r * 1.25, r * 1.3, r * .4, c, 0, r * .8, 0, 16));
  g.add(cyl(r * .88, r, h, c, 0, r + h / 2, 0, 16));
  g.add(cyl(r * 1.3, r * .95, r * .45, c, 0, r + h + r * .22, 0, 16));
  g.add(box(r * 2.8, r * .35, r * 2.8, c, 0, r + h + r * .6, 0));
  for (const s of [-1, 1]) { const v = mk(new THREE.TorusGeometry(r * .32, r * .12, 6, 12), M(c), s * r * 1.15, r + h + r * .3, 0); v.rotation.y = Math.PI / 2; g.add(v); }
  return g;
}
Object.assign(DECO_MAKERS, {
  amfora(i = 0) {
    const g = new THREE.Group(), c = [TERRA, 0xb85a30, 0xcf7a4a][i % 3];
    g.add(lathe([[0, 0], [.06, .02], [.1, .1], [.2, .35], [.22, .5], [.18, .65], [.08, .78], [.06, .9], [.08, .94], [0, .94]], c, 20, { r: .6 }));
    for (const s of [-1, 1]) { const h = mk(new THREE.TorusGeometry(.09, .018, 6, 12, Math.PI), M(c), 0, .78, s * .1); h.rotation.set(0, Math.PI / 2, Math.PI / 2 * s * 0 - Math.PI / 2); h.rotation.x = s * .6; g.add(h); }
    for (const y of [.42, .48]) g.add(mk(new THREE.TorusGeometry(.215, .008, 4, 24), M(0x2a1a10), 0, y, 0)).rotation;
    g.children.slice(-2).forEach(t => t.rotation.x = Math.PI / 2);
    g.rotation.z = i === 2 ? 1.35 : 0; if (i === 2) g.position.y = .2;
    return { group: g, r: .4 };
  },
  kolumna(i = 0) { const g = column(2.6, .2); if (i % 2) { g.children[g.children.length - 1].visible = true; } return { group: g, r: .45 }; },
  posag(i = 0) {
    const g = new THREE.Group();
    g.add(box(.9, .9, .9, 0xd8d2c6, 0, .45, 0)); g.add(box(1.0, .1, 1.0, 0xcfc8ba, 0, .95, 0)); g.add(box(1.0, .1, 1.0, 0xcfc8ba, 0, .05, 0));
    g.add(lathe([[0, 1.0], [.26, 1.0], [.24, 1.4], [.2, 1.9], [.24, 2.25], [.2, 2.4], [.08, 2.48], [0, 2.5]], MARBLE, 20, { r: .5 }));
    const drape = tube([[.15, 2.35, -.18], [.22, 2.0, -.05], [.2, 1.6, .15], [.24, 1.2, .2]], .07, MARBLE); g.add(drape);
    g.add(cyl(.06, .07, .22, MARBLE, 0, 2.55, 0, 10));
    g.add(sph(.15, MARBLE, .02, 2.75, 0, 1, 1.12, .95));
    const wr = mk(new THREE.TorusGeometry(.14, .025, 6, 18), M(0x6f9a52), 0, 2.84, 0); wr.rotation.x = Math.PI / 2; g.add(wr);
    const arm = cyl(.05, .055, .62, MARBLE, .05, 2.6, i ? .32 : -.32, 8); arm.rotation.x = (i ? -1 : 1) * 2.5; g.add(arm);
    g.add(cyl(.05, .055, .55, MARBLE, .08, 2.1, i ? -.25 : .25, 8));
    g.rotation.y = i ? -.3 : .3;
    return { group: g, r: .8 };
  },
  rydwan() {
    const g = new THREE.Group(), red = 0xa8282e, gold = 0xd9a520;
    const shell = mk(new THREE.CylinderGeometry(.6, .6, .8, 20, 1, true, -Math.PI / 2 - 1.2, 2.4), M(red, { ds: true, r: .5 }), 0, .85, 0); g.add(shell);
    const rim = mk(new THREE.TorusGeometry(.6, .03, 6, 20, 2.4), M(gold, { m: .7, r: .3 }), 0, 1.25, 0); rim.rotation.set(Math.PI / 2, 0, -1.2 - Math.PI / 2 + Math.PI); g.add(rim);
    g.add(box(1.1, .06, 1.1, 0x6b4426, -.05, .45, 0));
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(-.1, .55, s * .7); w.add(mk(new THREE.TorusGeometry(.5, .04, 8, 24), M(0x5a3a22))); for (let k = 0; k < 8; k++) { const sp = cyl(.015, .015, 1.0, gold, 0, 0, 0, 5); sp.rotation.z = k / 8 * Math.PI; w.add(sp); } w.add(cyl(.08, .08, .12, gold, 0, 0, 0, 10)).rotation; w.children[w.children.length - 1].rotation.x = Math.PI / 2; g.add(w); }
    const pole = cyl(.04, .04, 2.2, 0x6b4426, 1.3, .55, 0, 6); pole.rotation.z = Math.PI / 2 - .12; g.add(pole);
    const yoke = cyl(.04, .04, 1.0, 0x6b4426, 2.35, .68, 0, 6); yoke.rotation.x = Math.PI / 2; g.add(yoke);
    return { group: g, r: 1.4 };
  },
  luk() {
    const g = new THREE.Group();
    g.add(extr(archShape(5.2, 5, [[0, 2.4, 2.3]]), 1.4, TRAV, { r: .85 }));
    g.add(box(5.6, .25, 1.6, TRAV, 0, 5.1, 0)); g.add(box(5.0, 1.1, 1.3, 0xe4d4b0, 0, 5.75, 0)); g.add(box(5.4, .2, 1.5, TRAV, 0, 6.4, 0));
    for (const z of [-.78, .78]) { g.add(box(3.6, .6, .04, 0xc9b48a, 0, 5.75, z * .86)); for (const x of [-2.2, -1.45, 1.45, 2.2]) { const c = column(3.6, .14, 0xeadfc4); c.position.set(x, 0, z); g.add(c); } }
    g.add(box(.9, .5, .7, 0xd9a520, 0, 6.75, 0, { m: .7, r: .3 })); g.add(sph(.32, 0xd9a520, 0, 7.2, 0, 1, 1, 1, { m: .7, r: .3 }));
    return { group: g, r: 3 };
  },
  akwedukt() {
    const g = new THREE.Group(), L = 10;
    const low = []; for (let k = 0; k < 5; k++) low.push([-L / 2 + 1 + k * 2, 1.4, 1.6]);
    g.add(extr(archShape(L, 2.6, low), 1.0, TRAV, { r: .9 }));
    const up = []; for (let k = 0; k < 10; k++) up.push([-L / 2 + .5 + k, .62, .55, 2.75]);
    const u = extr(archShape(L, 4.0, up), .8, 0xd4c099, { r: .9 }); g.add(u);
    g.add(box(L, .35, 1.0, TRAV, 0, 4.15, 0));
    g.add(box(L, .08, .5, 0x4a9fd8, 0, 4.36, 0, { r: .1, m: .2 }));
    for (const z of [-.42, .42]) g.add(box(L, .18, .1, TRAV, 0, 4.42, z));
    g.children.forEach(c => { if (c.geometry?.type === 'ExtrudeGeometry' && c !== u) c.position.y = 0; });
    return { group: g, r: 2 };
  },
  swiatynia() {
    const g = new THREE.Group(), W = 5, D = 3.6;
    for (let k = 0; k < 3; k++) g.add(box(W + .8 - k * .3, .2, D + .8 - k * .3, 0xd8d0c0, 0, .1 + k * .2, 0));
    g.add(box(W - 1.4, 2.4, D - 1.2, 0xeadfc8, 0, .6 + 1.2, -.2));
    g.add(box(1, 1.8, .05, 0x6b4426, 0, 1.5, D / 2 - .79));
    const cols = []; for (let k = 0; k < 6; k++) cols.push([-W / 2 + .3 + k * (W - .6) / 5, D / 2 - .3]); for (let k = 0; k < 6; k++) cols.push([-W / 2 + .3 + k * (W - .6) / 5, -D / 2 + .3]); for (const z of [-.6, .6]) { cols.push([-W / 2 + .3, z]); cols.push([W / 2 - .3, z]); }
    for (const [x, z] of cols) { const c = column(2.2, .13); c.position.set(x, .6, z); g.add(c); }
    g.add(box(W + .1, .4, D + .1, MARBLE, 0, .6 + 2.2 + .26 + .2, 0));
    const tri = new THREE.Shape(); tri.moveTo(-W / 2 - .1, 0); tri.lineTo(W / 2 + .1, 0); tri.lineTo(0, .9); tri.lineTo(-W / 2 - .1, 0);
    const ped = extr(tri, D + .1, MARBLE, { r: .7 }); ped.position.y = 3.47; ped.rotation.y = 0; g.add(ped);
    for (const s of [-1, 1]) { const r = box(Math.hypot(W / 2 + .2, .9) + .05, .06, D + .3, TERRA, s * (W / 4 + .05), 3.47 + .47, 0); r.rotation.z = -s * Math.atan2(.9, W / 2 + .1); g.add(r); }
    return { group: g, r: 3.2 };
  },
  koloseum() {
    const g = new THREE.Group(), RX = 4.2, RZ = 3.5, N = 32, TH = 1.15, tiers = 3;
    const pierG = new THREE.BoxGeometry(.28, TH, .55), archG = new THREE.TorusGeometry(.27, .07, 5, 10, Math.PI);
    const piers = new THREE.InstancedMesh(pierG, M(TRAV, { r: .9 }), N * tiers), arches = new THREE.InstancedMesh(archG, M(0xcfba90, { r: .9 }), N * tiers), o = new THREE.Object3D();
    let np = 0, na = 0;
    const ruin = i => i >= 22 && i <= 28 ? (i === 22 || i === 28 ? 2 : i === 23 || i === 27 ? 1 : 0) : 3;
    for (let t = 0; t < tiers; t++) for (let i = 0; i < N; i++) {
      if (t >= ruin(i) + (t === 0 ? 1 : 0) && ruin(i) < 3 && t > 0) continue;
      const a = i / N * Math.PI * 2, x = Math.cos(a) * RX, z = Math.sin(a) * RZ, tx = -Math.sin(a) * RX, tz = Math.cos(a) * RZ, ry = -Math.atan2(tz, tx);
      o.position.set(x, .3 + t * TH + TH / 2, z); o.rotation.set(0, ry, 0); o.scale.set(1, 1, 1); o.updateMatrix(); piers.setMatrixAt(np++, o.matrix);
      const a2 = (i + .5) / N * Math.PI * 2; o.position.set(Math.cos(a2) * RX, .3 + t * TH + TH * .72, Math.sin(a2) * RZ); o.rotation.set(0, -Math.atan2(Math.cos(a2) * RZ, -Math.sin(a2) * RX), 0); o.updateMatrix(); arches.setMatrixAt(na++, o.matrix);
    }
    piers.count = np; arches.count = na; piers.castShadow = arches.castShadow = true; piers.receiveShadow = true; g.add(piers, arches);
    // gzymsy między piętrami i górna ściana
    const ringG = (y, h, w) => { const sh = new THREE.Shape(); sh.absellipse(0, 0, RX + w, RZ + w, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absellipse(0, 0, RX - w, RZ - w, 0, Math.PI * 2, true); sh.holes.push(hole); const ge = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 48 }); ge.rotateX(-Math.PI / 2); const m = mk(ge, M(0xd8c59c, { r: .9 })); m.position.y = y; return m; };
    g.add(ringG(0, .3, .45));
    for (let t = 1; t <= tiers; t++) { const r = ringG(.3 + t * TH - .06, .12, .36); g.add(r); }
    // wnętrze: trybuny i arena
    g.add(lathe([[RZ * .55, .3], [RZ * .62, .3], [RZ * .8, 1.4], [RZ * .95, 2.6], [RZ * .96, 3.3], [RZ * .55, .31]].map(([r, y]) => [r, y]), 0xc9b48a, 40, { ds: true }));
    g.children[g.children.length - 1].scale.set(RX / RZ, 1, 1);
    const arena = mk(new THREE.CircleGeometry(RZ * .56, 40), M(0xe0c48a, { r: 1 }), 0, .32, 0); arena.rotation.x = -Math.PI / 2; arena.scale.set(RX / RZ, 1, 1); g.add(arena);
    // górna, pełna kondygnacja z okienkami (bez części w ruinie)
    const att = new THREE.CylinderGeometry(1, 1, .9, 64, 1, true, Math.PI / 2 - Math.PI * 2 * ((29 + 24) / N), Math.PI * 2 * (24 / N)); const am = mk(att, M(TRAV, { ds: true, r: .9 }), 0, .3 + tiers * TH + .45, 0); am.scale.set(RX, 1, RZ); am.rotation.y = 0; g.add(am);
    return { group: g, r: 4.6 };
  }
});
