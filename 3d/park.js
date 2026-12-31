/* Parking_auto : attribuer et libérer des places */
import * as T from './three.vendor.js';
import { vehicle } from './ride.js';
const COLORS = ['#e9544b', '#f2f0ea', '#3f7bff', '#f0b33c', '#7c8aa0', '#39b37a'], V = (x, z) => new T.Vector3(x, 0, z);
export function park(say) {
  const group = new T.Group(), slots = [], api = { group }; let made = 0;
  const box = (w, h, d, c, x, y, z, basic) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), basic ? new T.MeshBasicMaterial({ color: c, toneMapped: false }) : new T.MeshStandardMaterial({ color: c, roughness: .8 })); m.position.set(x, y, z); group.add(m); return m; };
  box(9.4, .2, 7.6, '#1b2638', 0, -.1, 0); for (let x = -4; x <= 4; x += 1.6) box(.7, .012, .07, '#8fa3bf', x, .008, 0, true);
  for (let i = 0; i < 10; i++) {
    const x = (i % 5 - 2) * 1.7, side = i < 5 ? -1 : 1, z = side * 2.35;
    const pad = box(1.4, .012, 2.3, '#24507a', x, .008, z); slots.push({ i, x, z, side, pad, car: null, busy: false });
    for (const k of [-.85, .85]) if (k < 0 || i % 5 === 4) box(.06, .014, 2.4, '#f5f2ea', x + k, .01, z, true);
  }
  const free = () => slots.filter(s => !s.car).length, status = t => say(`${t}${free()} places libres sur 10`), moving = [];
  const drive = (car, pts, back, end) => moving.push({ car, curve: new T.CatmullRomCurve3(pts, false, 'centripetal'), back, end, u: 0, len: 0 });
  function enter(s, instant) {
    const car = vehicle(COLORS[made++ % COLORS.length]); group.add(car); s.car = car;
    if (instant) { car.position.set(s.x, 0, s.z); car.rotation.y = s.side < 0 ? Math.PI : 0; return; }
    s.busy = true; drive(car, [V(-9, 0), V(Math.max(-8, s.x - 1.5), 0), V(s.x - .25, s.side * .5), V(s.x, s.side * 1.4), V(s.x, s.z)], false, () => s.busy = false); status(`Place ${s.i + 1} attribuée : `);
  }
  function leave(s) {
    const car = s.car; s.busy = true;
    drive(car, [V(s.x, s.z), V(s.x, s.side * 1.4), V(s.x - .3, s.side * .45), V(s.x - 1.4, 0)], true, () => { s.car = null; s.busy = false; status(`Place ${s.i + 1} libérée : `); drive(car, [V(s.x - 1.4, 0), V(s.x + 2, 0), V(10, 0)], false, () => { group.remove(car); car.traverse(m => { m.geometry?.dispose(); }); }); });
  }
  [1, 3, 5, 8].forEach(i => enter(slots[i], true));
  api.start = () => status('');
  api.nearest = () => { const s = [...slots].sort((a, b) => a.x - b.x || a.i - b.i).find(x => !x.car); s ? enter(s) : say('Parking complet : touchez une voiture pour libérer sa place'); };
  api.pick = (x, z) => { const s = slots.find(s => Math.abs(x - s.x) < .85 && Math.abs(z - s.z) < 1.3); if (!s || s.busy) return; s.car ? leave(s) : enter(s); };
  api.tick = dt => {
    for (const s of slots) s.pad.material.color.set(s.car ? '#51303a' : '#1f6b55');
    for (let k = moving.length - 1; k >= 0; k--) {
      const m = moving[k]; m.len ||= m.curve.getLength(); m.u = Math.min(1, m.u + dt * (m.back ? 3.4 : 5.2) / m.len);
      const e = m.back ? m.u : 1 - (1 - m.u) ** 1.6, p = m.curve.getPointAt(e), a = m.curve.getTangentAt(e); m.car.position.copy(p); m.car.rotation.y = Math.atan2(a.x, a.z) + (m.back ? Math.PI : 0);
      if (m.u === 1) { moving.splice(k, 1); m.end(); }
    }
  };
  return api;
}
