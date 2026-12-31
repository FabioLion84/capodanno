const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const AV = ['🦊','🐼','🦄','🐙','🦁','🐧','🐝','🦖','🐨','🐢','🐯','🐰','🦉','🐳','🐸','🦩'];
const COL = ['#ff6b5e','#ffc84a','#3ddbb4','#6fa8ff','#ff8fc7','#b79bff','#9ade4f','#ff9f45','#4fd8f0','#f2e6c9'];
const colore = i => COL[i % COL.length];
const par = new URLSearchParams(location.search);
const TOP = c => 'ultimo-brindisi-fl/' + c;
const fmt = n => Number(n || 0).toLocaleString('it-IT', { useGrouping: 'always' });
const mem = { get(k) { try { return JSON.parse(localStorage.getItem('ub_' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ub_' + k, JSON.stringify(v)); } catch {} } };
const BLOCCHI = {
  quiz: ['🧠', 'Quiz lampo', 'Una sola risposta. Più sei veloce, più punti fai.'],
  stappa: ['🍾', 'Sotto pressione', 'La bottiglia si agita e i punti salgono. Incassa prima che esploda, o resti a zero.'],
  bluff: ['🤥', 'Balle spaziali', 'Una frase vera col buco: inventa una risposta credibile, poi scova quella vera. Punti per chi ci casca.'],
  chi: ['👀', 'Chi di noi...?', 'Vota una persona del gruppo. Fa punti chi vota come la maggioranza.'],
  disegno: ['🎨', 'Ritratto d\'autore', 'Disegna sul telefono, poi si vota il migliore. Il talento non serve.'],
  stima: ['🎯', 'Stima', 'Scrivi un numero. Vince chi ci va più vicino.'],
  finale: ['👑', 'Gran finale', 'Ultima sfida, punti DOPPI. Poi si va al podio.']
};
// ---- ora (il parametro ?ora= serve solo per le prove)
const scarto = par.get('ora') ? new Date(par.get('ora')) - Date.now() : 0;
const adesso = () => Date.now() + scarto;
function allaMezzanotte() { // ms al prossimo 1 gennaio, negativi nel minuto dopo
  const d = new Date(adesso()), y = d.getFullYear(), inizio = +new Date(y, 0, 1);
  return d - inizio < 60000 ? { ms: inizio - d, anno: y } : { ms: new Date(y + 1, 0, 1) - d, anno: y + 1 };
}
let mezzChiusa = false, inMezzanotte = false;
function testoConto() {
  const { ms } = allaMezzanotte(); if (ms > 864e5 || ms < 0) return '';
  const s = Math.ceil(ms / 1000), z = n => String(n).padStart(2, '0');
  return `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`;
}
setInterval(() => {
  document.querySelectorAll('[data-conto]').forEach(e => { const t = testoConto(); e.textContent = t ? '🕛 −' + t : ''; });
  const { ms, anno } = allaMezzanotte(), el = $('#mezzanotte');
  inMezzanotte = ms < 30000 && !mezzChiusa;
  el.hidden = !inMezzanotte; if (!inMezzanotte) return;
  const t = ms > 0 ? String(Math.ceil(ms / 1000)) : 'Buon ' + anno + '!';
  if (el.dataset.t !== t) { el.dataset.t = t; el.innerHTML = ms > 0 ? `<small>Tutti in piedi!</small><b>${t}</b>` : `<b class="buon">${t}</b><small>Baci, brindisi, auguri. Il gioco è in pausa.</small><button class="btn">Torna al gioco</button>`; if (ms > 0 && ms < 10500) suona('tic'); if (ms <= 0) suona('boom'); }
  if (ms <= 0 && Math.random() < .35) fuoco();
}, 200);
$('#mezzanotte').onclick = e => { if (e.target.closest('button')) mezzChiusa = true; };
// ---- fuochi d'artificio
const cv = $('#fx'), cx = cv.getContext('2d'); let part = [], anim = 0;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function misura() { cv.width = innerWidth; cv.height = innerHeight; } addEventListener('resize', misura); misura();
function fuoco(x = Math.random() * innerWidth, y = innerHeight * (.12 + Math.random() * .45), n = calmo ? 20 : 80, forza = 1) {
  const c = COL[Math.floor(Math.random() * COL.length)];
  for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, v = (2 + Math.random() * 5) * forza; part.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: 1, c: Math.random() < .25 ? '#fff' : c }); }
  if (part.length > 900) part = part.slice(-900);
  if (!anim) anim = requestAnimationFrame(disegna);
}
function disegna() {
  cx.clearRect(0, 0, cv.width, cv.height);
  part = part.filter(p => p.vita > 0);
  for (const p of part) { p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 + .06; p.vita -= .014; cx.globalAlpha = Math.max(0, p.vita); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, 2.6, 0, 7); cx.fill(); }
  cx.globalAlpha = 1; anim = part.length ? requestAnimationFrame(disegna) : 0;
}
function festa(n = 6) { for (let i = 0; i < n; i++) setTimeout(() => fuoco(), i * 320); }
// ---- suoni
let ac = null;
function sbloccaAudio() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }
function nota(f, t = 0, d = .15, tipo = 'triangle', v = .16) {
  if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), q = ac.currentTime + t;
  o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + d); o.connect(g).connect(ac.destination); o.start(q); o.stop(q + d);
}
function suona(n) {
  if (n === 'tic') nota(880, 0, .07); if (n === 'via') [523, 659, 784].forEach((f, i) => nota(f, i * .09));
  if (n === 'bene') [659, 784, 1047].forEach((f, i) => nota(f, i * .1, .25)); if (n === 'boom') { nota(70, 0, .6, 'sawtooth', .3); nota(110, .03, .4, 'square', .12); }
  if (n === 'vince') [523, 523, 523, 659, 784, 1047].forEach((f, i) => nota(f, i * .16, .35)); if (n === 'entra') nota(700, 0, .12);
}
let blocco = null;
async function schermoAcceso() { try { if (document.visibilityState === 'visible') blocco = await navigator.wakeLock?.request('screen'); } catch {} }

const PRE = 3000; // conto alla rovescia prima della bottiglia
const punti = ms => { const t = Math.max(0, ms) / 1000; return Math.round((7 * t * t + 14 * t + 50) / 10) * 10; };
const TINTE = ['#0b1626', '#e5483a', '#1f8f6f', '#2f6fd6', '#f0a818'];
function svgDisegno(d) {
  return `<svg viewBox="-3 -3 106 106"><rect x="-3" y="-3" width="106" height="106" rx="5" fill="#fff"/>` + d.map(t => { const p = []; for (let i = 1; i + 1 < t.length; i += 2) p.push(+t[i] + ',' + +t[i + 1]); if (p.length === 1) p.push(p[0]); return `<polyline points="${p.join(' ')}" fill="none" stroke="${TINTE[t[0]] || TINTE[0]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('') + '</svg>';
}
const BOTTIGLIA = '<svg class="bott" viewBox="0 0 120 300" aria-hidden="true"><g id="tappo"><path d="M44 8q16-12 32 0v20l-5 22H49l-5-22z" fill="#e0b071"/><path d="M42 27h36" stroke="#a9bcd4" stroke-width="4"/></g><path d="M46 50h28v52q34 24 34 62v116q0 14-14 14H26q-14 0-14-14V164q0-38 34-62z" fill="#1f7a4d"/><path d="M45 48h30v40H45z" fill="#ffc84a"/><path d="M12 180h96v66H12z" fill="#fff3d9"/><text x="60" y="222" text-anchor="middle" font-family="Lilita One" font-size="26" fill="#0b1626">2027</text><path d="M24 165q2-22 16-36" stroke="#6fd3a0" stroke-width="6" fill="none" stroke-linecap="round"/></svg>';
