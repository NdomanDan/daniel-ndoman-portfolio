/* Accueil : la photo sort d'un éditeur de code, sur plusieurs profondeurs */
import * as T from './three.vendor.js';
const LARGE = ["const daniel = {", "  ville: 'Abidjan',", "  mobile: [", "    'Flutter',", "    'Kotlin'", "  ],", "  web: [", "    'Laravel',", "    'PHP'", "  ],", "  design: 'Figma',", "  projets: 3", "};", "", "export default daniel;"];
const COURT = ["const daniel = {", "  ville:", "   'Abidjan',", "  mobile:", "   'Flutter',", "  web:", "   'Laravel'", "};"];
const MONO = 'ui-monospace,Menlo,Consolas,monospace';
const HINTS = [['concevoir()', 'interfaces'], ['coder()', 'web et mobile'], ['livrer()', '3 projets']];

export function studio(small, still, redraw) {
  const CODE = small ? COURT : LARGE, TOTAL = CODE.join('\n').length, F = small ? 52 : 33, STEP = small ? 88 : 48;   // moins de lignes, plus grandes, sur téléphone
  const group = new T.Group(), api = { group };
  const plane = (w, h, mat, x, y, z, o) => { const m = new T.Mesh(new T.BufferGeometry(), mat); m.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0]), 3)); m.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); m.geometry.setIndex([0, 1, 2, 0, 2, 3]); m.position.set(x, y, z); m.renderOrder = 10 + o; group.add(m); return m; };
  const board = (w, h, cw, x, y, z, o) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = Math.round(cw * h / w); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const m = plane(w, h, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), x, y, z, o); return { g: c.getContext('2d'), w: cw, h: c.height, map, m };
  };
  const card = (g, x, y, w, h, r, fill, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.stroke(); } };

  /* 1. halo, 2. fenêtre, 3. photo, 4. barre d'état, 5. autocomplétion */
  const halo = board(6.4, 6.4, 256, .15, .5, -.6, 1), hg = halo.g.createRadialGradient(128, 128, 0, 128, 128, 128);
  hg.addColorStop(0, '#4d7fe08c'); hg.addColorStop(.5, '#3563b838'); hg.addColorStop(1, '#3563b800'); halo.g.fillStyle = hg; halo.g.fillRect(0, 0, 256, 256);
  const win = board(4.7, 3.55, 1200, 0, -.62, 0, 2), foot = board(4.7, .3, 1200, 0, -2.27, .62, 4), hint = small ? board(1.75, 1.32, 440, 1.32, -1.5, 1, 5) : board(2.05, 1.06, 640, 1.02, -1.66, 1.1, 5);

  function editor(n) {
    const { g, w, h } = win; g.clearRect(0, 0, w, h); card(g, 2, 2, w - 4, h - 4, 34, '#14213a', '#5b7fc0');
    g.save(); g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 32); g.clip(); g.fillStyle = '#1d2e4e'; g.fillRect(0, 0, w, 74); g.restore();
    ['#ff6b5e', '#f5bf4f', '#5fce73'].forEach((c, i) => { g.beginPath(); g.arc(46 + i * 38, 38, 11, 0, 7); g.fillStyle = c; g.fill(); });
    g.font = `500 28px ${MONO}`; g.fillStyle = '#d5dfee'; g.fillText('daniel.js', 180, 48);
    g.font = `500 ${F}px ${MONO}`; const cw = g.measureText('0').width; let left = n;
    CODE.forEach((l, i) => {
      const y = (small ? 160 : 130) + i * STEP; if (left < 0) return; g.fillStyle = '#5d7295'; if (!small) g.fillText(String(i + 1).padStart(2), 28, y);
      const s = l.slice(0, left); let x = small ? 36 : 96;
      for (const [k] of s.matchAll(/'[^']*'?|\b(?:const|export|default)\b|\w+(?=:)|\w+|\s+|./g)) { g.fillStyle = k[0] === "'" ? '#8fe0ab' : /^(const|export|default)$/.test(k) ? '#ff9d78' : /^\d/.test(k) ? '#f5c66b' : /^\w/.test(k) ? '#8fb4ff' : '#c5d2e6'; g.fillText(k, x, y); x += k.length * cw; }
      if (left <= l.length) { g.fillStyle = '#f5f2ea'; g.fillRect(x + 2, y - F * .85, F / 8, F * 1.1); } left -= l.length + 1;
    });
    win.map.needsUpdate = true;
  }
  { const { g, w, h } = foot; g.beginPath(); g.roundRect(2, 0, w - 4, h - 2, [0, 0, 34, 34]); g.fillStyle = '#6f9dff'; g.fill(); g.fillStyle = '#0b111a'; g.font = '700 32px Arial'; g.textBaseline = 'middle'; g.fillText('main', 44, h / 2); g.fillText('0 erreur', 160, h / 2); foot.map.needsUpdate = true; }
  function complete(k) {
    const { g, w, h } = hint; g.clearRect(0, 0, w, h); card(g, 3, 3, w - 6, h - 6, 22, '#0b1424f5', '#6f9dff');
    HINTS.forEach(([a, b], i) => { const y = 14 + i * 101; if (i === k) card(g, 14, y, w - 28, 98, 14, '#2a4d92'); g.textBaseline = 'middle'; g.font = `700 ${small ? 50 : 36}px ${MONO}`; g.fillStyle = i === k ? '#ffffff' : '#a9c4ff'; g.fillText(a, 36, y + 50); if (small) return; g.font = '500 30px Arial'; g.fillStyle = '#d5dfee'; g.textAlign = 'right'; g.fillText(b, w - 34, y + 51); g.textAlign = 'left'; });
    hint.map.needsUpdate = true;
  }

  /* Photo : une ligne de balayage la construit, des pixels jusqu'à la netteté */
  const u = { map: { value: null }, r: { value: still ? 1.4 : -.1 }, t: { value: 0 } };
  new T.TextureLoader().load('3d/daniel-detoure.webp', x => { x.anisotropy = 8; u.map.value = x; redraw(); });
  const photo = plane(4, 5, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float r,t;varying vec2 q;void main(){
      float line=r*1.3-.1,d=line-q.y;if(d<0.)discard;
      float s=mix(22.,150.,clamp(d*3.2,0.,1.));vec2 grid=vec2(s*.8,s),p=d<.32?(floor(q*grid)+.5)/grid:q;
      vec4 c=texture2D(map,p);float g=smoothstep(.3,0.,d);
      c.rgb=mix(c.rgb,vec3(.44,.62,1.)*(.35+dot(c.rgb,vec3(.33))),g*.85)+vec3(.5,.7,1.)*smoothstep(.012,0.,d);
      if(c.a<.01)discard;gl_FragColor=c;}` }), .08, .08, .5, 3);
  photo.visible = false;

  let typed = -1, clock = 0, pick = -1;
  api.replay = () => { if (!still) { u.r.value = -.1; clock = 0; typed = -1; } };
  api.tick = dt => {
    photo.visible = !!u.map.value; if (photo.visible) { clock += dt; if (u.r.value < 1.4) u.r.value += dt * .55; }
    const n = still ? TOTAL + 1 : Math.min(TOTAL + 1, Math.floor(clock * 26 / 2) * 2); if (n !== typed) editor(typed = n);
    const k = still ? 0 : Math.floor(clock / 1.6) % 3; if (k !== pick) complete(pick = k);
    const o = still ? 1 : Math.min(1, Math.max(0, (clock - 1.6) * 2)); hint.m.material.opacity = o; hint.m.position.z = 1.15 + (1 - o) * 1.2;
  };
  document.fonts?.ready.then(() => { typed = pick = -1; redraw(); });
  return api;
}
