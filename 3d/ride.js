/* Co-Ride : une ville, des embouteillages et l'algorithme A* qui cherche le trajet le plus rapide */
import * as T from './three.vendor.js';
const N = 12, G = 11, S = 1.1, px = i => (i - 5) * S, pz = j => (j - 6) * S + S / 2, JAM = 5;
export const smooth = x => x * x * x * (x * (x * 6 - 15) + 10), clamp = x => Math.min(1, Math.max(0, x));

export function vehicle(color, glow) {
  const g = new T.Group(), body = new T.MeshPhysicalMaterial({ color, roughness: .3, metalness: .25, clearcoat: 1 }), dark = new T.MeshStandardMaterial({ color: '#0a0d13', roughness: .2 });
  const box = (w, h, d, m, x, y, z) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); g.add(k); };
  box(.82, .24, 1.7, body, 0, .3, 0); box(.7, .22, .86, dark, 0, .52, -.08); box(.66, .05, .74, body, 0, .65, -.08);
  for (const x of [-.4, .4]) for (const z of [-.52, .52]) { const k = new T.Mesh(new T.CylinderGeometry(.17, .17, .13, 18), dark); k.rotation.z = Math.PI / 2; k.position.set(x, .17, z); g.add(k); }
  const lamp = new T.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false }), tail = new T.MeshBasicMaterial({ color: '#ff4b3e', toneMapped: false });
  for (const x of [-.28, .28]) { box(.18, .08, .03, lamp, x, .32, .86); box(.18, .08, .03, tail, x, .32, -.86); }
  if (glow) { const l = new T.PointLight(glow, 3, 2.5); l.position.y = 1.2; g.add(l); }
  return g;
}

export function ride(say) {
  const group = new T.Group(), ob = new T.Object3D(), col = new T.Color(), api = { group, playing: false };
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), new T.MeshStandardMaterial({ color: '#22324a', roughness: .55, metalness: .2 }), G * G);
  const flat = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
  const jams = new T.InstancedMesh(new T.BoxGeometry(1, .03, 1), flat('#ff5b4a'), 40);
  const dots = new T.InstancedMesh(new T.CylinderGeometry(.1, .1, .04, 14), flat('#ffffff'), N * N);
  const segs = new T.InstancedMesh(new T.BoxGeometry(1, .1, 1), flat('#4be08a'), 60);
  const pin = new T.Mesh(new T.SphereGeometry(.17, 24, 16), flat('#f5f2ea')), car = vehicle('#ffffff', '#4be08a'); car.scale.setScalar(.3);
  for (const m of [jams, dots, segs]) m.frustumCulled = false; blocks.frustumCulled = false;
  group.add(blocks, jams, dots, segs, pin, car);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, tall = Array.from({ length: G * G }, () => .08 + rnd() ** 2.6 * .62);
  let heavy = new Set(), from = 5 * N + 3, goal = 0, order = [], route = [], phase = 'wait', clock = 0, shown = 0, len = 0, gone = 0, info = '';
  const edge = (a, b) => a < b ? a + '-' + b : b + '-' + a, P = n => [px(n % N), pz(Math.floor(n / N))];
  const near = n => { const i = n % N, j = Math.floor(n / N); return [i > 0 && n - 1, i < N - 1 && n + 1, j > 0 && n - N, j < N - 1 && n + N].filter(x => x !== false); };
  const put = (mesh, i, x, y, z, a, b) => { ob.position.set(x, y, z); ob.scale.set(a, 1, b); ob.rotation.set(0, 0, 0); ob.updateMatrix(); mesh.setMatrixAt(i, ob.matrix); };

  api.traffic = () => {
    heavy = new Set(); while (heavy.size < 40) { const n = Math.floor(Math.random() * N * N), k = near(n); heavy.add(edge(n, k[Math.floor(Math.random() * k.length)])); }
    [...heavy].forEach((e, i) => { const [a, b] = e.split('-').map(Number), [x, z] = P(a), [X, Z] = P(b); put(jams, i, (x + X) / 2, .02, (z + Z) / 2, Math.abs(X - x) * .72 + .07, Math.abs(Z - z) * .72 + .07); });
    jams.instanceMatrix.needsUpdate = true;
  };

  function search(a, b, blind) {
    const h = n => blind ? 0 : Math.abs(n % N - b % N) + Math.abs(Math.floor(n / N) - Math.floor(b / N)), g = { [a]: 0 }, prev = {}, open = [a], done = new Set(), seen = [];
    while (open.length) {
      open.sort((x, y) => g[x] + h(x) - g[y] - h(y) || h(x) - h(y)); const n = open.shift(); if (done.has(n)) continue; done.add(n); seen.push(n);
      if (n === b) break;
      for (const k of near(n)) { const c = g[n] + (heavy.has(edge(n, k)) ? JAM : 1); if (c < (g[k] ?? Infinity)) { g[k] = c; prev[k] = n; open.push(k); } }
    }
    const path = [b]; while (path[0] !== a) path.unshift(prev[path[0]]); return { path, seen };
  }
  function draw(L) {
    let i = 0, left = L;
    for (let k = 1; k < route.length && left > 0; k++) { const [x, z] = route[k - 1], [X, Z] = route[k], d = Math.hypot(X - x, Z - z); if (!d) continue; const f = Math.min(1, left / d), ex = x + (X - x) * f, ez = z + (Z - z) * f; put(segs, i++, (x + ex) / 2, .07, (z + ez) / 2, Math.abs(ex - x) + .14, Math.abs(ez - z) + .14); left -= d; }
    segs.count = i; segs.instanceMatrix.needsUpdate = true;
  }
  function along(L) { let left = L; for (let k = 1; k < route.length; k++) { const [x, z] = route[k - 1], [X, Z] = route[k], d = Math.hypot(X - x, Z - z); if (left <= d && d) return [x + (X - x) * left / d, z + (Z - z) * left / d, Math.atan2(X - x, Z - z), k]; left -= d; } const e = route[route.length - 1]; return [...e, null, route.length - 1]; }

  api.go = to => {
    let start = from, head = [];
    if (phase === 'drive') { const [x, z, , k] = along(gone); start = path[Math.min(k + skip, path.length - 1)]; head = [[x, z]]; }
    if (to === start) return; goal = to;
    const r = search(start, to); path = r.path; skip = head.length ? -1 : 0; order = r.seen; route = [...head, ...path.map(P)];
    len = route.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - route[i][0], p[1] - route[i][1]), 0);
    const red = path.slice(1).filter((n, i) => heavy.has(edge(n, path[i]))).length;
    const other = search(start, to, true).seen.length;
    info = `${path.length - 1} rue${path.length > 2 ? 's' : ''}, ${red ? red + ' embouteillage' + (red > 1 ? 's' : '') : 'aucun embouteillage'}. A* a exploré ${order.length} carrefours, Dijkstra en aurait exploré ${other}`;
    for (let i = 0; i < N * N; i++) put(dots, i, 0, -9, 0, 0, 0); dots.instanceMatrix.needsUpdate = true;
    const [gx, gz] = P(to); pin.position.set(gx, .2, gz); segs.count = 0; shown = 0; gone = 0; clock = 0; phase = 'explore'; say('A* explore la ville…');
  };
  let path = [from], skip = 0;
  api.random = () => { let n; do n = Math.floor(Math.random() * N * N); while (Math.abs(n % N - from % N) + Math.abs(Math.floor(n / N) - Math.floor(from / N)) < 7); api.go(n); };
  api.pick = (x, z) => { const i = Math.round(x / S + 5), j = Math.round((z - S / 2) / S + 6); if (i < 0 || j < 0 || i >= N || j >= N) return; api.go(j * N + i); };

  let last = -1;
  api.tick = (dt, e) => {
    if (Math.abs(e - last) > .0004) {                     // la ville sort du sol
      last = e;
      for (let j = 0; j < G * G; j++) { const x = j % G - 5, z = Math.floor(j / G) - 5, g = smooth(clamp(e * 2.2 - Math.hypot(x, z) * .17)); ob.position.set(x * S + S / 2, 0, z * S); ob.rotation.set(0, 0, 0); ob.scale.set(.8 * g + .0001, tall[j] * g + .0001, .8 * g + .0001); ob.updateMatrix(); blocks.setMatrixAt(j, ob.matrix); }
      blocks.instanceMatrix.needsUpdate = true;
    }
    for (const m of [jams, dots, segs, pin, car]) m.visible = e > .8;
    if (e < .8) return;
    clock += dt;
    if (phase === 'explore') {
      const to = Math.min(order.length, Math.floor(clock * 70));
      for (; shown < to; shown++) { const [x, z] = P(order[shown]); put(dots, shown, x, .06, z, 1, 1); dots.setColorAt(shown, col.setHSL(.6 - shown / order.length * .12, .95, .68)); }
      dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      if (shown === order.length) { phase = 'trace'; clock = 0; say(info); }
    } else if (phase === 'trace') { draw(len * clamp(clock / .7)); if (clock > .75) phase = 'drive'; }
    else if (phase === 'drive') {
      gone += dt * 2.6; const [x, z, a] = along(gone); car.position.set(x, .02, z);
      if (a !== null) { let d = (a - car.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; car.rotation.y += d * Math.min(1, dt * 12); }
      if (gone >= len) { from = goal; phase = 'wait'; clock = 0; }
    } else if (!api.playing && clock > 1.4) api.random();
    pin.position.y = .22 + Math.abs(Math.sin(performance.now() / 400)) * .15;
  };
  const [x, z] = P(from); car.position.set(x, .02, z); api.traffic(); segs.count = 0; for (let i = 0; i < N * N; i++) put(dots, i, 0, -9, 0, 0, 0); pin.position.set(x, .2, z);
  return api;
}
