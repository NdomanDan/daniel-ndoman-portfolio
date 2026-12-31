import * as T from './three.vendor.js';
import { glyphs } from './glyphs.js';
import { piano } from './piano.js';
import { ride, smooth, clamp } from './ride.js';
import { park } from './park.js';
import { terminal } from './terminal.js';
import { arch, LAYERS } from './arch.js';
import { studio } from './studio.js';

/* Titre : une lettre = un élément animé en 3D */
let n = 0;
document.querySelector('h1').innerHTML = ['Daniel', "N'Doman"].map(w =>
  `<span aria-hidden="true">${[...w].map(c => `<i style="--i:${n++}">${c}</i>`).join('')}</span>`).join('');

/* Portrait qui suit le pointeur */
const card = document.querySelector('.card');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!still) card.addEventListener('pointermove', e => {
  const b = card.getBoundingClientRect(), s = card.firstElementChild.style;
  s.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 26 + 'deg');
  s.setProperty('--rx', ((e.clientY - b.top) / b.height - .5) * -18 + 'deg');
});

const SCREENS = [
  [['Chant', 'nona-chant'], ['Accueil', 'nona-accueil'], ['Musique', 'nona-musique']],
  [['Carte', 'ride-carte'], ['Publier', 'ride-publier'], ['Historique', 'ride-historique']],
  [['Facture', 'park-facture'], ['Attribution', 'park-attribution-place'], ['Véhicule', 'park-ajout-vehicule']]
];

/* Pages : une seule est affichée, l'adresse (#nona…) dit laquelle */
const secs = [...document.querySelectorAll('section')], links = [...document.querySelectorAll('nav a')];
let page = -1, mode = null, kind = null;                      // mode : démo jouable en cours (id de la page)
const bar = document.querySelector('#play'), say = (id, t) => { if (mode === id || kind + id === mode) bar.querySelector('output').textContent = t; };
function quit() { mode = kind = null; document.body.classList.remove('play'); bar.hidden = true; secs[page].inert = false; onMode(); secs[page].querySelector('[data-play]')?.focus({ preventScroll: true }); }
let onMode = () => {};
const show = id => { if (location.hash !== '#' + id) { history.pushState(null, '', '#' + id); go(); } };
function go() {
  if (mode) quit();
  const id = location.hash.slice(1), to = Math.max(0, secs.findIndex(x => x.id === id));
  if (to === page) return;
  const first = page < 0;
  document.documentElement.style.setProperty('--dir', to > page ? 1 : -1);
  secs[to].classList.add('pre'); secs[to].offsetWidth; secs[to].classList.remove('pre');
  secs.forEach((x, i) => { x.classList.toggle('now', i === to); x.inert = i !== to; });
  secs[to].scrollTop = 0; scrollTo(0, 0); page = to;
  const menu = { coride: 'nona', parking: 'nona' }[secs[to].id] || secs[to].id;
  links.forEach(a => a.hash === '#' + menu ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!first) { const h = secs[to].querySelector('h1,h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
document.querySelector('#quit').addEventListener('click', quit); addEventListener('hashchange', go); go();
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault(); if (a.hash !== location.hash) { history.pushState(null, '', a.hash); go(); }
});
addEventListener('popstate', go);
addEventListener('keydown', e => {
  if (mode) { if (e.key === 'Escape') quit(); return; }
  if (document.querySelector('#term').open) return;
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (step && page > 0 && page < 4) document.querySelector(`#${secs[page].id} .pg a:${step > 0 ? 'last' : 'first'}-child`)?.click();
});
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(x => { x.setAttribute('aria-pressed', x === b); document.getElementById(x.dataset.t).hidden = x !== b; });
}));

const canvas = document.querySelector('#scene');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
catch { canvas.remove(); }
if (renderer) start();
else {                                                 // sans WebGL : images fixes
  document.documentElement.classList.add('flat'); terminal({ go: show, play: show });
  [['accueil', 'daniel-ndoman-900'], ['nona', 'nona-chant'], ['coride', 'ride-carte'], ['parking', 'park-facture']].forEach(([id, f]) => { const i = new Image(); i.src = '3d/' + f + '.webp'; i.alt = ''; i.className = 'still'; document.getElementById(id).append(i); });
}

function start() {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, .1, 60);
  camera.position.z = 12;
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const key = new T.DirectionalLight('#fff3e6', 2.2); key.position.set(4, 6, 7);
  const rim = new T.DirectionalLight('#6f9dff', 5); rim.position.set(-6, 2, -4);
  scene.add(key, rim);

  /* Textures */
  const loader = new T.TextureLoader(), cache = {};
  const tex = (name, ratio) => cache[name] ||= loader.load('3d/' + name + '.webp', t => {
    const r = t.image.width / t.image.height;           // recadrage « cover »
    if (r < ratio) { t.repeat.y = r / ratio; t.offset.y = 1 - t.repeat.y; }
    else { t.repeat.x = ratio / r; }
  });
  const prep = (name, ratio) => { const t = tex(name, ratio); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* Géométries */
  const rr = (w, h, r) => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
    s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
  };
  const slab = (w, h, r, d, b = .03) => {
    const g = new T.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 20 });
    g.translate(0, 0, -(d - 2 * b) / 2); return g;
  };
  const face = (w, h, r) => {
    const g = new T.ShapeGeometry(rr(w, h, r), 20), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    return g;
  };
  const metal = c => new T.MeshPhysicalMaterial({ color: c, metalness: .9, roughness: .32, clearcoat: .4, clearcoatRoughness: .3 });
  const black = new T.MeshStandardMaterial({ color: '#050608', roughness: .3 });
  const glass = new T.MeshPhysicalMaterial({ color: '#000', metalness: 0, roughness: .06, transparent: true, opacity: .16, depthWrite: false, specularIntensity: 1 });
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

  function phone(color, first) {
    const g = new T.Group(), m = metal(color), W = 1.76, H = 3.68, D = .19;
    add(g, slab(W, H, .29, D), m);
    add(g, face(W - .05, H - .05, .265), black, 0, 0, D / 2 + .001);
    const scr = add(g, face(W - .13, H - .13, .225), new T.MeshBasicMaterial({ map: prep(first, 1.63 / 3.55), toneMapped: false }), 0, 0, D / 2 + .004);
    add(g, face(W - .05, H - .05, .265), glass, 0, 0, D / 2 + .008);
    add(g, slab(.036, .5, .017, .07, .01), m, W / 2 + .008, .5); add(g, slab(.036, .28, .017, .07, .01), m, W / 2 + .008, 1.02);
    add(g, slab(.78, .82, .2, .07, .025), m, -.4, 1.32, -D / 2 - .02);
    for (const [x, y] of [[-.58, 1.5], [-.58, 1.14], [-.22, 1.32]]) {
      const l = add(g, new T.CylinderGeometry(.145, .15, .06, 32), black, x, y, -D / 2 - .07); l.rotation.x = Math.PI / 2;
      const r = add(g, new T.CylinderGeometry(.075, .075, .064, 24), new T.MeshPhysicalMaterial({ color: '#0b1c44', metalness: .6, roughness: .05, clearcoat: 1 }), x, y, -D / 2 - .072); r.rotation.x = Math.PI / 2;
    }
    g.userData.screen = scr; g.userData.ratio = 1.63 / 3.55; return g;
  }

  function laptop(first) {
    const g = new T.Group(), m = metal('#8d97a6'), W = 4.3, D = 2.9;
    const base = add(g, slab(W, D, .16, .13), m); base.rotation.x = -Math.PI / 2;
    const deck = new T.InstancedMesh(new T.BoxGeometry(.235, .035, .2), black, 70), o = new T.Object3D();
    for (let i = 0; i < 70; i++) { o.position.set((i % 14 - 6.5) * .275, .07, -.95 + Math.floor(i / 14) * .25); o.updateMatrix(); deck.setMatrixAt(i, o.matrix); }
    g.add(deck);
    const pad = add(g, face(1.35, .8, .06), new T.MeshStandardMaterial({ color: '#7c8695', metalness: .8, roughness: .45 }), 0, .067, .88); pad.rotation.x = -Math.PI / 2;
    const lid = new T.Group(); lid.position.set(0, .07, -D / 2 + .04); g.add(lid);
    const LH = 2.42; add(lid, slab(W, LH, .16, .08, .025), m, 0, LH / 2, -.02);
    add(lid, face(W - .06, LH - .06, .13), black, 0, LH / 2, .022);
    const scr = add(lid, face(4.06, 2.17, .05), new T.MeshBasicMaterial({ map: prep(first, 4.06 / 2.17), toneMapped: false }), 0, LH / 2 + .02, .026);
    g.userData.screen = scr; g.userData.ratio = 4.06 / 2.17; g.userData.lid = lid; return g;
  }

  const items = [phone('#d9a184', 'nona-chant'), phone('#3c5a55', 'ride-carte'), laptop('park-facture')];
  const wraps = items.map(i => { const w = new T.Group(); w.add(i); scene.add(w); return w; });

  /* NoNa : anneaux sonores */
  const RN = 26, SN = 180, pos = [], ring = [];
  for (let r = 0; r < RN; r++) for (let s = 0; s < SN; s++) for (const k of [s, s + 1]) { const a = k / SN * Math.PI * 2; pos.push(Math.cos(a), Math.sin(a), 0); ring.push(r / RN); }
  const rg = new T.BufferGeometry();
  rg.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); rg.setAttribute('ring', new T.BufferAttribute(new Float32Array(ring), 1));
  const rings = new T.LineSegments(rg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 }, e: { value: 0 }, l: { value: 3 } },
    vertexShader: `attribute float ring;uniform float t,a,e,l;varying float v,w;void main(){float g=atan(position.y,position.x);
      float n=sin(g*3.+t*1.3+ring*7.)*.5+sin(g*5.-t*1.9+ring*4.)*.3+sin(g*9.+t*2.6)*.12;
      float r=1.1+ring*2.1*(.6+.4*a)+n*.2*(.35+ring)+e*sin(g*floor(l)*2.+t*9.-ring*16.)*.34*(1.-ring*.6);vec3 p=vec3(position.xy*r,n*(.25+ring*.9));v=ring;w=n;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float a;varying float v,w;void main(){vec3 c=mix(vec3(1.,.55,.36),vec3(.44,.62,1.),v);gl_FragColor=vec4(c*(.75+.5*w),min(1.,a*(1.-v)*1.35));}`
  }));
  rings.frustumCulled = false; scene.add(rings);

  /* Modules jouables */
  const code = glyphs(), keys = piano(innerWidth <= 760, t => say('nona', t)), town = ride(t => say('coride', t)), lot = park(t => say('parking', t));
  const city = town.group; scene.add(code.mesh, keys.group, city, lot.group); keys.group.visible = lot.group.visible = false;

  /* Poses par section : x et y en fraction du demi-écran, rotation, échelle. Ordre : accueil, NoNa, Co-Ride, Parking, à propos, contact */
  const wide = [
    [[.3, -2.4, -3, .3, 2.6, .5, 1], [.42, 0, 0, .04, -.38, .03, 1.3], [1.5, .9, -3, .3, 1.6, .5, 1], [1.6, .9, -4, 0, 3, 0, 1], [1.7, 1, -4, 0, 3, 0, 1], [.2, -2.6, -4, 0, 3, 0, 1]],
    [[.8, -2.6, -3, .3, -2.6, .5, 1], [1.55, -.5, -3, .4, -2.6, .3, 1], [.56, .1, .4, -.12, -.42, .02, 1.12], [-1.6, .8, -4, .2, 2, 0, 1], [-1.7, 1, -4, 0, 3, 0, 1], [.8, -2.6, -4, 0, 3, 0, 1]],
    [[.12, -2, -2, .3, .6, 0, .8, 0], [.3, -2.4, -2, .3, 1.5, 0, .8, 0], [.4, -2.2, -2, .5, 1.8, 0, .9, 0], [.42, -.32, 0, .26, -.42, 0, .98, 1], [.4, -2.6, -2, .4, -2, 0, .9, 0], [.6, -2.6, -3, .3, 2, 0, .72, 0]]
  ];
  const tall = [
    [[.3, -2.4, -3, .3, 2.6, .5, .7], [0, .32, 0, .04, -.34, .03, .7], [1.9, .9, -3, .3, 1.6, .5, .8], [2.2, .9, -4, 0, 3, 0, .8], [2.6, 1, -4, 0, 3, 0, .8], [.2, -2.6, -4, 0, 3, 0, .7]],
    [[.8, -2.6, -3, .3, -2.6, .5, .7], [2.2, -.5, -3, .4, -2.6, .3, .8], [0, .31, .3, -.1, -.4, .02, .67], [-2.4, .8, -4, .2, 2, 0, .8], [-2.6, 1, -4, 0, 3, 0, .8], [.8, -2.6, -4, 0, 3, 0, .7]],
    [[0, -2, -2, .3, .6, 0, .5, 0], [.3, -2.4, -2, .3, 1.5, 0, .5, 0], [.4, -2.2, -2, .5, 1.8, 0, .5, 0], [0, .16, 0, .3, -.38, 0, .54, 1], [.4, -2.6, -2, .4, -2, 0, .5, 0], [.6, -2.6, -3, .3, 2, 0, .46, 0]]
  ];

  /* Mobile : appareils réduits et recentrés dans l'espace libre au-dessus du texte.
     BASE = espace [haut, bas] en px pour lequel les poses « tall » ont été réglées (écran de 800 px) */
  /* Poses pendant une démo : l'appareil laisse la place */
  const played = { nona: [0, .5, -4, -.05, 0, 0, 1], coride: [2.4, .6, -3, .2, 2.5, .3, .9], parking: [0, 2.6, -5, .3, 0, 0, .9, 0] };
  const BASE = [[225, 610], [80, 435], [80, 435], [76, 480], null, [76, 490]];
  let fitted = tall, zones = [];
  function fit() {
    const H = canvas.clientHeight, k0 = H / 800;
    const spans = secs.map((s, i) => {
      if (!BASE[i]) return null;
      const top = i ? 80 : s.querySelector('h1').getBoundingClientRect().bottom + 14;
      return [top, s.querySelector(i ? '.k, h2' : '.sub').getBoundingClientRect().top - 14];
    });
    zones = spans;
    fitted = tall.map(dev => dev.map((q, i) => {
      if (!spans[i] || Math.abs(q[0]) > 1 || Math.abs(q[1]) > 1.5) return q;   // hors champ : ne pas rapprocher
      const [a, b] = spans[i], [c, d] = BASE[i], k = Math.min(1.15, Math.max(.35, (b - a) / (d - c)));
      const y = (a + b) / 2 + ((1 - q[1]) * 400 - (c + d) / 2) * k, o = [...q];
      o[0] = q[0] * Math.min(1, k); o[1] = 1 - 2 * y / H; o[6] = q[6] * Math.min(k / k0, innerWidth / H / (390 / 800) * 1.02); return o;
    }));
  }

  let vw, vh, small, dirty = true;
  function size() {
    const w = innerWidth, h = canvas.clientHeight; small = w <= 760;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    vh = Math.tan(Math.PI / 12) * 12; vw = vh * camera.aspect; dirty = true; fit(); code.u.px.value = h * renderer.getPixelRatio() / (2 * Math.tan(Math.PI / 12));
  }
  addEventListener('resize', size); size();

  /* Boutons d'écran : l'appareil fait un tour et change d'image quand il est de dos */
  const spin = [0, 0, 0], next = [null, null, null];
  document.querySelectorAll('.sc[data-d]').forEach(box => {
    const d = +box.dataset.d;
    SCREENS[d].forEach(([label, file], i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', i === 0);
      b.addEventListener('click', () => {
        box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
        const t = prep(file, items[d].userData.ratio);
        if (still) { items[d].userData.screen.material.map = t; dirty = true; setTimeout(() => dirty = true, 600); return; }
        next[d] = t; spin[d] = 1;
      });
      box.append(b);
    });
  });
  setTimeout(() => SCREENS.forEach((s, d) => s.forEach(([, f]) => prep(f, items[d].userData.ratio))), 1500);

  /* Pointeur : parallaxe, et glisser pour tourner */
  let mx = 0, my = 0, cx = 0, cy = 0, drag = null, yaw = 0, vyaw = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }
    if (drag !== null) { vyaw = (e.clientX - drag) * .009; yaw += vyaw; drag = e.clientX; }
  }, { passive: true });
  addEventListener('pointerdown', e => { if (!mode || e.target.closest('a,button,.card,dialog')) drag = e.clientX; });
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => drag = null);

  /* Démos : le doigt ou la souris est projeté dans le repère de la scène concernée */
  const p0 = new T.Vector3(), p1 = new T.Vector3();
  const local = (e, g, y) => {
    const x = e.clientX / innerWidth * 2 - 1, v = 1 - e.clientY / canvas.clientHeight * 2;
    g.updateWorldMatrix(true, false); p0.copy(camera.position); p1.set(x, v, .5).unproject(camera); g.worldToLocal(p0); g.worldToLocal(p1); p1.sub(p0);
    const k = (y - p0.y) / p1.y; return k > 0 ? [p0.x + p1.x * k, p0.z + p1.z * k] : null;
  };
  const DEMO = {
    nona: { text: 'Touchez les touches du piano, ou utilisez votre clavier', acts: [['Jouer un accord', () => keys.chord()], ['Chanter', async e => { const b = e.currentTarget; if (keys.listening()) { keys.hush(); b.textContent = 'Chanter'; say('nona', 'Micro coupé'); } else if (await keys.listen()) b.textContent = 'Couper le micro'; }]] },
    coride: { text: 'Touchez un carrefour : la voiture trouve le chemin le plus rapide', acts: [['Au hasard', () => town.random()], ['Changer le trafic', () => { town.traffic(); town.random(); }]] },
    parking: { text: '', acts: [['Garer au plus près', () => lot.nearest()]] }
  };
  const plans = {};
  function play(id, what) {
    if (mode) quit(); show(id);
    if (what === 'arch') { if (!plans[id]) { plans[id] = arch(id, t => say(id, t)); scene.add(plans[id].group); } }
    kind = what || null; mode = (what || '') + id; document.body.classList.add('play'); bar.hidden = false; secs[page].inert = true;
    const box = bar.querySelector('.acts'); box.replaceChildren(...(what === 'arch' ? [['Couche suivante', () => plans[id].select(plans[id].active + 1)]] : DEMO[id].acts).map(([t, f], i) => { const b = document.createElement('button'); b.className = 'bt ' + (i ? 'off' : 'on'); b.type = 'button'; b.textContent = t; b.onclick = f; return b; }));
    if (what === 'arch') plans[id].select(0); else { say(id, DEMO[id].text); if (id === 'parking') lot.start(); }
    onMode(); box.firstChild.focus({ preventScroll: true });
  }
  onMode = () => { if (mode !== 'nona') keys.hush(); town.playing = mode === 'coride'; dirty = true; };
  document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => play(b.dataset.play)));
  document.querySelectorAll('[data-arch]').forEach(b => b.addEventListener('click', () => play(b.dataset.arch, 'arch')));
  let fps = 60;
  terminal({ go: show, play, perf: () => [`${Math.round(fps)} images par seconde`, `${renderer.info.render.triangles.toLocaleString('fr')} triangles, ${renderer.info.render.points.toLocaleString('fr')} caractères`, `${renderer.info.render.calls} appels de dessin par image`] });
  const held = new Map();
  const touch = (e, first) => {
    if (!mode || e.target.closest?.('#play button,header,dialog')) return;
    if (mode === 'nona') { const q = local(e, keys.group, .2), i = q ? keys.at(...q) : -1; if (i !== held.get(e.pointerId)) { held.set(e.pointerId, i); if (i >= 0) keys.press(i); } }
    else if (kind === 'arch') { if (first) plans[secs[page].id].pick((g, y) => local(e, g, y)); }
    else if (first) { const q = local(e, mode === 'coride' ? city : lot.group, 0); if (q) (mode === 'coride' ? town : lot).pick(...q); }
  };
  addEventListener('pointerdown', e => touch(e, true));
  addEventListener('pointermove', e => { if (held.has(e.pointerId)) touch(e); });
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, e => held.delete(e.pointerId));
  addEventListener('keydown', e => { if (mode === 'nona' && !e.repeat && !e.ctrlKey && !e.metaKey) keys.key(e.code); });

  /* Signe tracé par les caractères selon la page */
  const desk = studio(innerWidth <= 760, still, () => dirty = true); scene.add(desk.group);
  const SHAPE = ['dust', 'dust', 'dust', 'dust', 'dust', 'at'], v3 = new T.Vector3(), mouse = { x: 9, y: 9, on: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / canvas.clientHeight * 2; mouse.on = 1; }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') mouse.on = 0; });
  let shape = -1, ko = 0, cp = 0, slow = 0, drawn = 0, qual = 1; const gp = [0, 0, 1];

  let seen = -1, intro = still ? 1 : 0;
  const cur = [0, 1, 2].map(d => [...(small ? fitted : wide)[d][page]]), on = secs.map((_, i) => +(i === page)), near = i => on[i], clock = new T.Clock(), lerp = (a, b, k) => a + (b - a) * k;

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05), t = still ? 2 : clock.elapsedTime;
    if (document.hidden) return;
    if (still && !mode) { if (seen === page && !dirty) return; seen = page; dirty = false; }
    /* Qualité adaptée : si l'image saccade, on réduit la définition */
    slow += (clock.oldDelta || dt) > .03 ? 1 : 0; if (++drawn === 90) { if (slow > 40 && qual > .55) { qual -= .2; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2) * qual); renderer.setSize(innerWidth, canvas.clientHeight, false); code.u.px.value = canvas.height / (2 * Math.tan(Math.PI / 12)); } drawn = slow = 0; }
    const ease = still ? 1 : 1 - Math.exp(-dt * 3.6);
    on.forEach((v, i) => on[i] = lerp(v, +(i === page), ease));
    intro = Math.min(1, intro + dt / 1.7); const ent = 1 - Math.pow(1 - intro, 4);
    cx += (mx - cx) * .06; cy += (my - cy) * .06;
    if (drag === null) { yaw += vyaw; vyaw *= .94; yaw *= .965; }
    const poses = small ? fitted : wide;
    items.forEach((it, d) => {
      (mode && d === page - 1 ? played[mode] || [0, 2.6, -5, .3, 2, 0, .8, 0] : poses[d][page]).forEach((v, j) => cur[d][j] = lerp(cur[d][j], v, ease));
      const q = cur[d], w = wraps[d];
      const f = still ? 0 : Math.sin(t * .9 + d * 1.8);
      w.position.set(q[0] * vw, q[1] * vh + f * .07 - (1 - ent) * 5, q[2]);
      w.rotation.set(q[3] + cy * .25 + f * .02, q[4] + cx * .5 + yaw + (1 - ent) * 4, q[5]);
      w.scale.setScalar(q[6]);
      if (spin[d] > 0) {
        spin[d] = Math.max(0, spin[d] - dt / 1.1); const s = smooth(1 - spin[d]);
        if (s > .5 && next[d]) { it.userData.screen.material.map = next[d]; next[d] = null; }
        it.rotation.y = s * Math.PI * 2;
      } else it.rotation.y = 0;
      if (it.userData.lid) it.userData.lid.rotation.x = lerp(Math.PI / 2, -.2, smooth(clamp(q[7] * 1.25 - .2)));
      w.visible = Math.abs(w.position.x) < vw + 4 && Math.abs(w.position.y) < vh + 4;
    });
    const n1 = near(1), h = 0, R = rings;
    R.visible = n1 + h > .01; R.material.uniforms.t.value = t; R.material.uniforms.a.value = kind === 'arch' ? n1 * .35 : n1; fps = lerp(fps, 1 / Math.max(dt, .001), .05); R.material.uniforms.e.value = keys.energy; R.material.uniforms.l.value = keys.lobes;
    const r0 = wraps[0].position; R.position.set(r0.x, r0.y, -1.6); R.rotation.set(-.25 + cy * .3, .3 + cx * .5, t * .05); R.scale.setScalar(small ? .62 : 1.05);

    const c = near(2); city.visible = c > .01 && kind !== 'arch'; cp = lerp(cp, mode === 'coride' ? 1 : 0, ease);
    if (city.visible) {
      const e = smooth(c);
      city.position.set(lerp(small ? 0 : .5, 0, cp) * vw, lerp(small ? .1 : -.42, .1, cp) * vh, -1.6 - (1 - e) * 3);
      city.rotation.set(lerp(.74, .98, cp), -.55 + (1 - c) * .9 + (cx * .25 + (still ? 0 : Math.sin(t * .15) * .08)) * (1 - cp), 0);
      city.scale.setScalar(lerp(small ? .4 : .82, small ? Math.min(.36, vw * .2) : .45, cp)); town.tick(still && !mode ? .5 : dt, e);
    }
    /* Piano et parking : arrivent du bas quand la démo commence */
    for (const [id, g, y, rx, ry, k] of [['nona', keys.group, small ? -.12 : -.1, .72, 0, small ? vw * 2 / 8.9 : .5], ['parking', lot.group, small ? .03 : .1, small ? .95 : .8, small ? -.35 : -.42, small ? vw * 2 / 10.6 : .58]]) {
      const o = g.userData.o = lerp(g.userData.o || 0, mode === id ? 1 : 0, ease); g.visible = o > .01;
      if (g.visible) { g.position.set(0, lerp(-2.4, y, o) * vh, 0); g.rotation.set(rx, ry + (1 - o) * 1.2, 0); g.scale.setScalar(k); (id === 'nona' ? keys : lot).tick(dt); }
    }
    for (const id in plans) {
      const a = plans[id], g = a.group, o = g.userData.o = lerp(g.userData.o || 0, mode === 'arch' + id ? 1 : 0, ease); g.visible = o > .02;
      if (g.visible) { g.position.set(0, (small ? .2 : .13) * vh - (1 - o) * 3, 0); g.rotation.set(.62, -.42 + cx * .4 + yaw + (1 - o) * 2 + (still ? 0 : Math.sin(t * .4) * .06), 0); g.scale.setScalar((small ? Math.min(.56, vw * 2 / 6.5) : .72) * (.4 + .6 * o)); a.tick(dt, o, t); }
    }
    /* Portrait et signe @ */
    const form = SHAPE[page]; if (shape !== form) { shape = form; code.to(form, still); }
    {                                                    // la photo et son éditeur de code
      const g = desk.group, on = page === 0 && !mode, was = g.userData.o || 0, o = g.userData.o = lerp(was, on ? 1 : 0, ease), z = zones[0], Hc = canvas.clientHeight;
      if (on && was < .01) desk.replay();
      g.visible = o > .01;
      if (g.visible && z) {
        const gk = small ? Math.min((z[1] - z[0]) / Hc * vh * 2 / 4.75, vw * 2 / 5.3) : Math.min(1, vw * .9 / 4.9), gy = small ? 1 - (z[0] + z[1]) / Hc : -.06;
        g.position.set(small ? 0 : vw * .95 - 2.45 * gk, gy * vh + (small ? .1 : .15) * gk, (o - 1) * 9); g.scale.setScalar(gk * (.6 + .4 * o));
        g.rotation.set(cy * .22, -.2 + cx * .5 + yaw * .7 + (1 - o) * 1.5 + (still ? 0 : Math.sin(t * .45) * .12), 0); desk.tick(dt);
      }
    }
    code.u.m.value = Math.min(1, code.u.m.value + dt / 1.9); code.u.t.value = t;
    {
      const big = page === 5, Hc = canvas.clientHeight, z = zones[page];
      let gx = .47, gy = 0, gk = .95;
      if (small && big && z) { gx = 0; gy = 1 - (z[0] + z[1]) / Hc; gk = Math.min((z[1] - z[0]) / Hc * vh * 2 / 4.2, vw * 2 / 4.9); }
      if (!big) { gx = gy = 0; gk = 1; }
      [gx * vw, gy * vh, gk].forEach((v, i) => gp[i] = lerp(gp[i], v, ease));
      code.mesh.position.set(gp[0], gp[1], 0); code.mesh.scale.setScalar(gp[2]);
      code.mesh.rotation.set(cy * .3, cx * .55 + yaw * .6 + (still ? 0 : Math.sin(t * .5) * (page === 5 ? .45 : .1)), 0);
      ko = lerp(ko, mouse.on && big && !still ? 1 : 0, .1);
      v3.set(mouse.x, mouse.y, .5).unproject(camera).sub(camera.position); v3.multiplyScalar(-camera.position.z / v3.z).add(camera.position); code.mesh.worldToLocal(v3); code.u.mouse.value.set(v3.x, v3.y, ko);
    }
    renderer.render(scene, camera);
  }
  tex('nona-chant', 1.63 / 3.55); document.fonts?.ready.then(size); addEventListener('load', () => { dirty = true; setTimeout(() => dirty = true, 800); });
  frame();
}
