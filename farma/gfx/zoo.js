// Zwierzęta mini zoo w 3D: bryły obrotowe z sierścią (mapy normalnych), nogi na zawiasach do chodu.
// Każde zwierzę patrzy w +x, stoi na y = 0. makeZooAnimal(k) → { group, legs, head, tail, gait }
import * as THREE from '../../lib/three/three.module.min.js';
import * as TX from './tex.js?v=20261213k';

const V2 = (r, t) => new THREE.Vector2(r, t);
const mats = new Map();
const M = (key, f) => { if (!mats.has(key)) mats.set(key, f()); return mats.get(key); };
export function disposeZoo() { mats.forEach(m => { m.map?.dispose(); m.dispose(); }); mats.clear(); }
const std = o => new THREE.MeshStandardMaterial(o);
const furM = (key, base, rough = .9) => M('f' + key, () => { const t = TX.fur(base); return std({ color: 0xffffff, map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(.6, .6), roughness: rough }); });
const plain = (key, color, rough = .6, extra = {}) => M('p' + key, () => std(Object.assign({ color, roughness: rough }, extra)));
function spotTex(base, spot, ros) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.08)`; const x = Math.random() * W, y = Math.random() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 5); g.stroke(); }
  for (let i = 0; i < (ros ? 70 : 140); i++) { const x = Math.random() * W, y = 20 + Math.random() * (H - 40), r = ros ? 7 + Math.random() * 6 : 2 + Math.random() * 3;
    g.fillStyle = spot; if (ros) { g.lineWidth = 3.5; g.strokeStyle = spot; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + Math.random(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.2, 0, 6.3); } g.fill(); }
    else { g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, 0, 6.3); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const spotM = (key, base, spot, ros) => M('s' + key, () => { const n = TX.fur(base); return std({ map: spotTex(base, spot, ros), normalMap: n.normalMap, normalScale: new THREE.Vector2(.5, .5), roughness: .88 }); });

function mk(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
// bryła wzdłuż osi x (od ogona do pyska); prof: [promień, x] z rosnącym x
function body(prof, m, sy = 1, sz = 1, seg = 26) { const g = new THREE.LatheGeometry(prof.map(([r, t]) => V2(r, t)), seg); g.rotateZ(-Math.PI / 2); const o = mk(g, m); o.scale.set(1, sy, sz); return o; }
function vert(prof, m, seg = 12) { return mk(new THREE.LatheGeometry(prof.map(([r, t]) => V2(r, t)), seg), m); }
function sph(r, m, x, y, z, sx = 1, sy = 1, sz = 1, seg = 16) { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .7 | 0)), m, x, y, z); o.scale.set(sx, sy, sz); return o; }
function cone(r, h, m, x, y, z, seg = 10) { return mk(new THREE.ConeGeometry(r, h, seg), m, x, y, z); }
function tube(pts, r, m, seg = 16, rs = 6) { return mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs), m); }
function eyes(g, pts, r) {
  const em = plain('eye', 0x0d0b0a, .12), hm = plain('eyeh', 0xffffff, .2, { emissive: 0xffffff, emissiveIntensity: .3 });
  for (const [x, y, z] of pts) { const e = sph(r, em, x, y, z, .55, 1, 1, 12); e.castShadow = false; g.add(e); const h = sph(r * .28, hm, x + r * .45, y + r * .4, z, 1, 1, 1, 6); h.castShadow = false; g.add(h); }
}
// noga: zawias u góry (y = top), stopa na ziemi; prof od ziemi [promień, y]
function leg(g, x, z, top, prof, m, foot) {
  const p = new THREE.Group(); p.position.set(x, top, z); const l = vert(prof.map(([r, y]) => [r, y - top]), m); p.add(l); if (foot) p.add(foot); g.add(p); return p;
}
function quadLegs(g, xs, zs, top, prof, m, foot) { const L = []; for (const x of xs) for (const z of zs) L.push(leg(g, x, z, top, prof, m, foot?.())); return L; }

export function makeZooAnimal(k) {
  const g = new THREE.Group(); let head = null, tail = null, legs = [], gait = 'walk', speed = .8;
  const dark = plain('nose', 0x161210, .35), hoof = plain('hoof', 0x2a2220, .5);
  if (k === 'szop') { // szop pracz: szary, czarna maska, ogon w paski
    const f = furM('szop', '#8f8f94'), lt = furM('szopL', '#d9d9dc'), bk = furM('szopB', '#2a2a2e');
    g.add(body([[0, -.3], [.12, -.27], [.19, -.12], [.2, .06], [.17, .2], [0, .28]], f, .9, .95)).children.at(-1).position.y = .34;
    head = new THREE.Group(); head.position.set(.3, .42, 0); g.add(head);
    head.add(sph(.13, f, 0, 0, 0, 1, .9, 1.05)); head.add(cone(.07, .16, lt, .14, -.03, 0)).children.at(-1).rotation.z = -Math.PI / 2;
    head.add(sph(.025, dark, .23, -.03, 0)); const mask = sph(.12, bk, .06, .02, 0, .55, .45, 1.12); head.add(mask); head.add(sph(.08, lt, .05, .07, 0, .7, .4, 1.3));
    for (const s of [-1, 1]) { const e = cone(.045, .09, f, -.02, .12, s * .08); e.rotation.x = s * .35; head.add(e); }
    eyes(head, [[.11, .02, .055], [.11, .02, -.055]], .02);
    legs = quadLegs(g, [.16, -.16], [.09, -.09], .3, [[0, 0], [.04, 0], [.04, .05], [.045, .3]], bk);
    tail = new THREE.Group(); tail.position.set(-.27, .36, 0); g.add(tail);
    for (let i = 0; i < 6; i++) { const t = sph(.075 - i * .004, i % 2 ? bk : f, -.06 - i * .07, .03 - i * .012, 0, 1, 1, 1, 10); t.scale.set(.9, 1, 1); tail.add(t); }
    speed = 1.1;
  } else if (k === 'alpaka') { // alpaka: puszysta, długa szyja
    const w = M('alp', () => { const t = TX.wool(); return std({ color: 0xf2e6cc, map: t.map, normalMap: t.normalMap, roughness: 1 }); }), fc = furM('alpF', '#ead9b8');
    g.add(body([[0, -.5], [.24, -.45], [.33, -.2], [.34, .15], [.28, .38], [0, .48]], w, 1, .9)).children.at(-1).position.y = 1.0;
    const nk = vert([[.17, 0], [.15, .3], [.12, .62], [0, .66]], w, 14); nk.position.set(.38, 1.05, 0); nk.rotation.z = -.15; g.add(nk);
    head = new THREE.Group(); head.position.set(.5, 1.72, 0); g.add(head);
    head.add(sph(.12, fc, 0, 0, 0, 1.05, 1, .95)); head.add(sph(.09, w, -.02, .1, 0, 1.2, .8, 1.1));
    const mz = sph(.075, fc, .12, -.05, 0, 1.2, .85, .9); head.add(mz); head.add(sph(.02, dark, .2, -.05, 0));
    for (const s of [-1, 1]) { const e = cone(.03, .14, fc, -.02, .16, s * .06); e.rotation.x = s * .2; head.add(e); }
    eyes(head, [[.08, .03, .09], [.08, .03, -.09]], .022);
    legs = quadLegs(g, [.3, -.3], [.14, -.14], .82, [[0, 0], [.05, 0], [.045, .05], [.05, .5], [.09, .82]], fc);
    tail = sph(.1, w, -.5, 1.08, 0, .8, 1.2, .8); g.add(tail);
  } else if (k === 'los') { // łoś: wielki, garb, łopaty poroża, broda
    const f = furM('los', '#4a3020'), lg = furM('losL', '#8a6a4a'), ant = plain('ant', 0xd9c08a, .7);
    g.add(body([[0, -.75], [.3, -.7], [.42, -.4], [.44, .1], [.5, .45], [.38, .7], [0, .78]], f, 1, .82)).children.at(-1).position.y = 1.55;
    g.add(sph(.32, f, .4, 1.85, 0, 1.2, .7, .8)); // garb
    head = new THREE.Group(); head.position.set(.95, 1.85, 0); head.scale.setScalar(1.25); g.add(head);
    const nk = body([[.2, -.35], [.17, 0], [0, .08]], f); nk.rotation.z = .5; nk.position.set(-.2, -.12, 0); head.add(nk);
    const hd = body([[0, -.1], [.15, -.06], [.13, .2], [.14, .38], [0, .44]], f, 1.05, .85); hd.rotation.z = -.9; head.add(hd);
    head.add(sph(.1, f, .26, -.34, 0, 1.1, .9, 1)); for (const s of [-1, 1]) head.add(sph(.02, dark, .33, -.35, s * .05));
    head.add(tube([[.1, -.32, 0], [.08, -.46, 0], [.04, -.52, 0]], .04, f)); // broda
    for (const s of [-1, 1]) {
      const e = sph(.07, f, -.05, .08, s * .14, .5, .3, 1.1); e.rotation.x = s * .4; head.add(e);
      // łopatowate poroże: szeroka płaska łopata skierowana w bok i w górę, z odnogami na brzegu
      const pl = new THREE.Group(); pl.position.set(-.06, .16, s * .12); pl.rotation.set(-s * .45, 0, .15); head.add(pl);
      pl.add(tube([[0, 0, 0], [0, .04, s * .12]], .035, ant, 6, 6));
      const pd = sph(.32, ant, 0, .08, s * .38, .55, .1, 1); pd.rotation.z = .2; pl.add(pd);
      for (let q = 0; q < 6; q++) { const u = q / 5, tn = cone(.03, .16, ant, -.12 + u * .26, .12 + Math.sin(u * Math.PI) * .02, s * (.52 + Math.sin(u * Math.PI) * .08), 6); tn.rotation.x = -s * .5; tn.rotation.z = (u - .5) * .6; pl.add(tn); }
    }
    eyes(head, [[.12, -.08, .1], [.12, -.08, -.1]], .026);
    legs = quadLegs(g, [.55, -.55], [.2, -.2], 1.3, [[0, 0], [.06, 0], [.055, .08], [.05, .55], [.08, .95], [.13, 1.3]], lg, () => mk(new THREE.CylinderGeometry(.07, .075, .1, 8), hoof, 0, -1.25, 0));
    tail = sph(.06, f, -.76, 1.6, 0, 1, 1.4, .8); g.add(tail); speed = .7;
  } else if (k === 'kangur') { // kangur: pionowo, mocne nogi i ogon, skacze
    const f = furM('kang', '#c48a54'), lt = furM('kangL', '#e8c49a');
    const tr = body([[0, -.42], [.2, -.36], [.26, -.1], [.22, .2], [.15, .38], [0, .44]], f, 1, .9); tr.rotation.z = Math.PI / 2 - .35; tr.position.set(0, .78, 0); g.add(tr);
    g.add(sph(.17, lt, .12, .7, 0, .9, 1.4, .9));
    head = new THREE.Group(); head.position.set(.2, 1.28, 0); g.add(head);
    head.add(sph(.12, f, 0, 0, 0, 1.2, .95, .9)); const sn = cone(.08, .2, f, .17, -.03, 0); sn.rotation.z = -Math.PI / 2; head.add(sn); head.add(sph(.025, dark, .27, -.03, 0));
    for (const s of [-1, 1]) { const e = cone(.05, .24, f, -.04, .18, s * .06); e.rotation.x = s * .25; head.add(e); }
    eyes(head, [[.08, .03, .08], [.08, .03, -.08]], .02);
    for (const s of [-1, 1]) { const a = tube([[.18, 1.02, s * .1], [.3, .88, s * .1], [.34, .78, s * .08]], .03, f, 8); g.add(a);
      const th = sph(.2, f, -.06, .34, s * .14, 1.35, 1.1, .75); g.add(th); g.add(sph(.075, f, .1, .05, s * .13, 2.8, .55, .75)); }
    tail = tube([[-.2, .55, 0], [-.55, .25, 0], [-.95, .06, 0]], .07, f, 12); g.add(tail);
    gait = 'hop'; speed = 1.4;
  } else if (k === 'panda') { // panda: biała z czarnymi łapami, pasem na barkach, uszami i plamami wokół oczu
    const w = furM('pandW', '#f4f3ee'), b = furM('pandB', '#1e1e20');
    g.add(body([[0, -.55], [.3, -.5], [.42, -.2], [.44, .15], [.4, .4], [0, .55]], w, .95, 1)).children.at(-1).position.y = .72;
    const band = mk(new THREE.CylinderGeometry(.43, .45, .28, 22), b, .28, .74, 0); band.rotation.z = Math.PI / 2; band.scale.set(1, .97, 1.02); g.add(band);
    head = new THREE.Group(); head.position.set(.62, .92, 0); g.add(head);
    head.add(sph(.27, w, 0, 0, 0, 1, .92, 1.05)); head.add(sph(.12, w, .2, -.06, 0, 1, .8, 1)); head.add(sph(.045, dark, .32, -.03, 0, 1, .8, 1.2));
    for (const s of [-1, 1]) { head.add(sph(.09, b, -.02, .22, s * .19, .6, 1, 1)); const p = sph(.075, b, .2, .04, s * .11, .5, 1, .8); p.rotation.x = s * .6; head.add(p); }
    eyes(head, [[.255, .05, .11], [.255, .05, -.11]], .018);
    legs = quadLegs(g, [.32, -.3], [.22, -.22], .55, [[0, 0], [.11, 0], [.12, .1], [.13, .4], [.16, .55]], b);
    tail = sph(.07, w, -.55, .8, 0); g.add(tail); speed = .5;
  } else if (k === 'bobr') { // bóbr: niski, płaski łuskowaty ogon, pomarańczowe siekacze
    const f = furM('bobr', '#6e4626'), tl = plain('bobrT', 0x3a2c24, .5);
    g.add(body([[0, -.32], [.18, -.26], [.25, -.05], [.24, .14], [.17, .28], [0, .34]], f, .95, 1)).children.at(-1).position.y = .26;
    head = new THREE.Group(); head.position.set(.33, .3, 0); g.add(head);
    head.add(sph(.14, f, 0, 0, 0, 1.15, .95, 1)); head.add(sph(.03, dark, .16, .01, 0)); head.add(mk(new THREE.BoxGeometry(.02, .05, .045), plain('teeth', 0xf09a2a, .4), .15, -.07, 0));
    for (const s of [-1, 1]) head.add(sph(.03, f, -.04, .1, s * .09));
    eyes(head, [[.09, .05, .08], [.09, .05, -.08]], .017);
    legs = quadLegs(g, [.18, -.15], [.13, -.13], .14, [[0, 0], [.05, 0], [.05, .14]], f);
    tail = mk(new THREE.CylinderGeometry(.13, .13, .03, 16), tl, -.45, .05, 0); tail.scale.set(1.5, 1, .8); g.add(tail); speed = .6;
  } else if (k === 'rys') { // ryś: cętkowany, pędzelki na uszach, krótki ogon, bokobrody
    const f = spotM('rys', '#c9975e', '#6a4428', false), lt = furM('rysL', '#eedfc4');
    g.add(body([[0, -.42], [.17, -.38], [.22, -.15], [.21, .15], [.19, .32], [0, .42]], f, 1, .85)).children.at(-1).position.y = .58;
    head = new THREE.Group(); head.position.set(.47, .72, 0); g.add(head);
    head.add(sph(.15, f, 0, 0, 0, 1, .92, 1)); head.add(sph(.08, lt, .1, -.05, 0, 1, .8, 1.2)); head.add(sph(.022, plain('rysN', 0xb06a6a, .4), .17, -.02, 0));
    for (const s of [-1, 1]) { const e = cone(.05, .13, f, -.02, .15, s * .08); e.rotation.x = s * .25; head.add(e); head.add(cone(.012, .08, dark, -.02, .25, s * .1)); const r = sph(.08, lt, -.01, -.06, s * .12, .6, 1, .7); head.add(r); }
    eyes(head, [[.12, .04, .065], [.12, .04, -.065]], .02);
    legs = quadLegs(g, [.28, -.28], [.11, -.11], .5, [[0, 0], [.05, 0], [.04, .05], [.045, .3], [.07, .5]], f);
    tail = sph(.06, f, -.45, .66, 0, 1.6, 1, 1); g.add(tail); g.add(sph(.04, dark, -.54, .67, 0)); speed = 1;
  } else if (k === 'strus') { // struś: czarne pióra, białe ogon i skrzydła, długa naga szyja, długie nogi
    const fb = furM('strusB', '#1d1c1e'), fw = furM('strusW', '#f2f0ea'), sk = plain('strusS', 0xe0a08a, .6);
    g.add(body([[0, -.45], [.3, -.4], [.42, -.1], [.4, .2], [.25, .38], [0, .42]], fb, .85, .9)).children.at(-1).position.y = 1.35;
    g.add(sph(.26, fw, -.48, 1.5, 0, 1, .8, 1.2)); for (const s of [-1, 1]) g.add(sph(.2, fw, -.1, 1.38, s * .36, 1.4, .7, .3));
    const nk = tube([[.33, 1.5, 0], [.42, 1.9, 0], [.4, 2.3, 0], [.46, 2.52, 0]], .055, sk, 14); g.add(nk);
    head = new THREE.Group(); head.position.set(.5, 2.55, 0); g.add(head);
    head.add(sph(.08, sk, 0, 0, 0, 1.2, .9, 1)); const bk = sph(.05, plain('beak', 0xe0b070, .5), .1, -.02, 0, 1.6, .4, 1); head.add(bk);
    eyes(head, [[.04, .02, .06], [.04, .02, -.06]], .022);
    legs = []; for (const s of [-1, 1]) legs.push(leg(g, 0, s * .16, 1.15, [[0, 0], [.05, 0], [.035, .06], [.03, .5], [.06, .62], [.1, 1.15]], sk, mk(new THREE.BoxGeometry(.2, .05, .09), sk, .06, -1.12, 0)));
    gait = 'biped'; speed = 1.4;
  } else if (k === 'mis') { // niedźwiedź polarny
    const w = furM('polar', '#f1efe4');
    g.add(body([[0, -.85], [.38, -.75], [.52, -.35], [.52, .15], [.46, .55], [0, .8]], w, .95, .95)).children.at(-1).position.y = .98;
    head = new THREE.Group(); head.position.set(.95, 1.05, 0); g.add(head);
    head.add(sph(.22, w, 0, 0, 0, 1.25, .9, .95)); const sn = sph(.13, w, .25, -.06, 0, 1.2, .8, .9); head.add(sn); head.add(sph(.045, dark, .39, -.03, 0, .8, .8, 1.2));
    for (const s of [-1, 1]) head.add(sph(.06, w, -.08, .17, s * .14, .7, 1, 1));
    eyes(head, [[.18, .07, .1], [.18, .07, -.1]], .02);
    legs = quadLegs(g, [.5, -.5], [.27, -.27], .72, [[0, 0], [.14, 0], [.14, .08], [.13, .4], [.18, .72]], w);
    tail = sph(.07, w, -.85, 1.05, 0); g.add(tail); speed = .55;
  } else if (k === 'wol') { // wół piżmowy: kudły do ziemi, rogi zakręcone w dół
    const f = furM('wol', '#3e2a1a'), lt = furM('wolL', '#b8a080'), horn = plain('horn', 0xd9c6a0, .5);
    g.add(body([[0, -.7], [.38, -.62], [.52, -.25], [.55, .15], [.5, .45], [0, .66]], f, 1.05, .95)).children.at(-1).position.y = 1.0;
    const skirt = mk(new THREE.CylinderGeometry(.5, .62, .7, 24, 1, true), f, 0, .5, 0); skirt.scale.set(1.35, 1, .9); g.add(skirt);
    g.add(sph(.3, lt, -.05, 1.42, 0, 1.6, .3, .8)); // jasne siodło
    head = new THREE.Group(); head.position.set(.74, 1.02, 0); head.scale.setScalar(1.3); g.add(head);
    head.add(body([[0, -.12], [.2, -.06], [.17, .2], [.12, .3], [0, .33]], f, 1, .9)); head.add(sph(.1, lt, .3, -.04, 0, .9, .8, 1));
    for (const s of [-1, 1]) head.add(tube([[-.02, .17, 0], [-.02, .18, s * .18], [.08, .02, s * .28], [.18, .05, s * .25]], .045, horn, 14, 8));
    eyes(head, [[.18, .05, .12], [.18, .05, -.12]], .02);
    legs = quadLegs(g, [.42, -.42], [.22, -.22], .55, [[0, 0], [.07, 0], [.07, .55]], lt);
    speed = .45;
  } else if (k === 'rosomak') { // rosomak: krępy, ciemny z jasnym pasem na bokach
    const f = furM('ros', '#3a2617'), lt = furM('rosL', '#b98f5c');
    g.add(body([[0, -.4], [.18, -.36], [.24, -.12], [.24, .12], [.2, .3], [0, .38]], f, .95, 1)).children.at(-1).position.y = .38;
    for (const s of [-1, 1]) { const st = sph(.22, lt, -.05, .42, s * .17, 1.6, .25, .2); g.add(st); }
    head = new THREE.Group(); head.position.set(.42, .44, 0); g.add(head);
    head.add(sph(.14, f, 0, 0, 0, 1.15, .9, 1)); head.add(sph(.07, lt, -.02, .08, 0, .6, .3, 1.3)); head.add(sph(.03, dark, .16, -.01, 0));
    for (const s of [-1, 1]) head.add(sph(.035, f, -.05, .1, s * .09));
    eyes(head, [[.1, .03, .07], [.1, .03, -.07]], .018);
    legs = quadLegs(g, [.22, -.22], [.13, -.13], .3, [[0, 0], [.06, 0], [.055, .3]], f);
    tail = sph(.08, f, -.45, .4, 0, 1.8, .8, .8); g.add(tail); speed = .9;
  } else if (k === 'koala') { // koala: siedzi, wielkie puszyste uszy, czarny nos
    const f = furM('koala', '#9c9ca2'), lt = furM('koalaL', '#efefef');
    g.add(sph(.22, f, 0, .26, 0, .9, 1.15, 1)); g.add(sph(.14, lt, .1, .24, 0, .7, 1, 1));
    head = new THREE.Group(); head.position.set(.04, .6, 0); g.add(head);
    head.add(sph(.17, f, 0, 0, 0, 1, .92, 1.08)); head.add(sph(.05, dark, .16, -.03, 0, .7, 1.3, .9));
    for (const s of [-1, 1]) { head.add(sph(.1, f, -.02, .1, s * .19, .5, 1, 1)); head.add(sph(.07, lt, .02, .1, s * .2, .3, .8, .8)); }
    eyes(head, [[.13, .05, .08], [.13, .05, -.08]], .018);
    for (const s of [-1, 1]) { g.add(sph(.07, f, .18, .38, s * .12, 1.4, .7, .8)); g.add(sph(.08, f, .12, .08, s * .13, 1.3, .7, .9)); }
    gait = 'sit'; speed = 0;
  } else if (k === 'irbis') { // pantera śnieżna: jasna w rozetki, bardzo długi gruby ogon
    const f = spotM('irbis', '#dcdad4', '#4a4a50', true), lt = furM('irbL', '#f4f3ef');
    g.add(body([[0, -.5], [.18, -.45], [.23, -.15], [.22, .2], [.19, .4], [0, .5]], f, 1, .85)).children.at(-1).position.y = .55;
    head = new THREE.Group(); head.position.set(.56, .66, 0); g.add(head);
    head.add(sph(.15, f, 0, 0, 0, 1.05, .9, 1)); head.add(sph(.075, lt, .1, -.05, 0, 1, .8, 1.2)); head.add(sph(.022, plain('irbN', 0xc08a8a, .4), .17, -.02, 0));
    for (const s of [-1, 1]) { const e = sph(.045, f, -.03, .12, s * .09, .4, .9, .9); head.add(e); }
    eyes(head, [[.12, .04, .065], [.12, .04, -.065]], .02);
    legs = quadLegs(g, [.32, -.32], [.12, -.12], .48, [[0, 0], [.06, 0], [.045, .06], [.045, .3], [.07, .48]], f);
    tail = tube([[-.48, .58, 0], [-.85, .45, 0], [-1.15, .28, .05], [-1.32, .3, .12]], .075, f, 16, 10); g.add(tail); speed = 1;
  }
  g.traverse(o => { if (o.isMesh && o.castShadow !== false) o.castShadow = true; });
  return { group: g, legs, head, tail, gait, speed };
}
