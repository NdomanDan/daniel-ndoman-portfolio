/* NoNa : un piano jouable, avec reconnaissance de l'accord */
import * as T from './three.vendor.js';
const NAMES = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], BLACK = [1, 3, 6, 8, 10];
const CODES = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK'];
const CHORDS = [[0, 4, 7], [7, 11, 14 - 12 + 12], [9, 12, 4], [5, 9, 12]];

export function piano(small, say) {
  const group = new T.Group(), keys = [], count = small ? 13 : 25, base = small ? 60 : 48, whites = small ? 8 : 15;
  let w = 0;
  for (let i = 0; i < count; i++) {
    const dark = BLACK.includes(i % 12), x = (dark ? w : w + .5) - whites / 2;
    const m = new T.Mesh(new T.BoxGeometry(dark ? .56 : .94, dark ? .34 : .3, dark ? 2.1 : 3.4).translate(0, 0, dark ? 1.05 : 1.7), new T.MeshStandardMaterial({ color: dark ? '#0c0f16' : '#f1ece2', roughness: .35, emissive: '#ff7d4d', emissiveIntensity: 0 }));
    m.position.set(x, dark ? .2 : 0, 0); group.add(m); keys.push({ m, x, dark, on: 0, midi: base + i }); if (!dark) w++;
  }
  const back = new T.Mesh(new T.BoxGeometry(whites + .3, .6, .4), new T.MeshStandardMaterial({ color: '#c77a55', roughness: .35, metalness: .5 })); back.position.set(0, .1, -.22); group.add(back);
  const bars = Array.from({ length: 28 }, () => { const m = new T.Mesh(new T.BoxGeometry(1, 1, .12), new T.MeshBasicMaterial({ color: '#ff9a6b', transparent: true, opacity: 0, toneMapped: false })); m.visible = false; group.add(m); return m; });
  let ctx, out, bar = 0, recent = [], cycle = 0; const api = { group, energy: 0, lobes: 3 };

  function sound(midi) {
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); } if (!out) { out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); }
      if (ctx.state !== 'running') ctx.resume();
      const t = ctx.currentTime, f = 440 * 2 ** ((midi - 69) / 12), env = ctx.createGain(); env.connect(out);
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(.28, t + .008); env.gain.exponentialRampToValueAtTime(.0008, t + 1.8);
      [[1, 'triangle', 1], [2, 'sine', .35], [3, 'sine', .12]].forEach(([k, type, v]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * k; a.gain.value = v; o.connect(a).connect(env); o.start(t); o.stop(t + 1.9); });
    } catch { /* pas de son : le piano reste visuel */ }
  }
  function chord() {
    const now = performance.now(); recent = recent.filter(r => now - r.t < 1600).slice(-3);
    const set = [...new Set(recent.map(r => r.midi % 12))]; if (set.length < 3) return '';
    for (const r of set) { const has = k => set.includes((r + k) % 12); if (has(7) && has(4)) return NAMES[r] + ' majeur'; if (has(7) && has(3)) return NAMES[r] + ' mineur'; }
    return '';
  }
  api.press = i => {
    const k = keys[i]; if (!k) return; k.on = 1; sound(k.midi); recent.push({ midi: k.midi, t: performance.now() });
    const b = bars[bar++ % bars.length]; b.visible = true; b.position.set(k.x, .8, -.5); b.scale.set(k.dark ? .4 : .7, .6, 1); b.material.opacity = 1; b.userData.life = 1;
    api.energy = 1; api.lobes = 2 + k.midi % 12 / 2; const c = chord();
    say(c ? `Accord reconnu : ${c}` : `Note : ${NAMES[k.midi % 12]}`);
  };
  api.at = (x, z) => {                                   // position locale -> touche
    if (z < -.2 || z > 3.5) return -1;
    if (z < 2.1) { const d = keys.findIndex(k => k.dark && Math.abs(x - k.x) < .3); if (d >= 0) return d; }
    return keys.findIndex(k => !k.dark && Math.abs(x - k.x) <= .5);
  };
  api.key = code => { const i = CODES.indexOf(code); if (i < 0) return false; api.press(i + (small ? 0 : 12)); return true; };
  api.chord = () => { const c = CHORDS[cycle++ % CHORDS.length]; recent = []; c.forEach((n, i) => setTimeout(() => api.press(n + (small ? 0 : 12)), i * 90)); };
  CHORDS[1] = [2, 7, 11]; CHORDS[2] = [0, 4, 9]; CHORDS[3] = [0, 5, 9];
  /* Micro : hauteur de la voix par autocorrélation, calculée dans le navigateur */
  let mic = null, buf, wait = 0; const hist = [];
  function pitch(rate) {
    let rms = 0; for (const v of buf) rms += v * v; if (Math.sqrt(rms / buf.length) < .012) return 0;
    const lo = Math.floor(rate / 1000), hi = Math.floor(rate / 75), n = buf.length - hi, r = new Float32Array(hi + 1); let best = 0;
    for (let k = lo; k <= hi; k++) { let a = 0, e = 0; for (let i = 0; i < n; i++) { a += buf[i] * buf[i + k]; e += buf[i] ** 2 + buf[i + k] ** 2; } r[k] = 2 * a / (e || 1); if (r[k] > best) best = r[k]; }
    if (best < .82) return 0;
    for (let k = lo + 1; k < hi; k++) if (r[k] > best * .93 && r[k] >= r[k - 1] && r[k] >= r[k + 1]) { const d = (r[k - 1] - r[k + 1]) / (2 * (r[k - 1] - 2 * r[k] + r[k + 1]) || 1); return rate / (k + d); }
    return 0;
  }
  api.listening = () => !!mic;
  api.hush = () => { mic?.getTracks().forEach(t => t.stop()); mic = null; };
  api.listen = async () => {
    say('Autorisez le micro, puis chantez');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); out ||= (() => { const o = ctx.createDynamicsCompressor(); o.connect(ctx.destination); return o; })(); await ctx.resume();
      const a = ctx.createAnalyser(); a.fftSize = 2048; ctx.createMediaStreamSource(s).connect(a); buf = new Float32Array(2048); mic = s; mic.node = a; say('Je vous écoute : chantez une note'); return true;
    } catch { say('Micro indisponible ici : jouez plutôt au piano'); return false; }
  };
  function hear(dt) {
    if ((wait += dt) < .06) return; wait = 0; mic.node.getFloatTimeDomainData(buf); const f = pitch(ctx.sampleRate); if (!f) { hist.length = 0; return; }
    hist.push(f); if (hist.length > 5) hist.shift(); if (hist.length < 3) return;
    const m = [...hist].sort((a, b) => a - b)[hist.length >> 1], x = 69 + 12 * Math.log2(m / 440), n = Math.round(x), c = Math.round((x - n) * 100);
    const k = keys[((n - base) % 12 + 12) % 12 + (small ? 0 : 12)]; k.on = 1; api.energy = Math.max(api.energy, .75); api.lobes = 2 + (n % 12) / 2;
    say(`Vous chantez : ${NAMES[(n % 12 + 12) % 12]}, ${Math.round(m)} Hz, ${Math.abs(c) < 15 ? 'juste' : c > 0 ? 'un peu haut' : 'un peu bas'}`);
  }
  api.tick = dt => {
    if (mic) hear(dt);
    api.energy *= Math.exp(-dt * 1.6);
    for (const k of keys) { k.on = Math.max(0, k.on - dt * 2.4); k.m.rotation.x = k.on * .07; k.m.material.emissiveIntensity = k.on * 1.1; }
    for (const b of bars) if (b.visible) { b.userData.life -= dt / 1.8; b.position.y += dt * 2.6; b.position.z -= dt * 1.2; b.scale.y = Math.min(1.7, b.scale.y + dt * 2); b.material.opacity = Math.max(0, b.userData.life); b.visible = b.userData.life > 0; }
  };
  return api;
}
