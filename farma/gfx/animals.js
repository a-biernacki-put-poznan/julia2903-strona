// Zwierzęta farmy 3D: gładkie bryły obrotowe, sierść/wełna/pióra z mapami normalnych,
// małe, płasko osadzone oczy. Rozmiary zgodne z zagrodami w scenie.
import * as THREE from '../../lib/three/three.module.min.js';
import * as TX from './tex.js?v=20261206a';

const V2 = (r, t) => new THREE.Vector2(r, t);
const mats = new Map();
const M = (key, f) => { if (!mats.has(key)) mats.set(key, f()); return mats.get(key); };
export function disposeAnimals() { mats.forEach(m => { m.map?.dispose(); m.dispose(); }); mats.clear(); }

const std = (o) => new THREE.MeshStandardMaterial(o);
function mk(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
// bryła obrotowa wzdłuż osi x (od ogona do pyska); prof: [promień, x]
function body(prof, m, seg = 28, sy = 1, sz = 1) { const g = new THREE.LatheGeometry(prof.map(([r, t]) => V2(r, t)), seg); g.rotateZ(-Math.PI / 2); const o = mk(g, m); o.scale.set(1, sy, sz); return o; }
// pionowa bryła obrotowa (nogi, szyja); prof: [promień, y]
function vert(prof, m, seg = 14) { return mk(new THREE.LatheGeometry(prof.map(([r, t]) => V2(r, t)), seg), m); }
function sphere(r, m, x, y, z, sx = 1, sy = 1, sz = 1, seg = 18) { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .7 | 0)), m, x, y, z); o.scale.set(sx, sy, sz); return o; }
function eyes(g, pts, r, side = true) {
  const em = M('eye', () => std({ color: 0x0d0b0a, roughness: .12 })), hm = M('eyeh', () => std({ color: 0xffffff, roughness: .2, emissive: 0xffffff, emissiveIntensity: .3 }));
  for (const [x, y, z] of pts) {
    const e = sphere(r, em, x, y, z, side ? 1 : .38, 1.05, side ? .38 : 1, 14); e.castShadow = false; g.add(e);
    const h = sphere(r * .26, hm, x + r * .35, y + r * .4, z + (side ? Math.sign(z) * r * .3 : 0), 1, 1, 1, 6); h.castShadow = false; g.add(h);
  }
}
function cowTex() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#231a14';
  for (let i = 0; i < 9; i++) { const x = Math.random() * W, y = 40 + Math.random() * (H - 80), r = 26 + Math.random() * 34; g.beginPath();
    for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, rr = r * (.7 + .3 * Math.sin(a * 3 + i) + .15 * Math.cos(a * 5 + i * 2)); g.lineTo(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeAnimal(k) {
  const g = new THREE.Group(); let head = null;
  if (k === 'kura') {
    const ft = TX.fur('#f7f4ee');
    const wm = M('hen', () => std({ color: 0xffffff, map: ft.map, normalMap: ft.normalMap, roughness: .9 })), red = M('comb', () => std({ color: 0xd8342a, roughness: .45 })), yel = M('beak', () => std({ color: 0xf0b030, roughness: .5 }));
    g.add(body([[0, -.36], [.16, -.3], [.27, -.12], [.3, .04], [.26, .2], [.14, .3], [0, .32]], wm, 24, 1, .85)).children[0].position.y = .46;
    for (let i = 0; i < 5; i++) { const t = sphere(.16, wm, -.36, .66 + i * .025, (i - 2) * .05, .5, 1.1, .32, 10); t.rotation.z = .75 - i * .04; t.rotation.x = (i - 2) * .15; g.add(t); } // ogon
    for (const s of [-1, 1]) { const w = sphere(.2, wm, -.02, .48, s * .22, 1.35, .7, .3, 14); w.rotation.y = s * .15; g.add(w); } // skrzydła
    head = new THREE.Group(); head.position.set(.3, .74, 0); g.add(head);
    head.add(vert([[0, -.14], [.1, -.12], [.11, 0], [.09, .08], [0, .1]], wm, 16));
    head.add(sphere(.1, wm, .02, .1, 0, 1, .95, .9, 16));
    [[-.05, .2, .035], [0, .23, .045], [.05, .2, .035], [.085, .165, .028]].forEach(([x, y, r]) => head.add(sphere(r, red, x, y, 0, 1, 1, .45, 10)));
    head.add(sphere(.03, red, .09, .0, 0, .6, 1.3, .5, 8)); // korale
    const bk = mk(new THREE.ConeGeometry(.035, .1, 8), yel, .15, .09, 0); bk.rotation.z = -Math.PI / 2; head.add(bk);
    eyes(head, [[.07, .13, .075], [.07, .13, -.075]], .016);
    for (const s of [-1, 1]) { const lg = vert([[0, 0], [.022, 0], [.02, .16], [.03, .2], [0, .21]], yel, 8); lg.position.set(.03, .06, s * .08); g.add(lg); for (const a of [-.5, 0, .5]) { const toe = mk(new THREE.CylinderGeometry(.008, .01, .09, 5), yel, .04 + Math.cos(a) * .04, .07, s * .08 + Math.sin(a) * .04); toe.rotation.z = Math.PI / 2; toe.rotation.y = -a; g.add(toe); } }
  } else if (k === 'owca') {
    const wt = TX.wool();
    const wool = M('wool', () => std({ color: 0xffffff, map: wt.map, normalMap: wt.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 1 })), face = M('sface', () => std({ color: 0x3a2e28, roughness: .8 }));
    const ig = new THREE.IcosahedronGeometry(.5, 4), P = ig.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = Math.sin(v.x * 23) * Math.sin(v.y * 19 + 1) * Math.sin(v.z * 21 + 2) * .045 + Math.sin(v.x * 9 + v.z * 7) * .02; v.multiplyScalar(1 + n / .5); P.setXYZ(i, v.x, v.y, v.z); }
    ig.computeVertexNormals(); const b = mk(ig, wool, 0, .78, 0); b.scale.set(1.25, .95, .95); g.add(b);
    head = new THREE.Group(); head.position.set(.62, .95, 0); g.add(head);
    head.add(body([[0, -.14], [.13, -.1], [.14, .02], [.11, .14], [.07, .2], [0, .22]], face, 18, 1, .82));
    head.add(sphere(.15, wool, -.08, .13, 0, .9, .7, 1, 12)); // grzywka z wełny
    for (const s of [-1, 1]) { const e = sphere(.09, face, -.03, .07, s * .15, .55, .3, 1.3, 10); e.rotation.x = s * .35; head.add(e); }
    eyes(head, [[.08, .06, .1], [.08, .06, -.1]], .022);
    for (const [x, z] of [[.3, .2], [.3, -.2], [-.3, .2], [-.3, -.2]]) { const l = vert([[0, 0], [.05, 0], [.045, .06], [.04, .45], [0, .46]], face, 10); l.position.set(x, 0, z); g.add(l); }
    const tl = sphere(.1, wool, -.62, .82, 0, .7, 1, .8, 10); g.add(tl);
  } else if (k === 'krowa') {
    const ct = cowTex(), ft = TX.fur('#ffffff');
    const hide = M('cow', () => std({ map: ct, normalMap: ft.normalMap, normalScale: new THREE.Vector2(.5, .5), roughness: .75 })), white = M('cowW', () => std({ color: 0xf6f3ec, normalMap: ft.normalMap, normalScale: new THREE.Vector2(.5, .5), roughness: .75 }));
    const pink = M('cowP', () => std({ color: 0xe8a2ac, roughness: .55 })), hoof = M('hoof', () => std({ color: 0x2e2420, roughness: .5 })), horn = M('horn', () => std({ color: 0xe6dcc0, roughness: .4 }));
    const b = body([[0, -.86], [.22, -.82], [.36, -.62], [.4, -.3], [.4, .1], [.38, .42], [.3, .66], [.16, .8], [0, .84]], hide, 32, 1, 1.05); b.position.y = 1.02; g.add(b);
    const ud = sphere(.15, pink, -.42, .64, 0, 1, .7, 1, 14); g.add(ud); for (const [x, z] of [[-.47, .06], [-.37, .06], [-.47, -.06], [-.37, -.06]]) g.add(mk(new THREE.CylinderGeometry(.018, .014, .08, 6), pink, x, .54, z));
    head = new THREE.Group(); head.position.set(.88, 1.22, 0); g.add(head);
    const hd = body([[0, -.16], [.17, -.12], [.18, .05], [.15, .22], [.15, .32], [0, .36]], white, 20, 1.05, .9); hd.rotation.z = -.55; head.add(hd);
    head.add(sphere(.07, hide, -.04, .11, 0, 1.2, .9, 1.6, 12)); // łata na czole
    const mz = sphere(.15, pink, .27, -.16, 0, .85, .72, 1.05, 16); head.add(mz);
    for (const s of [-1, 1]) { head.add(sphere(.022, hoof, .38, -.15, s * .065, .6, 1, 1, 8)); const ear = sphere(.1, white, -.05, .12, s * .2, .45, .32, 1.1, 10); ear.rotation.x = s * .3; head.add(ear);
      const hr = mk(new THREE.ConeGeometry(.035, .16, 8), horn, -.08, .22, s * .12); hr.rotation.x = -s * .6; head.add(hr); }
    eyes(head, [[.13, .1, .15], [.13, .1, -.15]], .026);
    for (const [x, z] of [[.5, .2], [.5, -.2], [-.55, .2], [-.55, -.2]]) { const l = vert([[0, 0], [.06, 0], [.065, .08], [.055, .3], [.07, .55], [.09, .7], [0, .72]], white, 12); l.position.set(x, 0, z); g.add(l); g.add(mk(new THREE.CylinderGeometry(.062, .068, .08, 12), hoof, x, .04, z)); }
    const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(-.82, 1.12, 0), new THREE.Vector3(-.92, .95, 0), new THREE.Vector3(-.95, .7, .02)]); g.add(mk(new THREE.TubeGeometry(tc, 10, .018, 5), white)); g.add(sphere(.05, hide, -.95, .64, .02, .8, 1.4, .8, 8));
    g.scale.setScalar(.95);
  } else if (k === 'swinia') {
    const ft = TX.fur('#f4a7b6');
    const pk = M('pig', () => new THREE.MeshPhysicalMaterial({ color: 0xf5aab8, normalMap: ft.normalMap, normalScale: new THREE.Vector2(.25, .25), roughness: .55, sheen: .6, sheenColor: new THREE.Color(0xffd0d8) })), sn = M('snout', () => std({ color: 0xe57e98, roughness: .45 })), dk = M('nost', () => std({ color: 0x7a3448, roughness: .6 }));
    const b = body([[0, -.68], [.25, -.62], [.43, -.38], [.48, -.05], [.46, .25], [.38, .48], [.2, .62], [0, .64]], pk, 30, 1, .95); b.position.y = .58; g.add(b);
    head = new THREE.Group(); head.position.set(.62, .68, 0); g.add(head);
    head.add(sphere(.3, pk, 0, 0, 0, 1, .9, .95, 20));
    const s1 = mk(new THREE.CylinderGeometry(.13, .15, .16, 18), sn, .3, -.04, 0); s1.rotation.z = Math.PI / 2; head.add(s1);
    for (const s of [-1, 1]) { head.add(sphere(.03, dk, .385, -.04, s * .05, .4, 1.2, 1, 8)); const ear = mk(new THREE.ConeGeometry(.11, .2, 10), sn, .02, .25, s * .17); ear.rotation.set(s * .5, 0, -.5); head.add(ear); }
    eyes(head, [[.24, .1, .15], [.24, .1, -.15]], .024);
    for (const [x, z] of [[.36, .22], [.36, -.22], [-.36, .22], [-.36, -.22]]) { const l = vert([[0, 0], [.075, 0], [.08, .1], [.09, .3], [0, .32]], pk, 12); l.position.set(x, 0, z); g.add(l); g.add(mk(new THREE.CylinderGeometry(.07, .075, .05, 10), dk, x, .025, z)); }
    const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 3.2; pts.push(new THREE.Vector3(-.66 - i * .006, .7 + Math.sin(a) * .045, Math.cos(a) * .045)); }
    g.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .014, 5), pk));
  }
  g.userData.head = head;
  g.traverse(o => { if (o.isMesh && o.castShadow !== false) o.castShadow = true; });
  return g;
}
