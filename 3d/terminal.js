/* Terminal : naviguer dans le portfolio en ligne de commande */
export function terminal({ go, play, perf }) {
  const box = document.querySelector('#term'), out = box.querySelector('.out'), inp = box.querySelector('input'), open = document.querySelector('#open-term');
  const past = []; let at = 0;
  const line = (t, c) => { const p = document.createElement('div'); p.textContent = t; if (c) p.className = c; out.append(p); out.scrollTop = 1e6; };
  const ouvrir = (h, l) => { const a = document.createElement('a'); a.href = h; a.textContent = l; a.target = '_blank'; a.rel = 'noreferrer'; const d = document.createElement('div'); d.append(a); out.append(d); };
  const nav = (id, t) => () => { line(t); setTimeout(() => { hide(); go(id); }, 450); };
  const C = {
    aide: ['liste les commandes', () => Object.entries(C).forEach(([k, v]) => line(k.padEnd(12) + v[0]))],
    whoami: ['qui suis-je', () => line("Daniel N'Doman, développeur web et mobile junior, Abidjan.")],
    projets: ['mes trois projets', () => ['nona         Flutter, analyse musicale', 'coride       Kotlin, covoiturage étudiant', 'parking      Laravel, gestion de parking'].forEach(t => line(t))],
    nona: ['ouvre NoNa', nav('nona', 'Ouverture de NoNa…')], coride: ['ouvre Co-Ride', nav('coride', 'Ouverture de Co-Ride…')], parking: ['ouvre Parking_auto', nav('parking', 'Ouverture de Parking_auto…')],
    piano: ['joue du piano', () => { line('Accordage…'); setTimeout(() => { hide(); play('nona'); }, 450); }],
    trajet: ['lance A* dans la ville', () => { line('Calcul du trajet…'); setTimeout(() => { hide(); play('coride'); }, 450); }],
    garer: ['gare une voiture', () => { line('Barrière ouverte…'); setTimeout(() => { hide(); play('parking'); }, 450); }],
    archi: ['ouvre NoNa en couches', () => { line('Démontage de NoNa…'); setTimeout(() => { hide(); play('nona', 'arch'); }, 450); }],
    perf: ['mesures de rendu', () => perf ? perf().forEach(t => line(t)) : line('Rendu 3D indisponible.')],
    stack: ['mes technologies', () => ['mobile   Flutter, Dart, Kotlin', 'web      JavaScript, Laravel, PHP', 'données  MySQL, Firebase', 'design   Figma, Adobe XD'].forEach(t => line(t))],
    cv: ['mon CV en PDF', () => ouvrir('assets/cv-dan-ndoman.pdf', 'Ouvrir le CV')],
    contact: ['me joindre', () => { line('Emmanuelange963@gmail.com'); ouvrir('https://www.linkedin.com/in/dan-ielndoman', 'LinkedIn'); }],
    effacer: ['vide l’écran', () => out.replaceChildren()], quitter: ['ferme le terminal', () => hide()]
  };
  const alias = { help: 'aide', ls: 'projets', clear: 'effacer', exit: 'quitter', 'co-ride': 'coride', '?': 'aide' };
  function run(t) {
    const w = t.trim().toLowerCase(); if (!w) return; line('> ' + t, 'cmd'); past.push(t); at = past.length;
    if (w.startsWith('sudo')) return line('Permission accordée : vous pouvez me recruter.');
    const c = C[alias[w] || w]; c ? c[1]() : line(`Commande inconnue : ${w}. Tapez « aide ».`);
  }
  function show() { if (box.open) return; box.showModal(); if (!out.childElementCount) { line("Portfolio de Daniel N'Doman"); line('Tapez une commande, ou touchez-en une ci-dessous.'); } if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  function hide() { if (box.open) box.close(); }
  box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); run(inp.value); inp.value = ''; });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && at > 0) { inp.value = past[--at]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { at = Math.min(past.length, at + 1); inp.value = past[at] || ''; e.preventDefault(); }
    if (e.key === 'Tab' && inp.value) { const m = Object.keys(C).find(k => k.startsWith(inp.value.toLowerCase())); if (m) { inp.value = m; e.preventDefault(); } }
    e.stopPropagation();
  });
  box.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => run(b.dataset.c)));
  box.querySelector('.x').addEventListener('click', hide); box.addEventListener('click', e => { if (e.target === box) hide(); });
  open.addEventListener('click', show);
  addEventListener('keydown', e => { if (e.key === '/' && !box.open && !document.body.classList.contains('play')) { e.preventDefault(); show(); } });
}
