// Postprocessing farmy 3D: miękkie cienie kontaktowe (SSAO), poświata (bloom),
// filmowe mapowanie tonów, gradacja kolorów, winieta i delikatne ziarno.
// Wszystko napisane od zera na samym Three.js (bez dodatków), z wariantem lżejszym dla telefonów.
import * as THREE from '../../lib/three/three.module.min.js';

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

export function makePost(renderer, scene, camera, opt = {}) {
  const low = !!opt.low;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(geo); quad.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const run = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(qs, qc); };
  const sm = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const rt = (o = {}) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });

  const depthTex = new THREE.DepthTexture(1, 1); depthTex.type = THREE.UnsignedIntType;
  const sceneRT = rt({ depthBuffer: true, depthTexture: depthTex, samples: low ? 0 : 4 });
  const aoA = rt({ type: THREE.UnsignedByteType }), aoB = rt({ type: THREE.UnsignedByteType });
  const LV = 4, bl = [], blT = []; for (let i = 0; i < LV; i++) { bl.push(rt()); blT.push(rt()); }

  // --- SSAO z samej głębi (normalne z pochodnych) ---
  const ao = sm(`precision highp float;varying vec2 vUv;uniform sampler2D tD;uniform mat4 pInv;uniform mat4 pr;uniform vec2 res,fres;uniform float rad,str;
vec3 vp(vec2 uv){float d=texture2D(tD,uv).x;vec4 c=pInv*vec4(uv*2.-1.,d*2.-1.,1.);return c.xyz/c.w;}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float d=texture2D(tD,vUv).x;if(d>=.9999){gl_FragColor=vec4(1.);return;}
vec3 P=vp(vUv);vec2 tx=1./fres;vec3 r1=vp(vUv+vec2(tx.x,0.))-P,l1=P-vp(vUv-vec2(tx.x,0.)),u1=vp(vUv+vec2(0.,tx.y))-P,d1=P-vp(vUv-vec2(0.,tx.y));
vec3 ddx=abs(r1.z)<abs(l1.z)?r1:l1,ddy=abs(u1.z)<abs(d1.z)?u1:d1;vec3 N=normalize(cross(ddx,ddy));
float rs=rad*pr[1][1]/(-P.z)*.5;vec2 fc=floor(mod(gl_FragCoord.xy,4.));float a0=(fc.x+fc.y*4.+h(fc)*.5)/16.*6.283;float s=0.;const int NS=${low ? 8 : 14};
for(int i=0;i<NS;i++){float t=(float(i)+.5)/float(NS);float an=a0+float(i)*2.39996;vec2 o=vec2(cos(an),sin(an))*t*rs;o.x*=res.y/res.x;
vec3 Q=vp(vUv+o);vec3 v=Q-P;float l=length(v);s+=max(0.,dot(N,v/max(l,1e-4))-.12)*(1.-smoothstep(rad*.4,rad,l));}
float A=clamp(1.-s*str*2./float(NS),0.,1.);gl_FragColor=vec4(vec3(A),1.);}`,
  { tD: { value: depthTex }, pInv: { value: new THREE.Matrix4() }, pr: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2() }, fres: { value: new THREE.Vector2() }, rad: { value: opt.aoRadius ?? 1.1 }, str: { value: opt.aoStrength ?? 1.4 } });
  ao.extensions = { derivatives: true };
  const aoBlur = sm(`varying vec2 vUv;uniform sampler2D t,tD;uniform vec2 dir;uniform float n,f;
float ld(float d){return n*f/(f-d*(f-n));}
void main(){float c=ld(texture2D(tD,vUv).x);float s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 uv=vUv+dir*float(i);float dd=ld(texture2D(tD,uv).x);float k=exp(-abs(dd-c)*3./max(c*.05,.05))*(1.-abs(float(i))/4.5);s+=texture2D(t,uv).r*k;w+=k;}gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.);}`,
  { t: { value: null }, tD: { value: depthTex }, dir: { value: new THREE.Vector2() }, n: { value: camera.near }, f: { value: camera.far } });

  // --- bloom: jasne fragmenty, potem coraz mniejsze rozmycia ---
  const bright = sm(`varying vec2 vUv;uniform sampler2D t;uniform float th;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th*1.8,l),1.);}`, { t: { value: null }, th: { value: opt.bloomTh ?? 1.0 } });
  const blur = sm(`varying vec2 vUv;uniform sampler2D t;uniform vec2 dir;void main(){vec3 s=texture2D(t,vUv).rgb*.227;
s+=(texture2D(t,vUv+dir*1.385).rgb+texture2D(t,vUv-dir*1.385).rgb)*.316;s+=(texture2D(t,vUv+dir*3.23).rgb+texture2D(t,vUv-dir*3.23).rgb)*.0703;gl_FragColor=vec4(s,1.);}`, { t: { value: null }, dir: { value: new THREE.Vector2() } });

  // --- złożenie, tony, kolory ---
  const fin = sm(`precision highp float;varying vec2 vUv;uniform sampler2D t,tA,b0,b1,b2,b3;uniform float ex,bs,aoK,vg,sat,con,tm,tt,dbg;uniform sampler2D tD;uniform vec3 tint;uniform vec2 res;
vec3 RRT(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 aces(vec3 c){const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));c=I*(c/.6);c=RRT(c);return clamp(O*c,0.,1.);}
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(t,vUv).rgb;float a=texture2D(tA,vUv).r;c*=mix(1.,a,aoK);
vec3 b=texture2D(b0,vUv).rgb*.6+texture2D(b1,vUv).rgb*.7+texture2D(b2,vUv).rgb*.8+texture2D(b3,vUv).rgb*.9;c+=b*bs;
c*=ex;c=tm>.5?neutral(c):aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=clamp((c-.5)*con+.5,0.,1.)*tint;
c=srgb(clamp(c,0.,1.));vec2 q=vUv-.5;c*=mix(1.,smoothstep(.85,.25,length(q*vec2(1.,.85))),vg);
c+=(fract(sin(dot(vUv*res+tt,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.5;gl_FragColor=vec4(c,1.);if(dbg>.5)gl_FragColor=vec4(vec3(a),1.);}`,
  { t: { value: sceneRT.texture }, tA: { value: aoB.texture }, b0: { value: bl[0].texture }, b1: { value: bl[1].texture }, b2: { value: bl[2].texture }, b3: { value: bl[3].texture },
    ex: { value: opt.exposure ?? 1 }, bs: { value: opt.bloom ?? .35 }, aoK: { value: opt.ao ?? .85 }, vg: { value: opt.vignette ?? .35 }, sat: { value: opt.sat ?? 1.1 }, con: { value: opt.contrast ?? 1.04 },
    tm: { value: opt.neutral ? 1 : 0 }, dbg: { value: 0 }, tD: { value: depthTex }, tint: { value: new THREE.Color(opt.tint ?? 0xffffff) }, res: { value: new THREE.Vector2() }, tt: { value: 0 } });

  let W = 1, H = 1;
  function setSize(w, h) {
    W = w; H = h; sceneRT.setSize(w, h);
    const aw = Math.max(1, w >> 1), ah = Math.max(1, h >> 1); aoA.setSize(aw, ah); aoB.setSize(aw, ah);
    for (let i = 0; i < LV; i++) { const s = 2 << i; bl[i].setSize(Math.max(1, w / s | 0), Math.max(1, h / s | 0)); blT[i].setSize(Math.max(1, w / s | 0), Math.max(1, h / s | 0)); }
    ao.uniforms.res.value.set(aw, ah); ao.uniforms.fres.value.set(w, h); fin.uniforms.res.value.set(w, h);
  }
  function render() {
    renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    const U = fin.uniforms;
    if (U.aoK.value > 0) {
      ao.uniforms.pInv.value.copy(camera.projectionMatrixInverse); ao.uniforms.pr.value.copy(camera.projectionMatrix);
      run(ao, aoA);
      aoBlur.uniforms.t.value = aoA.texture; aoBlur.uniforms.dir.value.set(1 / aoA.width, 0); run(aoBlur, aoB);
      aoBlur.uniforms.t.value = aoB.texture; aoBlur.uniforms.dir.value.set(0, 1 / aoA.height); run(aoBlur, aoA);
      U.tA.value = aoA.texture;
    }
    bright.uniforms.t.value = sceneRT.texture; run(bright, bl[0]);
    for (let i = 0; i < LV; i++) {
      if (i > 0) { blur.uniforms.t.value = bl[i - 1].texture; blur.uniforms.dir.value.set(.5 / bl[i - 1].width, .5 / bl[i - 1].height); run(blur, bl[i]); }
      blur.uniforms.t.value = bl[i].texture; blur.uniforms.dir.value.set(1 / bl[i].width, 0); run(blur, blT[i]);
      blur.uniforms.t.value = blT[i].texture; blur.uniforms.dir.value.set(0, 1 / bl[i].height); run(blur, bl[i]);
    }
    U.tt.value = (U.tt.value + 1.37) % 1000;
    run(fin, null);
  }
  function dispose() { [sceneRT, aoA, aoB, ...bl, ...blT].forEach(r => r.dispose()); depthTex.dispose(); [ao, aoBlur, bright, blur, fin].forEach(m => m.dispose()); geo.dispose(); }
  return { setSize, render, dispose, uniforms: fin.uniforms, aoUniforms: ao.uniforms };
}
