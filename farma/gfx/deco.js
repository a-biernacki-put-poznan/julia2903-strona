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
