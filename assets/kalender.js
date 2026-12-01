/* Julekalender – visningssiden. Laget med kjærlighet 🎄 */
(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const FORH = new URLSearchParams(location.search).has('forhandsvisning');
const TRYKK = 4;                      // antall trykk før en luke åpner
const REDUSERT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vent = ms => new Promise(r => setTimeout(r, ms));
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const sti = n => 'assets/klistremerker/' + n + '.png';

/* ---------- Lagring (på hennes enhet) ---------- */
const minne = new Map();
const LS = {
  hent(k) { if (FORH) return minne.has(k) ? minne.get(k) : null; try { return localStorage.getItem('jk-' + k); } catch { return null; } },
  sett(k, v) { if (FORH) return void minne.set(k, v); try { localStorage.setItem('jk-' + k, v); } catch {} },
  fjern(k) { if (FORH) return void minne.delete(k); try { localStorage.removeItem('jk-' + k); } catch {} },
  apnede() { try { return new Set(JSON.parse(this.hent('apnet') || '[]')); } catch { return new Set(); } },
  merkApnet(n) { const s = this.apnede(); s.add(n); this.sett('apnet', JSON.stringify([...s])); }
};

/* ---------- Tid: bruker GitHubs klokke, ikke mobilens ---------- */
const Tid = {
  avvik: 0, forhFra: null, forhStart: 0,
  naa() { return this.forhFra != null ? this.forhFra + (Date.now() - this.forhStart) : Date.now() + this.avvik; },
  fraRespons(r) {
    const d = r.headers.get('Date'); if (!d) return;
    const t = Date.parse(d); if (isNaN(t)) return;
    const age = parseInt(r.headers.get('Age') || '0', 10) || 0;
    this.avvik = t + age * 1000 + 500 - Date.now();
  }
};
const DAGER = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const datoTekst = n => DAGER[new Date(Date.UTC(KAL.AAR, 11, n, 12)).getUTCDay()] + ' ' + n + '. desember';
function varighet(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), t = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sek = s % 60;
  if (d > 0) return `${d} d ${t} t ${m} min`;
  if (t > 0) return `${t} t ${m} min ${String(sek).padStart(2, '0')} s`;
  return `${m} min ${String(sek).padStart(2, '0')} s`;
}
const osloDag = t => { const d = new Date(t + 3600e3); return (d.getUTCFullYear() === KAL.AAR && d.getUTCMonth() === 11) ? d.getUTCDate() : 0; };

/* ---------- Lyd (lages i nettleseren, ingen lydfiler) ---------- */
const Lyd = (() => {
  let ac = null, pa = LS.hent('lyd') !== 'av';
  const knapp = $('#lydknapp');
  const vis = () => { knapp.classList.toggle('av', !pa); knapp.setAttribute('aria-label', pa ? 'Skru av lyd' : 'Skru på lyd'); };
  vis();
  knapp.addEventListener('click', () => { pa = !pa; LS.sett('lyd', pa ? 'pa' : 'av'); vis(); if (pa) bjelle(1319, 0, .2); });
  function ctx() {
    if (!pa) return null;
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { return null; }
    return ac;
  }
  function bjelle(f, om = 0, vol = .22, lengde = 1.8) {
    const a = ctx(); if (!a) return; const t0 = a.currentTime + om;
    const ut = a.createGain(); ut.gain.value = vol; ut.connect(a.destination);
    [[1, 1], [2, .45], [2.76, .32], [5.4, .16], [8.93, .07]].forEach(([m, amp], i) => {
      if (f * m > a.sampleRate / 2 - 500) return;
      const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(amp, t0 + .006);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + lengde / (1 + i * .6));
      o.connect(g).connect(ut); o.start(t0); o.stop(t0 + lengde + .1);
    });
  }
  let stoy = null;
  function slede(om = 0, lengde = .35, vol = .12) {
    const a = ctx(); if (!a) return; const t0 = a.currentTime + om;
    if (!stoy) { stoy = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = stoy.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = Math.max(3, Math.round(lengde / .06));
    for (let k = 0; k < n; k++) {
      const s = a.createBufferSource(); s.buffer = stoy;
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 6500 + Math.random() * 3000; bp.Q.value = 2.5;
      const g = a.createGain(); const t = t0 + k * (lengde / n) + Math.random() * .02;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .07);
      s.connect(bp).connect(g).connect(a.destination); s.start(t, Math.random() * .5, .1);
    }
  }
  return {
    trykk(k) { bjelle([784, 988, 1175][k - 1] || 1175, 0, .2); slede(0, .15 + k * .1); },
    apne(stor) {
      slede(0, stor ? 1.4 : .8, .14);
      [1047, 1319, 1568, 2093, 2637].forEach((f, i) => bjelle(f, i * .085, .17, 2.2));
      for (let i = 0; i < (stor ? 10 : 5); i++) bjelle(2000 + Math.random() * 2500, .5 + i * .11, .05, .8);
    },
    laast() { const a = ctx(); if (!a) return; const t0 = a.currentTime;
      [[392, 0], [311, .12]].forEach(([f, om]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t0 + om); g.gain.exponentialRampToValueAtTime(.16, t0 + om + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + om + .25); o.connect(g).connect(a.destination); o.start(t0 + om); o.stop(t0 + om + .3); }); },
    glitter() { [2093, 2637, 3136].forEach((f, i) => bjelle(f, i * .07, .08, .9)); }
  };
})();

/* ---------- Konfetti + snø ---------- */
const Konfetti = (() => {
  const c = $('#konfetti'), x = c.getContext('2d'); let W = 0, H = 0, P = [], aktiv = false, regnTil = 0, regnTett = 1;
  function storr() { const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  addEventListener('resize', storr); storr();
  const FARGER = ['#c8102e', '#e2b354', '#f6de9a', '#1f7a3a', '#ffffff', '#ff5c7a', '#b30f2a', '#ffd36b', '#2e9e5b'];
  const FORMER = ['rekt', 'rekt', 'rekt', 'rekt', 'sirkel', 'stjerne', 'hjerte', 'hjerte', 'sno', 'band'];
  const tilf = a => a[Math.floor(Math.random() * a.length)];
  function ny(x0, y0, vx, vy, form, farge) {
    const f = form || tilf(FORMER);
    return { x: x0, y: y0, vx, vy, form: f, farge: f === 'sno' ? '#ffffff' : (farge || tilf(FARGER)), r: 6 + Math.random() * 7,
      rot: Math.random() * 6.28, vr: (Math.random() - .5) * .25, fase: Math.random() * 6.28, vf: .06 + Math.random() * .12,
      g: .17 + Math.random() * .08, maks: 2.6 + Math.random() * 1.6, liv: 0 };
  }
  function stjerne(r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); }
  function hjerte(r) { x.beginPath(); x.moveTo(0, r * .35); x.bezierCurveTo(-r * 1.1, -r * .4, -r * .45, -r * 1.05, 0, -r * .35); x.bezierCurveTo(r * .45, -r * 1.05, r * 1.1, -r * .4, 0, r * .35); x.fill(); }
  function tegn(p) {
    x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
    const flip = Math.cos(p.fase); x.scale(1, p.form === 'sno' || p.form === 'sirkel' ? 1 : flip);
    x.fillStyle = p.farge; x.strokeStyle = p.farge;
    switch (p.form) {
      case 'rekt': x.fillRect(-p.r / 2, -p.r * .32, p.r, p.r * .64); break;
      case 'sirkel': x.beginPath(); x.arc(0, 0, p.r * .38, 0, 6.28); x.fill(); break;
      case 'stjerne': stjerne(p.r * .7); break;
      case 'hjerte': hjerte(p.r * .75); break;
      case 'band': x.lineWidth = 2.5; x.beginPath(); x.moveTo(-p.r, 0); x.bezierCurveTo(-p.r * .3, -p.r * .8, p.r * .3, p.r * .8, p.r, 0); x.stroke(); break;
      case 'sno': x.lineWidth = 1.6; x.globalAlpha = .9; for (let i = 0; i < 3; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(-p.r * .6, 0); x.lineTo(p.r * .6, 0); x.stroke(); } break;
      case 'glimt': x.globalAlpha = Math.max(0, 1 - p.liv / 60); x.beginPath(); x.arc(0, 0, p.r * .25, 0, 6.28); x.fill(); break;
    }
    x.restore();
  }
  function steg(t) {
    x.clearRect(0, 0, W, H);
    if (t < regnTil) for (let k = 0; k < regnTett * 2; k++) P.push(ny(Math.random() * W, -20, (Math.random() - .5) * 2, 1 + Math.random() * 2));
    for (const p of P) {
      p.vx *= .985; p.vy = Math.min(p.vy * .985 + p.g, p.form === 'glimt' ? 9 : p.maks);
      p.x += p.vx + Math.sin(p.fase) * .7; p.y += p.vy; p.fase += p.vf; p.rot += p.vr; p.liv++;
      tegn(p);
    }
    P = P.filter(p => p.y < H + 40 && p.liv < (p.form === 'glimt' ? 60 : 1400));
    if (P.length > 1100) P.splice(0, P.length - 1100);
    if (P.length || t < regnTil) requestAnimationFrame(steg); else { aktiv = false; x.clearRect(0, 0, W, H); }
  }
  function start() { if (!aktiv) { aktiv = true; requestAnimationFrame(steg); } }
  return {
    eksploder(x0, y0, antall = 180, kraft = 1) {
      if (REDUSERT) antall = Math.round(antall / 5);
      for (let i = 0; i < antall; i++) { const v = (5 + Math.random() * 12) * kraft, a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.6; P.push(ny(x0, y0, Math.cos(a) * v, Math.sin(a) * v - 3)); }
      start();
    },
    regn(ms, tett) { if (REDUSERT) return; regnTil = performance.now() + ms; regnTett = tett ? 2 : 1; start(); },
    gnister(x0, y0, antall = 14) {
      for (let i = 0; i < antall; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 5; P.push(Object.assign(ny(x0, y0, Math.cos(a) * v, Math.sin(a) * v - 2, 'glimt', Math.random() < .5 ? '#fff4c9' : '#f6de9a'), { g: .08 })); }
      start();
    },
    hjerter(x0, y0, antall = 24) { for (let i = 0; i < antall; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2, v = 4 + Math.random() * 6; P.push(ny(x0, y0, Math.cos(a) * v, Math.sin(a) * v, 'hjerte', Math.random() < .7 ? '#e0213f' : '#ff7a93')); } start(); }
  };
})();

(() => { // stille snøfall
  if (REDUSERT) return;
  const c = $('#sno'), x = c.getContext('2d'); let W, H, F = [];
  function storr() { const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = W < 700 ? 38 : 75; while (F.length < n) F.push(lag(true)); F.length = n; }
  const lag = (start) => ({ x: Math.random() * W, y: start ? Math.random() * H : -10, r: .8 + Math.random() * 2.6, vy: .25 + Math.random() * .8, f: Math.random() * 6.28, a: .35 + Math.random() * .5 });
  addEventListener('resize', storr); storr();
  (function steg() {
    if (!document.hidden) {
      x.clearRect(0, 0, W, H);
      for (const s of F) { s.y += s.vy; s.f += .01; s.x += Math.sin(s.f) * .35; if (s.y > H + 5) Object.assign(s, lag(false)); x.globalAlpha = s.a; x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.28); x.fill(); }
    }
    requestAnimationFrame(steg);
  })();
})();

/* ---------- Julescenen ---------- */
function lagTre() {
  const r = rng(1212);
  const lag = [[34, 172, 76], [94, 252, 114], [160, 332, 148], [234, 420, 180], [312, 500, 206]];
  const farger = ['#318654', '#2b7849', '#256b41', '#1f5e39', '#1a5232'];
  const lysF = ['#fff3b0', '#ffd36b', '#ffb3b3', '#ffffff', '#ffe08a'];
  let s = '<svg viewBox="0 0 400 560" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
    '<radialGradient id="stjG" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff8d6"/><stop offset=".5" stop-color="#f6d35e"/><stop offset="1" stop-color="#c8952f"/></radialGradient>' +
    '<linearGradient id="stmG" x1="0" x2="1"><stop offset="0" stop-color="#4a2716"/><stop offset=".5" stop-color="#7b4426"/><stop offset="1" stop-color="#4a2716"/></linearGradient>' +
    '<radialGradient id="kuleR" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ff7a8c"/><stop offset=".55" stop-color="#c8102e"/><stop offset="1" stop-color="#6b0a1b"/></radialGradient>' +
    '<radialGradient id="kuleG" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff6cf"/><stop offset=".55" stop-color="#e2b354"/><stop offset="1" stop-color="#8a5f12"/></radialGradient>' +
    '<radialGradient id="kuleK" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3e7cf"/><stop offset="1" stop-color="#b99f72"/></radialGradient></defs>';
  s += '<rect x="176" y="468" width="48" height="70" rx="6" fill="url(#stmG)"/>';
  for (let i = lag.length - 1; i >= 0; i--) {
    const [t, b, w] = lag[i]; const n = Math.max(4, Math.round(w / 24)); const bw = 2 * w / n; const h = b - t;
    let d = `M200 ${t} C ${200 - w * .25} ${t + h * .35}, ${200 - w * .72} ${b - h * .22}, ${200 - w} ${b}`;
    for (let k = 0; k < n; k++) { const x0 = 200 - w + k * bw; d += ` Q ${x0 + bw / 2} ${b + 18} ${x0 + bw} ${b}`; }
    d += ` C ${200 + w * .72} ${b - h * .22}, ${200 + w * .25} ${t + h * .35}, 200 ${t} Z`;
    s += `<path d="${d}" fill="${farger[i]}"/>`;
    s += `<path d="M200 ${t + 8} C ${200 - w * .22} ${t + h * .4}, ${200 - w * .55} ${b - h * .2}, ${200 - w * .84} ${b - 2} L ${200 - w * .25} ${b + 2} Z" fill="#ffffff" opacity=".07"/>`;
    // gullgirlander
    const gy = t + h * .58, bredde = w * (.58 * .9);
    s += `<path d="M ${200 - bredde} ${gy - 12} Q 200 ${gy + 34} ${200 + bredde} ${gy + 10}" fill="none" stroke="#f6d35e" stroke-width="6" stroke-linecap="round" stroke-dasharray="0 11"/>`;
    // lys
    const ly = t + h * .34, lb = w * .36;
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, px = 200 - lb + 2 * lb * u, py = ly + 8 + Math.sin(u * Math.PI) * 16 - (u - .5) * 10;
      const f = lysF[Math.floor(r() * lysF.length)];
      s += `<g class="lys" style="animation-delay:${(r() * 2.4).toFixed(2)}s"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9" fill="${f}" opacity=".28"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${f}"/></g>`;
    }
    // kuler
    const antall = 2 + i;
    for (let k = 0; k < antall; k++) {
      const yy = t + h * (.45 + r() * .45), maks = w * ((yy - t) / h) * .72;
      const xx = 200 + (r() * 2 - 1) * maks, rr = 9 + r() * 6;
      const g = ['kuleR', 'kuleG', 'kuleK', 'kuleR'][Math.floor(r() * 4)];
      s += `<rect x="${(xx - 3).toFixed(1)}" y="${(yy - rr - 5).toFixed(1)}" width="6" height="6" rx="1" fill="#c8952f"/><circle cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" r="${rr.toFixed(1)}" fill="url(#${g})"/>`;
    }
  }
  let st = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 16 : 38; st += (i ? ' L ' : 'M ') + (200 + Math.cos(a) * rr).toFixed(1) + ' ' + (40 + Math.sin(a) * rr).toFixed(1); }
  s += `<path d="${st} Z" fill="url(#stjG)" stroke="#a87a1c" stroke-width="3" stroke-linejoin="round"/>`;
  return s + '</svg>';
}
const SNO_BAKKE = '<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70 C 120 30, 260 90, 420 55 S 720 20, 860 60 S 980 70, 1000 50 V200 H0 Z" fill="#dfeaf5"/><path d="M0 95 C 160 60, 300 120, 500 85 S 820 60, 1000 95 V200 H0 Z" fill="#f7fbff"/><path d="M0 150 C 200 120, 420 165, 640 140 S 900 125, 1000 145 V200 H0 Z" fill="#eaf2fa"/></svg>';

const LAS_SVG = '<svg class="lasikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#f6de9a" stroke-width="2.6"/><rect x="4" y="10" width="16" height="12" rx="2.5" fill="#e2b354" stroke="#8a5f12" stroke-width="1.2"/><circle cx="12" cy="15.5" r="1.8" fill="#6b3f0c"/></svg>';
const STILER = ['st-rod', 'st-krem', 'st-rute', 'st-gull', 'st-gran', 'st-prikk'];
const SMAPYNT = ['kristtorn', 'sloyfe', 'gullstjerne-1', 'peppermynte', 'hjerte', 'julekule-rod', 'snofnugg', 'karamell', 'sukkerstang'];

/* Plasseringer: x/y i % av scenen, b = bredde i % av scenebredden */
const OPPSETT = {
  ligg: {
    tre: { x: 50, y: 8, b: 38.2, h: 53.6 },
    stjerne: { x: 50, y: 14.7, b: 6 },
    luker: { kol: 7, rad: 4, x0: 6, x1: 94, y0: 13, y1: 77, fjern: ['0,3', '1,3', '3,0', '3,6'], p24: [50, 81.5], str: 7.4, str24: 10.6, seed: 2026 },
    pynt: [
      ['hus-rodt', 5, 76, 9, -3, 1], ['hus-gult', 13.5, 79, 7, 4, 1], ['hus-hvitt', 95, 75.5, 9, 3, 1], ['hus-rodt', 87.5, 79.5, 6.5, -2, 1],
      ['snomann', 23, 85, 7, -4, 4], ['radyr', 76, 86, 6.5, 2, 4], ['pepperkakehus', 31, 92, 5, -6, 4], ['gyngehest', 69, 93, 5, 4, 4],
      ['gave-rod', 40.5, 88, 5.5, -7, 4], ['gave-gul', 44, 93, 4.2, 6, 4], ['gave-prikker', 58.5, 88.5, 5.5, 5, 4], ['gave-turkis', 62, 93.5, 4, -5, 4],
      ['husskisse', 3.5, 9, 6.5, -9, 1], ['saks', 2, 33, 5.5, -25, 1], ['knapper', 2.5, 57, 5, 0, 1],
      ['linjal', 97, 9, 6, 10, 1], ['traadsnelle', 98, 34, 5.5, 14, 1], ['washitape', 97.5, 57, 5.5, -8, 1],
      ['julekurv', 27.5, 24, 4.2, -12, 1], ['pepperkake-stjerne', 72.5, 24, 4, 14, 1]
    ],
    lapp: { x: 41.8, y: 79, rot: -10 }, gavelapp: { x: 57.5, y: 96.2, rot: -3 }, snotekst: { x: 22, y: 96.5 }
  },
  staa: {
    tre: { x: 50, y: 21, b: 86, h: 120.4 },
    stjerne: { x: 50, y: 25.8, b: 12 },
    luker: { kol: 4, rad: 6, x0: 13, x1: 87, y0: 6.5, y1: 72.5, fjern: ['1,1'], p24: [50, 85.5], str: 17, str24: 25, seed: 1224 },
    pynt: [
      ['hus-rodt', 9, 81.5, 16, -3, 1], ['hus-gult', 22, 84, 11, 4, 1], ['hus-hvitt', 91, 81.5, 15, 3, 1],
      ['snomann', 79, 92, 12, -3, 4], ['gave-rod', 30, 93.5, 9, -7, 4], ['gave-prikker', 68, 94, 9, 5, 4],
      ['saks', 4, 3.5, 10, -25, 1], ['washitape', 96, 3, 10, 10, 1], ['knapper', 2, 47, 9, 0, 1], ['traadsnelle', 98, 45, 9, 14, 1]
    ],
    lapp: { x: 31.5, y: 83, rot: -10 }, gavelapp: { x: 27, y: 98.3, rot: -3 }, snotekst: { x: 74, y: 98.4 }
  }
};

const scene = $('#scene');
let modus = null, lukeEl = [];
const finnModus = () => (innerWidth >= 720 && innerWidth / innerHeight > 0.95) ? 'ligg' : 'staa';

function lukePos(o) {
  const L = o.luker, r = rng(L.seed); const celler = [];
  for (let ra = 0; ra < L.rad; ra++) for (let k = 0; k < L.kol; k++) if (!L.fjern.includes(ra + ',' + k)) celler.push([ra, k]);
  for (let i = celler.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [celler[i], celler[j]] = [celler[j], celler[i]]; }
  const dx = (L.x1 - L.x0) / (L.kol - 1), dy = (L.y1 - L.y0) / (L.rad - 1);
  const pos = {};
  celler.slice(0, KAL.ANTALL - 1).forEach(([ra, k], i) => {
    pos[i + 1] = { x: L.x0 + k * dx + (r() - .5) * dx * .32, y: L.y0 + ra * dy + (r() - .5) * dy * .26, b: L.str, rot: (r() - .5) * 13 };
  });
  pos[KAL.ANTALL] = { x: L.p24[0], y: L.p24[1], b: L.str24, rot: -3 };
  return pos;
}

function byggScene() {
  const m = finnModus(); if (m === modus) return; modus = m;
  const o = OPPSETT[m];
  scene.className = 'scene ' + m;
  const r = rng(99);
  let h = `<div class="sno-bakke">${SNO_BAKKE}</div>`;
  h += `<div class="tre" style="left:${o.tre.x}%;top:${o.tre.y}%;width:${o.tre.b}cqw;height:${o.tre.h}cqw">${lagTre()}</div>`;
  h += `<button class="tre-stjerne" id="treStjerne" aria-label="Stjerna i toppen" style="left:${o.stjerne.x}%;top:${o.stjerne.y}%;width:${o.stjerne.b}cqw;height:${o.stjerne.b}cqw"></button>`;
  for (const [navn, x, y, b, rot, z] of o.pynt) h += `<div class="pynt" style="left:${x}%;top:${y}%;width:${b}cqw;--rot:${rot}deg;z-index:${z}"><img src="${sti(navn)}" alt="" loading="lazy"></div>`;
  h += `<button class="lapp lapp-brettet" id="lappTre" aria-label="En liten lapp" style="left:${o.lapp.x}%;top:${o.lapp.y}%;--rot:${o.lapp.rot}deg"><span class="ark"></span><span class="innhold"></span></button>`;
  h += `<div class="gavelapp" style="left:${o.gavelapp.x}%;top:${o.gavelapp.y}%;--rot:${o.gavelapp.rot}deg"><span id="gaveTekst"></span></div>`;
  h += `<div class="sno-tekst" id="snoTekst" style="left:${o.snotekst.x}%;top:${o.snotekst.y}%"></div>`;
  const pos = lukePos(o);
  for (let n = 1; n <= KAL.ANTALL; n++) {
    const p = pos[n], stor = n === KAL.ANTALL;
    const stil = stor ? 'st-gull' : STILER[(n * 5 + Math.floor(r() * 2)) % STILER.length];
    const tape = !stor && r() < .3, pyntN = stor ? 'sloyfe' : (r() < .28 ? SMAPYNT[Math.floor(r() * SMAPYNT.length)] : null);
    h += `<button class="luke ${stil}${stor ? ' stor' : ''}" data-n="${n}" aria-label="Luke ${n}" style="left:${p.x.toFixed(2)}%;top:${p.y.toFixed(2)}%;width:${p.b}cqw;--rot:${p.rot.toFixed(1)}deg">
      <span class="luke-kropp">
        <span class="luke-innside"><span class="hjertet">❤️</span></span>
        <span class="luke-dor"><span class="dor-front"><span class="tall">${n}</span>${LAS_SVG}<span class="venter-ikon">⏳</span>${tape ? `<span class="tape" style="--tr:${((r() - .5) * 14).toFixed(0)}deg"></span>` : ''}${pyntN ? `<img class="smapynt" src="${sti(pyntN)}" alt="">` : ''}</span><span class="dor-bak"></span></span>
        <span class="idag-merke">I dag!</span>
      </span>
      <span class="prikker">${'<i></i>'.repeat(TRYKK)}</span>
    </button>`;
  }
  scene.innerHTML = h;
  lukeEl = [null, ...[...scene.querySelectorAll('.luke')]];
  koblScene();
  sisteTilstand = {};
  if (global) fyllLapper();
  oppdater();
}

function byggGirlander() {
  const g = $('#girlander'); const n = Math.ceil(innerWidth / 88) + 2; let h = '';
  for (let i = 0; i < n; i++) h += `<img src="${sti('grankvist')}" alt="" style="left:${i * 88 - 50}px;transform:rotate(${i % 2 ? -50 : -30}deg)">`;
  const heng = ['julekule-rod', 'bjelle', 'stjerne', 'julekule-sloyfe'];
  for (let i = 1, k = 0; i < n; i += 3, k++) h += `<img src="${sti(heng[k % heng.length])}" alt="" style="left:${i * 88}px;top:26px;height:${k % 2 ? 40 : 46}px;transform:rotate(${k % 2 ? 8 : -8}deg)">`;
  g.innerHTML = h;
}

/* ---------- Data ---------- */
let offentlig = null, C = null, global = null, nokler = {}, forhData = null;
const innhold = new Map();

async function hentNokler() {
  if (FORH) return;
  try {
    const r = await fetch('nokler.json?t=' + Date.now(), { cache: 'no-store' });
    Tid.fraRespons(r);
    if (r.ok) { const j = await r.json(); nokler = j.nokler || {}; }
  } catch {}
}
const harNokkel = n => FORH || !!nokler[n];

/* Tidslås (drand): låser opp dagens nøkkel selv om GitHub-jobben ikke har kjørt */
let tidslas = null, bibLovnad = null;
const tlStatus = new Map();
async function hentTidslas() {
  if (FORH) return;
  try { const r = await fetch('tidslas.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) tidslas = await r.json(); } catch {}
}
function lastBib() {
  if (window.Tidslas) return Promise.resolve();
  if (!bibLovnad) bibLovnad = new Promise((ok, feil) => { const s = document.createElement('script'); s.src = 'assets/tidslas.js'; s.onload = ok; s.onerror = () => { bibLovnad = null; feil(new Error('tidslas.js')); }; document.head.appendChild(s); });
  return bibLovnad;
}
function provTidslas(n, naa) {
  if (FORH || nokler[n] || !tidslas || !tidslas.chiffer || !tidslas.chiffer[n]) return;
  const st = tlStatus.get(n);
  if (st && (st.holder || (!naa && Date.now() < st.neste))) return;
  tlStatus.set(n, { holder: true });
  (async () => {
    try {
      await lastBib();
      const K = await window.Tidslas.lasOpp(tidslas.chiffer[n], Tid.avvik);
      nokler[n] = Krypto.tilB64(K); tlStatus.delete(n);
      sisteTilstand[n] = null; oppdater();
    } catch (e) {
      console.warn('Tidslås luke ' + n + ':', e && e.message);
      tlStatus.set(n, { holder: false, neste: Date.now() + 5000 });
    }
  })();
}

function hentInnhold(n) {
  if (!innhold.has(n)) {
    const p = (async () => {
      if (FORH) return forhData.luker[n - 1] || { tom: true };
      const K = Krypto.fraB64(nokler[n]);
      const E = await Krypto.innholdsNokkel(K, C);
      const r = await fetch(KAL.filnavn(n) + '?v=' + encodeURIComponent(offentlig.oppdatert || ''), { cache: 'no-cache' });
      if (r.status === 404) return { tom: true };
      if (!r.ok) throw new Error('nett');
      return Krypto.dekrypterJSON(E, new Uint8Array(await r.arrayBuffer()));
    })();
    p.catch(() => innhold.delete(n));
    innhold.set(n, p);
  }
  return innhold.get(n);
}

/* ---------- Tilstand for lukene ---------- */
function tilstand(n) {
  const t = Tid.naa();
  if (t < KAL.apner(n)) return 'laast';
  if (!harNokkel(n)) return 'venter';
  return LS.apnede().has(n) ? 'apnet' : 'klar';
}
let sisteTilstand = {};
function oppdater() {
  if (!lukeEl.length) return;
  const t = Tid.naa(), idag = osloDag(t), apnede = LS.apnede();
  for (let n = 1; n <= KAL.ANTALL; n++) {
    const el = lukeEl[n]; if (!el) continue;
    if (global && !FORH && t >= KAL.apner(n) && !nokler[n]) provTidslas(n);
    const s = (global || FORH) ? tilstand(n) : 'laast';
    const nokkel = s + (n === idag ? 'i' : '');
    if (sisteTilstand[n] === nokkel) continue;
    sisteTilstand[n] = nokkel;
    el.classList.remove('laast', 'klar', 'apnet', 'venter', 'idag');
    el.classList.add(s);
    if (s === 'klar' && n === idag) el.classList.add('idag');
    const inn = el.querySelector('.luke-innside');
    if (s === 'apnet') {
      const tm = LS.hent('tommel-' + n);
      inn.innerHTML = tm ? `<span class="tommel" style="background-image:url(${tm})"></span><span class="hjertet">❤️</span>` : '<span class="hjertet">❤️</span>';
    }
    el.setAttribute('aria-label', `Luke ${n}` + (s === 'laast' ? ', låst' : s === 'apnet' ? ', åpnet' : s === 'klar' ? ', klar til å åpnes' : ''));
  }
  // nedtelling
  const ned = $('#nedtelling');
  if (!global && !FORH) { ned.textContent = 'Lås opp med koden din'; return; }
  let neste = 0; for (let n = 1; n <= KAL.ANTALL; n++) if (t < KAL.apner(n)) { neste = n; break; }
  if (idag && idag <= KAL.ANTALL && tilstand(idag) === 'klar') ned.textContent = `Luke ${idag} er klar! Trykk på den 🎁`;
  else if (neste === 1) ned.textContent = `Første luke åpner om ${varighet(KAL.apner(1) - t)}`;
  else if (neste) ned.textContent = `Neste luke åpner om ${varighet(KAL.apner(neste) - t)}`;
  else ned.textContent = apnede.size >= KAL.ANTALL ? 'God jul, elskling! ❤️' : 'Alle lukene er klare! 🎄';
}

/* ---------- Snakkeboble ---------- */
const boble = $('#boble'); let bobleTimer;
function visBoble(el, tekst, ms = 2600) {
  const b = el.getBoundingClientRect();
  boble.textContent = tekst;
  const x = Math.min(innerWidth - 20, Math.max(20, b.left + b.width / 2));
  boble.style.left = x + 'px'; boble.style.top = Math.max(70, b.top - 10) + 'px';
  boble.classList.remove('vis'); void boble.offsetWidth; boble.classList.add('vis');
  clearTimeout(bobleTimer); bobleTimer = setTimeout(() => boble.classList.remove('vis'), ms);
}
const senter = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

/* ---------- Trykk på luker ---------- */
const teller = new Map(); let opptatt = false;
function koblScene() {
  scene.querySelectorAll('.luke').forEach(el => el.addEventListener('click', () => trykkLuke(+el.dataset.n, el)));
  $('#treStjerne').addEventListener('click', e => { if (!global) return; Lyd.glitter(); Konfetti.gnister(...senter(e.currentTarget), 26); visBoble(e.currentTarget, lapp(5), 3500); });
  $('#lappTre').addEventListener('click', e => { if (!global) return; const el = e.currentTarget; el.classList.toggle('apen'); if (el.classList.contains('apen')) { Lyd.glitter(); Konfetti.hjerter(...senter(el), 14); } });
}
function laastTekst(n) {
  const t = KAL.apner(n) - Tid.naa();
  return `🔒 Luke ${n} åpner ${datoTekst(n)} kl. 06:00 (om ${varighet(t).replace(/ \d+ s$/, '')})`;
}
function trykkLuke(n, el) {
  if (opptatt) return;
  if (!global && !FORH) { if (offentlig) visKode(); return; }
  const s = tilstand(n);
  if (s === 'laast') {
    el.classList.remove('nei'); void el.offsetWidth; el.classList.add('nei'); Lyd.laast();
    visBoble(el, laastTekst(n), 3200); return;
  }
  if (s === 'venter') { visBoble(el, 'Luka låses opp akkurat nå ✨ Vent et lite øyeblikk …', 3000); provTidslas(n, true); hentNokler().then(oppdater); return; }
  if (s === 'apnet') { Lyd.glitter(); Konfetti.gnister(...senter(el), 20); aapneVisning(n, el, false); return; }
  hentInnhold(n).catch(() => {});
  const k = (teller.get(n) || 0) + 1; teller.set(n, k);
  if (k < TRYKK) {
    el.classList.remove('rist-1', 'rist-2', 'rist-3'); void el.offsetWidth; el.classList.add('rist-' + k, 'trykket');
    el.querySelectorAll('.prikker i').forEach((p, i) => p.classList.toggle('pa', i < k));
    Lyd.trykk(k); Konfetti.gnister(...senter(el), 6 + k * 8);
    if (navigator.vibrate) try { navigator.vibrate(12 + k * 10); } catch {}
    const igjen = TRYKK - k;
    visBoble(el, igjen === 3 ? 'Trykk 3 ganger til! 🎁' : igjen === 2 ? 'Bra! 2 ganger til … ✨' : 'Én gang til!! 🎉', 1800);
    return;
  }
  teller.delete(n);
  aapneVisning(n, el, true);
}

async function aapneVisning(n, el, ferskt) {
  opptatt = true;
  try {
    if (ferskt) {
      boble.classList.remove('vis');
      el.querySelectorAll('.prikker i').forEach(p => p.classList.add('pa'));
      el.classList.remove('rist-1', 'rist-2', 'rist-3'); el.classList.add('apnes');
      const stor = n === KAL.ANTALL; Lyd.apne(stor);
      if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch {}
      const [cx, cy] = senter(el);
      Konfetti.eksploder(cx, cy, stor ? 320 : 200, stor ? 1.3 : 1);
      Konfetti.regn(stor ? 7000 : 3200, stor);
      if (stor) { setTimeout(() => Konfetti.eksploder(innerWidth * .2, innerHeight * .35, 160), 450); setTimeout(() => Konfetti.eksploder(innerWidth * .8, innerHeight * .35, 160), 800); }
    }
    const [d] = await Promise.all([hentInnhold(n), vent(ferskt ? 950 : 150)]);
    if (ferskt) { LS.merkApnet(n); lagTommel(n, d); }
    el.classList.remove('apnes', 'trykket');
    sisteTilstand[n] = null; oppdater();
    visSide(n, d);
  } catch (e) {
    console.error(e);
    el.classList.remove('apnes');
    visBoble(el, 'Fikk ikke hentet luka 😕 Sjekk nettet og prøv igjen.', 3500);
  } finally { opptatt = false; }
}

function lagTommel(n, d) {
  const src = d && d.bilder && d.bilder[0] && (d.bilder[0].data || d.bilder[0].src); if (!src) return;
  const img = new Image();
  img.onload = () => { try { const c = document.createElement('canvas'), s = 160 / Math.max(img.width, img.height); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); LS.sett('tommel-' + n, c.toDataURL('image/jpeg', .7)); sisteTilstand[n] = null; oppdater(); } catch {} };
  img.src = src;
}

/* ---------- Lukesiden ---------- */
const overlay = $('#overlay'), ovRull = $('#ovRull'); let aktiv = 0;
const AUTO = ['nisse', 'radyr', 'snomann-rosa', 'pepperkakemann', 'kristtorn', 'gave-prikker', 'julekule-sloyfe', 'sukkerstang', 'kakao', 'votter', 'krans', 'pepperkake-snofnugg', 'gyngehest', 'juletre-potte', 'nissefjes', 'stjerne', 'sloyfe', 'peppermynte', 'karamell', 'genser', 'skoyter', 'strompe', 'julekake', 'pepperkakehus2', 'reinsdyrlue', 'nisselue', 'snomann-gronn', 'juletre', 'gave-gul', 'gave-turkis',
  'julekurv', 'saks', 'traadsnelle', 'knapper', 'washitape', 'blyant', 'pensel', 'husskisse', 'linjal', 'hus-rodt', 'hjerte', 'hjerte-gull', 'bjelle', 'kamera', 'kjaerlighetsbrev', 'julekule-rod', 'lys', 'snofnugg', 'blomster', 'liljer', 'misteltein'];
const PLASSER = [[-1, 4], [101, 6], [-2.5, 30], [102.5, 27], [-1.5, 57], [101.5, 53], [2, 90], [98, 92], [23, -1.5], [77, -.5], [36, 101], [63, 100.5], [-2, 76], [102, 77]];
const lapp = i => { const l = (global && global.kjaerlighet) || []; return l.length ? l[((i % l.length) + l.length) % l.length] : ''; };

function visSide(n, d) {
  aktiv = n;
  const smal = innerWidth < 640;
  const bilder = ((d && d.bilder) || []).filter(b => b && (b.data || b.src));
  const tom = !d || d.tom;
  let h = `<article class="side${n === KAL.ANTALL ? ' finale' : ''}">
    <svg class="krusedull" viewBox="0 0 60 60" style="width:54px;left:9%;top:44px" aria-hidden="true"><path d="M30 6 L35 24 L54 24 L38 35 L44 54 L30 42 L16 54 L22 35 L6 24 L25 24 Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>
    <svg class="krusedull" viewBox="0 0 80 40" style="width:70px;right:9%;top:52px" aria-hidden="true"><path d="M4 30 C 14 4, 30 4, 30 20 C 30 34, 14 30, 22 18 C 32 4, 52 6, 56 22 C 60 36, 72 30, 76 14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
    <div class="side-topp">
      <div class="segl">${n}</div>
      <div class="banner">God jul!</div>
      <span class="side-dato">${esc(datoTekst(n))}</span>
      <h2 class="side-tittel">${esc(tom ? 'Luke ' + n : (d.tittel || ''))}</h2>
    </div>`;
  if (tom) h += `<p class="side-tekst">Denne luka er tom enn så lenge … men den er full av klemmer! 🤗</p>`;
  else {
    if (bilder.length) h += `<div class="bilder">${bilder.slice(0, 2).map((b, i) => `<figure class="polaroid" style="--r:${i ? 3.5 : -4}deg;--d:${(.35 + i * .25).toFixed(2)}s"><span class="tape"></span><img src="${b.data || b.src}" alt="${esc(b.tekst || '')}"><figcaption>${esc(b.tekst || '')}</figcaption></figure>`).join('')}</div>`;
    if (d.tekst) h += `<p class="side-tekst">${esc(d.tekst)}</p>`;
    if (d.brev) h += `<div class="konvolutt" id="konvolutt" role="button" tabindex="0" aria-label="Åpne brevet"><div class="k-bak"></div><div class="k-ark"></div><div class="k-front"></div><div class="k-klaff"></div><div class="k-segl">❤</div><span class="k-hint">Trykk for å åpne brevet</span></div><div class="brev" id="brev">${esc(d.brev)}</div>`;
  }
  const lappTekst = lapp(n + 5);
  if (lappTekst) h += `<div class="side-lapp">${esc(lappTekst)}</div>`;
  const liste = FORH ? Array.from({ length: KAL.ANTALL }, (_, i) => i + 1).filter(k => tilstand(k) !== 'laast') : [...LS.apnede()].sort((a, b) => a - b);
  const forrige = liste.filter(k => k < n).pop(), neste = liste.find(k => k > n);
  h += `<nav class="side-nav"><button id="forrige" ${forrige ? '' : 'disabled'}>‹ Luke ${forrige || ''}</button><button id="neste" ${neste ? '' : 'disabled'}>Luke ${neste || ''} ›</button></nav>`;
  // klistremerker
  const r = rng(n * 31 + 7);
  let valgte = (d && Array.isArray(d.klistremerker) && d.klistremerker.length) ? d.klistremerker.slice() : null;
  if (!valgte) { const pool = AUTO.slice(); valgte = []; const antall = n === KAL.ANTALL ? 14 : 11; while (valgte.length < antall && pool.length) valgte.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); if (n === KAL.ANTALL) valgte.unshift('juletre', 'gave-gul'); }
  const maks = smal ? 9 : 14;
  const plasser = PLASSER.slice(); for (let i = plasser.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [plasser[i], plasser[j]] = [plasser[j], plasser[i]]; }
  valgte.slice(0, maks).forEach((navn, i) => {
    const [x, y] = plasser[i % plasser.length];
    const b = smal ? 54 + r() * 30 : 80 + r() * 50;
    h += `<div class="klistre" style="left:${x}%;top:${y}%;width:${b.toFixed(0)}px;--r:${((r() - .5) * 50).toFixed(0)}deg;--d:${(.75 + i * .09).toFixed(2)}s"><img src="${sti(navn)}" alt=""></div>`;
  });
  h += '</article>';
  ovRull.innerHTML = h; ovRull.scrollTop = 0;
  overlay.classList.remove('vis'); void overlay.offsetWidth;
  overlay.classList.add('vis'); overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('ov-apen');
  if (!history.state || !history.state.jk) history.pushState({ jk: 1 }, '');
  // hendelser
  ovRull.querySelectorAll('.polaroid img').forEach(img => img.addEventListener('click', () => { const l = $('#lysboks'); l.querySelector('img').src = img.src; l.classList.add('vis'); }));
  const k = $('#konvolutt');
  if (k) { const apne = () => { if (k.classList.contains('apen')) return; k.classList.add('apen'); Lyd.glitter(); Konfetti.hjerter(...senter(k), 30); setTimeout(() => { $('#brev').classList.add('vis'); k.style.display = 'none'; $('#brev').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 1300); };
    k.addEventListener('click', apne); k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apne(); } }); }
  $('#forrige').addEventListener('click', () => forrige && gaaTil(forrige));
  $('#neste').addEventListener('click', () => neste && gaaTil(neste));
  setTimeout(() => $('#lukk').focus({ preventScroll: true }), 50);
}
async function gaaTil(n) { try { const d = await hentInnhold(n); Lyd.glitter(); visSide(n, d); } catch { visBoble($('#lukk'), 'Fikk ikke hentet luka 😕'); } }
function lukkSide(fraHistorikk) {
  if (!overlay.classList.contains('vis')) return;
  overlay.classList.remove('vis'); overlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('ov-apen');
  const el = lukeEl[aktiv]; aktiv = 0;
  setTimeout(() => { if (!overlay.classList.contains('vis')) ovRull.innerHTML = ''; }, 500);
  if (!fraHistorikk && history.state && history.state.jk) history.back();
  if (el) el.focus({ preventScroll: true });
}
$('#lukk').addEventListener('click', () => lukkSide());
$('.ov-bak').addEventListener('click', () => lukkSide());
ovRull.addEventListener('click', e => { if (e.target === ovRull) lukkSide(); });
addEventListener('popstate', () => lukkSide(true));
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#lysboks').classList.contains('vis')) $('#lysboks').classList.remove('vis'); else lukkSide(); } });
$('#lysboks').addEventListener('click', () => $('#lysboks').classList.remove('vis'));

/* ---------- Kjærlighetslapper ---------- */
function fyllLapper() {
  const lt = $('#lappTre .innhold'); if (lt) lt.textContent = lapp(0);
  const st = $('#snoTekst'); if (st) st.textContent = lapp(2);
  const gt = $('#gaveTekst'); if (gt) gt.textContent = lapp(7);
}
$('#tittHjerte').addEventListener('click', e => { if (!global) return; e.currentTarget.classList.add('vist'); Lyd.glitter(); Konfetti.hjerter(...senter(e.currentTarget), 18); visBoble(e.currentTarget, lapp(1), 3500); });
let poppNr = 4;
const popp = $('#popplapp');
function poppOpp() {
  if (!global || document.hidden || overlay.classList.contains('vis') || !lapp(0)) return planlegg(20000);
  popp.innerHTML = `<small>Psst …</small>${esc(lapp(poppNr++))}`;
  popp.classList.add('vis');
  setTimeout(() => popp.classList.remove('vis'), 6500);
  planlegg(45000 + Math.random() * 40000);
}
function planlegg(ms) { setTimeout(poppOpp, ms); }
popp.addEventListener('click', () => { popp.classList.remove('vis'); Konfetti.hjerter(40, innerHeight - 60, 16); Lyd.glitter(); });

/* ---------- Kode ---------- */
let kodeLoser = null, kodeLovnad = null;
function visKode() {
  $('#kodeskjerm').classList.add('vis'); setTimeout(() => $('#kodeInput').focus(), 100);
  if (!kodeLovnad) kodeLovnad = new Promise(r => { kodeLoser = r; });
  return kodeLovnad;
}
async function sjekkKode(Cb) {
  try { const G = await Krypto.globalNokkel(Cb); return (await Krypto.dekrypterTekst(G, Krypto.fraB64(offentlig.kodesjekk))) === 'ok'; } catch { return false; }
}
$('#kodeKort').addEventListener('submit', async e => {
  e.preventDefault();
  const inp = $('#kodeInput'), feil = $('#kodeFeil'), knapp = $('#kodeKnapp');
  if (!inp.value.trim()) return;
  knapp.disabled = true; knapp.textContent = 'Sjekker …'; feil.textContent = '';
  const Cb = await Krypto.kodeNokkel(inp.value);
  if (await sjekkKode(Cb)) {
    LS.sett('kode', Krypto.tilB64(Cb));
    $('#kodeskjerm').classList.remove('vis'); Lyd.apne(false);
    Konfetti.eksploder(innerWidth / 2, innerHeight / 2, 140);
    if (kodeLoser) { kodeLoser(Cb); kodeLoser = null; kodeLovnad = null; }
  } else {
    feil.textContent = 'Hmm, det var ikke helt riktig. Prøv igjen 😘';
    const kort = $('#kodeKort'); kort.classList.remove('rister'); void kort.offsetWidth; kort.classList.add('rister'); Lyd.laast();
  }
  knapp.disabled = false; knapp.textContent = 'Lås opp';
});

/* ---------- Oppstart ---------- */
function brukGlobal(g) {
  global = g || { tittel: 'Julekalender', undertittel: '', kjaerlighet: [] };
  if (!Array.isArray(global.kjaerlighet)) global.kjaerlighet = [];
  $('#tittel').textContent = global.tittel || 'Julekalender';
  $('#undertittel').textContent = global.undertittel || '';
  document.title = (global.tittel || 'Julekalender') + ' 🎄';
  fyllLapper(); sisteTilstand = {}; oppdater();
  planlegg(25000);
}

async function start() {
  byggGirlander(); byggScene();
  addEventListener('resize', () => { clearTimeout(start.t); start.t = setTimeout(() => { byggGirlander(); byggScene(); }, 150); });
  setInterval(oppdater, 1000);
  if (FORH) return startForhandsvisning();
  try {
    const r = await fetch('data/offentlig.json?t=' + Date.now(), { cache: 'no-store' });
    Tid.fraRespons(r);
    if (!r.ok) throw new Error('ingen data');
    offentlig = await r.json();
  } catch { $('#ikkeklar').classList.add('vis'); $('#nedtelling').textContent = 'Kommer snart …'; return; }
  await Promise.all([hentNokler(), hentTidslas()]);
  if (offentlig.hint) $('#kodeHint').textContent = 'Hint: ' + offentlig.hint;
  const lagret = LS.hent('kode');
  C = lagret ? Krypto.fraB64(lagret) : null;
  if (!C || !(await sjekkKode(C))) { LS.fjern('kode'); C = await visKode(); }
  let g = null;
  try { const r = await fetch('data/felles.bin?v=' + encodeURIComponent(offentlig.oppdatert || ''), { cache: 'no-cache' }); g = await Krypto.dekrypterJSON(await Krypto.globalNokkel(C), new Uint8Array(await r.arrayBuffer())); } catch (e) { console.error(e); }
  brukGlobal(g);
  // Hent nye nøkler jevnlig (oftere rett før en luke åpner)
  (function sjekk() {
    const t = Tid.naa(); let ms = 5 * 60e3;
    for (let n = 1; n <= KAL.ANTALL; n++) { const a = KAL.apner(n); if ((t >= a && !nokler[n]) || (a - t > 0 && a - t < 70 * 60e3 && !nokler[n])) { ms = 45e3; break; } }
    setTimeout(async () => { await hentNokler(); sisteTilstand = {}; oppdater(); sjekk(); }, ms);
  })();
  document.addEventListener('visibilitychange', async () => { if (!document.hidden) { await hentNokler(); sisteTilstand = {}; oppdater(); } });
}

/* ---------- Forhåndsvisning fra admin ---------- */
function startForhandsvisning() {
  const bar = $('#forhbar');
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'jk-data') return;
    forhData = e.data; innhold.clear();
    Tid.forhFra = e.data.tid; Tid.forhStart = Date.now();
    let opts = `<option value="${Date.UTC(KAL.AAR, 10, 30, 12)}">30. nov (før start)</option>`;
    for (let n = 1; n <= KAL.ANTALL; n++) opts += `<option value="${KAL.apner(n) + 60e3}">${n}. des kl. 06:01</option>`;
    opts += `<option value="${KAL.apner(KAL.ANTALL) + 3600e3 * 3}">Julaften kl. 09 (alt åpent)</option>`;
    bar.innerHTML = `<b>Forhåndsvisning</b> (bare du ser denne linja) · Late som det er: <select id="fDato">${opts}</select> <button id="fGlem">Lukk alle luker igjen</button>`;
    bar.classList.add('vis');
    const sel = $('#fDato'); let best = sel.options[0].value; for (const o of sel.options) if (+o.value <= e.data.tid) best = o.value; sel.value = best;
    sel.addEventListener('change', () => { Tid.forhFra = +sel.value; Tid.forhStart = Date.now(); sisteTilstand = {}; oppdater(); });
    $('#fGlem').addEventListener('click', () => { minne.clear(); sisteTilstand = {}; oppdater(); });
    brukGlobal(e.data.global);
    if (e.data.apne) { const n = e.data.apne; setTimeout(() => { const el = lukeEl[n]; if (el) { teller.set(n, TRYKK - 1); trykkLuke(n, el); } }, 600); }
  });
  if (window.opener) window.opener.postMessage({ type: 'jk-klar' }, location.origin);
  else bar.innerHTML = 'Forhåndsvisning må åpnes fra admin-siden.', bar.classList.add('vis');
}

start();
})();
