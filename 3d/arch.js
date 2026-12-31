/* Architecture : chaque application ouverte en couches, avec les données qui circulent entre elles */
import * as T from './three.vendor.js';
export const LAYERS = {
  nona: ['nona-chant', '#ff9a6b', ['Interface', 'Flutter, Dart', 'Piano, courbe des notes, bibliothèque'], ['Entrée audio', 'Micro ou fichier', 'MP3, WAV, M4A, FLAC ou AAC'], ['Analyse', 'Sur le téléphone', 'Notes, gamme, tempo et accords'], ['Bibliothèque', 'Sessions', 'La voix n\'est jamais envoyée sur Internet']],
  coride: ['ride-carte', '#4be08a', ['Interface', 'Kotlin, Android', 'Publier, chercher et suivre un trajet'], ['Carte', 'Google Maps, Places', 'Recherche de lieux et choix d\'un point'], ['Comptes', 'Firebase', 'Connexion, profil et vérification'], ['Notifications', 'Cloud Messaging', 'Alertes envoyées aux étudiants']],
  parking: ['park-facture', '#7aa5ff', ['Interface', 'Vues Blade', 'Trois espaces : admin, gérant et client'], ['Application', 'Laravel 8, PHP', 'Places, véhicules et abonnements'], ['Documents', 'Factures PDF', 'Prévisualisation puis génération'], ['Données', 'MySQL', 'Tables créées par migrations']]
};
const W = 4.4, D = 2.5, GAP = 1.25, N = 36;

export function arch(id, say) {
  const [shot, tint, ...rows] = LAYERS[id], group = new T.Group(), api = { group, active: 0 }, slabs = [];
  const draw = (g, w, h, row, i, img) => {
    g.fillStyle = i ? '#16233a' : '#1d2f4d'; g.fillRect(0, 0, w, h);
    if (img) { const iw = 330, r = iw / img.width, ih = img.height * r; g.drawImage(img, w - iw - 40, 40, iw, ih); g.fillStyle = '#1d2f4d'; g.fillRect(0, h - 40, w, 40); }
    g.strokeStyle = tint; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#f5f2ea'; g.font = '400 92px Archivo,Arial'; g.fillText(row[0], 50, 140, img ? 560 : 900);
    g.fillStyle = tint; g.font = '700 58px Arial'; g.fillText(row[1], 50, 235, img ? 560 : 900);
    if (!img) for (let k = 0; k < 14; k++) { g.globalAlpha = .28; g.fillRect(50 + k * 66, 330 + (k * 37 % 5) * 26, 46, 160 - (k * 37 % 5) * 26); g.globalAlpha = 1; }
  };
  rows.forEach((row, i) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 582; const g = c.getContext('2d'); draw(g, 1024, 582, row, i);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    if (!i) { const im = new Image(); im.onload = () => { draw(g, 1024, 582, row, i, im); map.needsUpdate = true; }; im.src = '3d/' + shot + '.webp'; }
    const side = new T.MeshStandardMaterial({ color: '#2c4166', roughness: .4, metalness: .4 }), top = new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true });
    const m = new T.Mesh(new T.BoxGeometry(W, .13, D), [side, side, top, side, side, side]); m.userData.top = top; group.add(m); slabs.push(m);
  });
  const dots = new T.InstancedMesh(new T.SphereGeometry(.055, 10, 8), new T.MeshBasicMaterial({ color: tint, toneMapped: false }), N); dots.frustumCulled = false; group.add(dots);
  const wires = Array.from({ length: 12 }, () => { const m = new T.Mesh(new T.BoxGeometry(.012, 1, .012), new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: .35 })); group.add(m); return m; });
  const seeds = Array.from({ length: N }, (_, i) => [(i % 12) / 12 * W - W / 2 + .2, (i * 7 % 5 / 5 - .4) * D * .9, i * .37 % 1, i % 2 ? 1 : -1]), ob = new T.Object3D();
  api.select = i => { api.active = (i + rows.length) % rows.length; const r = rows[api.active]; say(`${r[0]} : ${r[1]}. ${r[2]}`); };
  api.pick = ray => { let hit = -1; for (let i = 0; i < slabs.length && hit < 0; i++) { const q = ray(group, slabs[i].position.y); if (q && Math.abs(q[0]) < W / 2 && Math.abs(q[1]) < D / 2) hit = i; } if (hit >= 0) api.select(hit); };
  const act = rows.map(() => 0); let cut = 0;                // cut : couche au-dessus de laquelle la pile s'ouvre
  api.tick = (dt, o, t) => {
    cut += (api.active - cut) * Math.min(1, dt * 6);
    slabs.forEach((s, i) => {
      const up = Math.min(1, Math.max(0, cut - i)) * 1.15 - (cut > 0 ? Math.min(1, cut) * .55 : 0);
      act[i] += ((i === api.active ? 1 : 0) - act[i]) * Math.min(1, dt * 7);
      s.position.set(act[i] * .5, ((1.5 - i) * GAP + up) * o, act[i] * .25); s.userData.top.color.setScalar(.42 + act[i] * .58);
    });
    const hi = slabs[0].position.y, span = hi - slabs[3].position.y;
    wires.forEach((w, i) => { w.position.set(seeds[i][0], hi - span / 2, seeds[i][1]); w.scale.y = Math.max(.01, span); });
    seeds.forEach(([x, z, p, d], i) => { let f = (p + t * .16) % 1; if (d < 0) f = 1 - f; ob.position.set(x, hi - f * span, z); ob.scale.setScalar(o); ob.updateMatrix(); dots.setMatrixAt(i, ob.matrix); }); dots.instanceMatrix.needsUpdate = true;
  };
  return api;
}
