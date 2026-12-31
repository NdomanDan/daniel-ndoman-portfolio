/* Caractères de code : poussière de fond, puis « @ » sur la page Contact. Le GPU déplace chaque signe. */
import * as T from './three.vendor.js';

const RAMP = '.:;,-=+*/<>i{}[]()?10x#%&$@';          // du moins dense au plus dense
export function glyphs(small) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '700 74px ui-monospace,Menlo,Consolas,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...RAMP].forEach((ch, i) => g.fillText(ch, i % 6 * 85.33 + 42.6, Math.floor(i / 6) * 85.33 + 44));
  const atlas = new T.CanvasTexture(c); atlas.flipY = false;

  const n = 8900, geo = new T.BufferGeometry(), arr = k => new Float32Array(n * k);
  const A = arr(3), B = arr(3), CA = arr(3), CB = arr(3), G = arr(1), S = arr(1);
  const shapes = { dust: { p: arr(3), c: arr(3) }, at: { p: arr(3), c: arr(3) } };

  // « @ » dessiné hors écran puis échantillonné
  const k = document.createElement('canvas'); k.width = k.height = 200; const q = k.getContext('2d', { willReadFrequently: true });
  q.font = '700 196px Arial,Helvetica,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('@', 100, 104);
  const px = q.getImageData(0, 0, 200, 200).data, ink = []; for (let i = 0; i < 40000; i++) if (px[i * 4 + 3] > 120) ink.push(i);

  for (let i = 0; i < n; i++) {
    const s = Math.random(); S[i] = s; G[i] = Math.floor(Math.random() * RAMP.length);
    const a = Math.random() * 6.283, r = 3 + Math.random() * 8;
    shapes.dust.p.set([Math.cos(a) * r, Math.sin(a) * r * .7, -8 + Math.random() * 4], i * 3);
    const f = Math.random() < .05 ? .3 : 0; shapes.dust.c.set([f * .44, f * .62, f], i * 3);
    const j = ink[Math.floor(i / n * ink.length)] ?? 0, z = Math.floor(Math.random() * 4) / 3 - .5, m = z + .5;
    shapes.at.p.set([(j % 200 - 100) * .022, (100 - Math.floor(j / 200)) * .022, z * .6], i * 3);
    shapes.at.c.set([.35 + m * .6, .5 + m * .42, 1 - m * .08], i * 3);
  }
  A.set(shapes.dust.p); CA.fill(0); B.set(shapes.dust.p); CB.set(shapes.dust.c);
  for (const [name, a, s] of [['position', A, 3], ['b', B, 3], ['ca', CA, 3], ['cb', CB, 3], ['g', G, 1], ['s', S, 1]]) geo.setAttribute(name, new T.BufferAttribute(a, s));
  const u = { t: { value: 0 }, m: { value: 1 }, px: { value: 1 }, size: { value: .055 }, atlas: { value: atlas }, mouse: { value: new T.Vector3(99, 99, 0) }, n: { value: RAMP.length } };
  const mesh = new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec3 b,ca,cb;attribute float g,s;uniform float t,m,px,size,n;uniform vec3 mouse;varying vec3 c;varying float k;
      void main(){float e=smoothstep(s*.45,s*.45+.55,m);vec3 p=mix(position,b,e);float w=sin(e*3.14159);
      p+=w*vec3(sin(s*40.+p.y*1.5),cos(s*53.+p.x*1.5),sin(s*91.)*1.6)*1.1;
      p.z+=sin(p.x*2.6+t*1.4)*.05*(1.-w);c=mix(ca,cb,e);
      
      vec2 d=p.xy-mouse.xy;float f=exp(-dot(d,d)*3.2)*mouse.z;p.xy+=normalize(d+.001)*f*.5;p.z+=f*1.1;
      c*=1.+f*.7;
      float tick=floor(t*5.+s*50.);float r=fract(sin(tick*12.9+s*78.2)*43758.5);
      k=r>.94||w>.15?floor(fract(r*91.7+s)*n):g;
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=size*length(modelMatrix[0].xyz)*px/-v.z;}`,
    fragmentShader: `uniform sampler2D atlas;varying vec3 c;varying float k;void main(){vec2 q=(vec2(mod(k,6.),floor(k/6.))+gl_PointCoord)/6.;
      float a=texture2D(atlas,q).a;float l=max(c.r,max(c.g,c.b));if(l<.02)discard;
      gl_FragColor=vec4(c,(a*.95+.2)*smoothstep(0.,.3,l));}`
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  let name = 'dust';
  return {
    mesh, u,
    to(next, instant) {
      if (next === name && !instant) return; name = next;
      const m = u.m.value;
      for (let i = 0; i < n; i++) {
        const x = Math.min(1, Math.max(0, (m - S[i] * .45) / .55)), e = x * x * (3 - 2 * x);
        for (let j = i * 3; j < i * 3 + 3; j++) { A[j] += (B[j] - A[j]) * e; CA[j] += (CB[j] - CA[j]) * e; }
      }
      B.set(shapes[next].p); CB.set(shapes[next].c);
      for (const a of ['position', 'b', 'ca', 'cb']) geo.attributes[a].needsUpdate = true;
      u.m.value = instant ? 1 : 0;
    }
  };
}
