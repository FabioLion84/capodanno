// Il tabellone (TV o portatile) decide tutto: tempi, punti e classifica.
const PUNTI = [1000, 800, 650, 500, 400, 300, 250, 200, 150, 100];
const DUR = { intro: 8000, quiz: 16000, tap: 13000, react: 0, chi: 22000, stima: 28000, reveal: 9000 };
function avviaTabellone(salvato) {
  sbloccaAudio(); schermoAcceso();
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const G = salvato || { code: Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''), p: [], piano: [], idx: -1, fatto: false, lungo: true, via: [] };
  const link = location.origin + location.pathname.replace(/index\.html$/, '') + '?s=' + G.code;
  let ep = Date.now(), seq = 0, n = 0, ph = 'lobby', step = '', fine = 0, item = null, ans = {}, rv = null, res = {}, prima = [], chiusura = 0, ultimoTic = 0, scoppio = false;
  const visto = {}; let ultimoTick = Date.now();
  const on = p => Date.now() - (visto[p.id] || 0) < 9000;
  const perId = id => G.p.find(p => p.id === id);
  const capo = () => (G.p.find(on) || {}).id;
  const classifica = () => [...G.p].sort((a, b) => b.pt - a.pt);
  const salva = () => { G.quando = Date.now(); mem.set('partita', G); };
  const rete = new Rete(TOP(G.code) + '/p', ricevi);
  window.ub = { G, get ph() { return ph; }, get item() { return item; }, rete };

  function invia() {
    const i = item || {}, gioco = ph === 'lobby' ? null : { k: i.k, b: i.b, q: i.q, op: i.op, u: i.u, x2: i.x2, d: i.d, dur: i.dur, num: i.num };
    rete.invia(TOP(G.code) + '/h', { e: ep, s: ++seq, ph, step, left: Math.max(0, Math.round(fine - Date.now())), g: gioco, rv: ph === 'reveal' ? rv : null, res: ph === 'reveal' ? res : null,
      p: G.p.map(p => [p.id, p.nome, p.av, p.pt, on(p) ? 1 : 0]), ok: Object.keys(ans), capo: capo(), via: G.via.slice(-20) });
  }
  function ricevi(m) {
    if (!/^[a-z0-9]{8,12}$/.test(m.id) || G.via.includes(m.id)) return;
    let p = perId(m.id), nuovo = false;
    const nome = String(m.n || '').replace(/\s+/g, ' ').trim().slice(0, 14), av = AV.includes(m.a) ? m.a : AV[0];
    if (!p) { if (!nome || G.p.length >= 20) return; p = { id: m.id, pt: 0, c: G.p.length }; G.p.push(p); nuovo = true; }
    const torna = !on(p); visto[p.id] = Date.now();
    if (nome && (p.base !== nome || p.av !== av)) { let x = nome, k = 2; while (G.p.some(o => o !== p && o.nome?.toLowerCase() === x.toLowerCase())) x = nome.slice(0, 12) + ' ' + k++; p.base = nome; p.nome = x; p.av = av; nuovo = true; }
    if (nuovo) { suona('entra'); salva(); }
    if ((nuovo || torna)) { if (ph === 'lobby') disegnaT(); invia(); }
    if (ph === 'play' && m.r === step && m.v != null) {
      if (item.k === 'tap') { const v = Math.min(Math.floor(+m.v) || 0, 300); if (v > (ans[p.id]?.v || 0)) { ans[p.id] = { v }; aggiornaGara(); } }
      else if (!ans[p.id] && valida(m.v)) { ans[p.id] = { v: item.k === 'chi' ? String(m.v) : +m.v, ms: Math.max(0, Math.min(item.dur, +m.ms || 0)) }; contaRisposte(); invia(); }
    }
    if (m.go && m.go === step + ph && m.id === capo()) avanti();
  }
  function valida(v) { return item.k === 'chi' ? !!perId(v) : item.k === 'quiz' ? [0, 1, 2, 3].includes(v) : v !== '' && Number.isFinite(+v); }

  // ---- scaletta
  function pesca(nome, lista, quanti) {
    let usate = mem.get('usate_' + nome) || [], lib = lista.map((_, i) => i).filter(i => !usate.includes(i));
    if (lib.length < quanti) { usate = []; lib = lista.map((_, i) => i); }
    const out = []; while (out.length < quanti) out.push(lib.splice(Math.floor(Math.random() * lib.length), 1)[0]);
    mem.set('usate_' + nome, [...usate, ...out]); return out.map(i => lista[i]);
  }
  function mescola(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function nuovoPiano() {
    const scal = G.lungo ? [['quiz', 4], ['tap', 1], ['chi', 3], ['react', 3], ['stima', 3], ['quiz', 4], ['tap', 1], ['chi', 3], ['stima', 2], ['react', 3], ['finale', 5]]
      : [['quiz', 3], ['tap', 1], ['chi', 2], ['react', 2], ['stima', 2], ['finale', 3]];
    G.piano = [];
    for (const [b, q] of scal) {
      G.piano.push({ k: 'intro', b, dur: DUR.intro });
      const giro = (o, i) => G.piano.push({ b, num: q > 1 ? `${i + 1} di ${q}` : '', ...o });
      if (b === 'quiz' || b === 'finale') pesca('quiz', QUIZ, q).forEach((d, i) => { const op = mescola(d.slice(1)); giro({ k: 'quiz', q: d[0], op, giusta: op.indexOf(d[1]), dur: DUR.quiz, x2: b === 'finale' }, i); });
      if (b === 'chi') pesca('chi', CHI, q).forEach((d, i) => giro({ k: 'chi', q: 'Chi di noi ' + d, dur: DUR.chi }, i));
      if (b === 'stima') pesca('stima', STIMA, q).forEach((d, i) => giro({ k: 'stima', q: d[0], giusta: d[1], u: d[2], dur: DUR.stima }, i));
      if (b === 'tap') giro({ k: 'tap', dur: DUR.tap }, 0);
      if (b === 'react') for (let i = 0; i < q; i++) { const d = 2500 + Math.round(Math.random() * 5500); giro({ k: 'react', d, dur: d + 2500 }, i); }
      G.piano.push({ k: b === 'finale' ? 'end' : 'rank' });
    }
  }
  function inizia() { if (!G.p.length) return; G.p.forEach(p => p.pt = 0); prima = []; nuovoPiano(); G.idx = -1; prossimo(); }
  function prossimo() {
    G.idx++; G.fatto = false; item = G.piano[G.idx]; if (!item) { ph = 'lobby'; G.idx = -1; step = ''; salva(); disegnaT(); invia(); return; }
    step = ep.toString(36) + '.' + (++n); ans = {}; res = {}; rv = null; chiusura = 0; scoppio = false; ultimoTic = 0;
    ph = ['intro', 'rank', 'end'].includes(item.k) ? item.k : 'play';
    fine = item.dur ? Date.now() + item.dur : 0;
    if (ph === 'intro') suona('via'); if (ph === 'end') { suona('vince'); festa(16); }
    salva(); disegnaT(); invia();
  }
  function avanti() {
    if (inMezzanotte) return;
    if (ph === 'lobby') inizia(); else if (ph === 'end') { G.idx = -1; ph = 'lobby'; item = null; step = ''; salva(); disegnaT(); invia(); } else if (ph !== 'play') prossimo();
  }
  // ---- punti
  function perPosto(lista, val) { // lista ordinata; a pari valore, pari punti
    let posto = 0; lista.forEach(([id, a], i) => { if (i && val(a) !== val(lista[i - 1][1])) posto = i; res[id] = PUNTI[Math.min(posto, 9)]; });
  }
  function chiudi() {
    const e = Object.entries(ans), k = item.k; res = {};
    if (k === 'quiz') { for (const [id, a] of e) res[id] = a.v === item.giusta ? (500 + Math.round(50 * (1 - a.ms / item.dur)) * 10) * (item.x2 ? 2 : 1) : 0; rv = { ok: item.giusta, conta: item.op.map((_, i) => e.filter(x => x[1].v === i).length) }; }
    if (k === 'tap') { e.sort((a, b) => b[1].v - a[1].v); perPosto(e, a => a.v); rv = { l: e.map(([id, a]) => [id, a.v]) }; }
    if (k === 'react') { const b = e.filter(x => x[1].v >= 0).sort((a, c) => a[1].v - c[1].v); perPosto(b, a => a.v); e.filter(x => x[1].v < 0).forEach(([id]) => res[id] = -200); rv = { l: [...b, ...e.filter(x => x[1].v < 0)].map(([id, a]) => [id, a.v]) }; }
    if (k === 'stima') { e.sort((a, b) => Math.abs(a[1].v - item.giusta) - Math.abs(b[1].v - item.giusta)); perPosto(e, a => Math.abs(a.v - item.giusta)); e.forEach(([id, a]) => { if (a.v === item.giusta) res[id] += 300; }); rv = { ok: item.giusta, l: e.map(([id, a]) => [id, a.v]) }; }
    if (k === 'chi') { const c = {}; e.forEach(([, a]) => c[a.v] = (c[a.v] || 0) + 1); const l = Object.entries(c).sort((a, b) => b[1] - a[1]), max = l[0]?.[1]; const top = l.filter(x => x[1] === max).map(x => x[0]); e.forEach(([id, a]) => res[id] = top.includes(a.v) ? 500 : 0); rv = { l, top }; }
    prima = classifica().map(p => p.id);
    for (const id in res) { const p = perId(id); if (p) p.pt = Math.max(0, p.pt + res[id]); }
    G.fatto = true; ph = 'reveal'; fine = Date.now() + DUR.reveal; suona('bene'); salva(); disegnaT(); invia();
  }
  // ---- orologio
  setInterval(() => {
    const ora = Date.now(), passo = ora - ultimoTick; ultimoTick = ora;
    if (inMezzanotte) { if (fine) fine += passo; if (chiusura) chiusura += passo; return; }
    const rim = fine - ora;
    if (ph === 'play') {
      const vivi = G.p.filter(on), tutti = item.k !== 'tap' && vivi.length && vivi.every(p => ans[p.id]);
      const b = $('#tempo'); if (b) b.style.transform = `scaleX(${Math.max(0, Math.min(1, rim / item.dur))})`;
      const s = Math.ceil(rim / 1000), num = $('#sec'); if (num) num.textContent = item.k === 'tap' && rim > 10000 ? Math.ceil((rim - 10000) / 1000) + '...' : Math.max(0, s);
      if (item.k !== 'react' && s <= 5 && s > 0 && s !== ultimoTic) { ultimoTic = s; suona('tic'); }
      if (item.k === 'react' && !scoppio && item.dur - rim >= item.d) { scoppio = true; const c = $('#cielo'); if (c) { c.textContent = '💥'; c.classList.add('bum'); } fuoco(innerWidth / 2, innerHeight * .5, 120, 1.7); suona('boom'); }
      if (!chiusura && (tutti || rim <= 0)) chiusura = ora + (tutti ? 500 : 900); // margine per i telefoni lenti
      if (chiusura && ora >= chiusura) chiudi();
    } else if ((ph === 'intro' || ph === 'reveal') && rim <= 0) prossimo();
  }, 100);
  setInterval(invia, 1500);
  setInterval(() => { statoRete(rete.attivi ? '' : 'Collegamento in corso...'); aggiornaOnline(); }, 1000);

  // ---- disegno
  const pill = p => `<span class="pill" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)}</span>`;
  const testa = () => `<header class="barra"><span class="logo">Ultimo Brindisi</span><span data-conto></span><span class="codice">Entra: <b>${G.code}</b></span></header>`;
  const btn = t => `<button class="btn" id="avanti">${t}</button>`;
  function lista() {
    const l = classifica(), max = Math.max(1, l[0]?.pt || 1);
    return `<ol class="classifica ${l.length > 8 ? 'due' : ''}">` + l.map((p, i) => { const v = prima.indexOf(p.id), d = v < 0 ? 0 : v - i; return `<li style="--c:${colore(p.c)};--w:${p.pt / max}"><b>${i + 1}</b><span class="chi">${esc(p.av)} ${esc(p.nome)}</span><i>${d > 0 ? '▲' + d : d < 0 ? '▼' + -d : ''}</i><strong>${fmt(p.pt)}</strong></li>`; }).join('') + '</ol>';
  }
  const guadagni = () => `<div class="guadagni">` + Object.entries(res).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([id, v]) => { const p = perId(id); return p ? `<span class="pill" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)} <b>${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}</b></span>` : ''; }).join('') + `</div>`;
  function disegnaT() {
    const i = item || {}, [ico, tit, reg] = BLOCCHI[i.b] || []; let h = testa();
    if (ph === 'lobby') h += `<section class="lobby"><div class="qr">${svgQR(link)}<p>${esc(link.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}<br>codice <b>${G.code}</b></p></div>
      <div><h1>Ultimo Brindisi</h1><p class="sotto">Inquadra il QR col telefono, scegli un nome e aspetta il via.</p><div class="presenti" id="presenti"></div>
      <div class="scelta" role="group" aria-label="Durata"><button data-l="0" aria-pressed="${!G.lungo}">Breve, 7 min circa</button><button data-l="1" aria-pressed="${G.lungo}">Completa, 20 min circa</button></div>
      <button class="btn" id="avanti" ${G.p.length ? '' : 'disabled'}>Si comincia</button><p class="nota">Il primo entrato può far partire e avanzare il gioco dal telefono. Tocca un nome per toglierlo.</p></div></section>`;
    if (ph === 'intro') h += `<section class="centro intro"><div class="icona">${ico}</div><h1>${tit}</h1><p class="sotto">${reg}</p></section>`;
    if (ph === 'play' || ph === 'reveal') {
      const riv = ph === 'reveal'; h += `<section class="round"><div class="info"><span>${ico} ${tit} ${i.num || ''}</span>${riv ? '' : `<span id="conta"></span><b id="sec"></b>`}</div>${riv ? '' : '<div class="tempo"><div id="tempo"></div></div>'}`;
      if (i.q) h += `<h2>${esc(i.q)}</h2>`;
      if (i.k === 'quiz') h += `<div class="opzioni">` + i.op.map((o, j) => `<div class="op o${j} ${riv ? (j === i.giusta ? 'si' : 'no') : ''}"><b>${'ABCD'[j]}</b><span>${esc(o)}</span>${riv ? `<i>${rv.conta[j]}</i>` : ''}</div>`).join('') + '</div>';
      if (i.k === 'tap') h += `<div class="gara">` + G.p.map(p => `<div class="corsia" data-id="${p.id}" style="--c:${colore(p.c)};--x:0"><span>${esc(p.nome)}</span><div><em>${esc(p.av)}</em></div><b>0</b></div>`).join('') + '</div>';
      if (i.k === 'react' && !riv) h += `<div class="cielo" id="cielo">🧨</div><p class="sotto">Guarda il tuo telefono!</p>`;
      if (i.k === 'chi' && !riv) h += `<div class="presenti">${G.p.map(pill).join('')}</div>`;
      if (i.k === 'stima' && !riv) h += `<div class="cielo">🤔</div>`;
      if (riv && i.k === 'stima') h += `<div class="esatta">${i.q.startsWith('In che anno') ? i.giusta : fmt(i.giusta)} ${esc(i.u)}</div>`;
      if (riv && (i.k === 'stima' || i.k === 'react')) h += `<ol class="esiti">` + rv.l.slice(0, 8).map(([id, v]) => { const p = perId(id); return p ? `<li>${pill(p)}<b>${i.k === 'react' ? (v < 0 ? 'Troppo presto!' : v + ' ms') : v > 9999 ? fmt(v) : v}</b></li>` : ''; }).join('') + '</ol>';
      if (riv && i.k === 'chi') h += rv.l.length ? `<div class="votati">` + rv.l.slice(0, 5).map(([id, v]) => { const p = perId(id); return p ? `<div class="${rv.top.includes(id) ? 'top' : ''}"><em>${esc(p.av)}</em><b>${esc(p.nome)}</b><span>${v} ${v === 1 ? 'voto' : 'voti'}</span></div>` : ''; }).join('') + '</div>' : '<p class="sotto">Nessun voto!</p>';
      if (riv) h += guadagni() + btn('Avanti'); h += '</section>';
    }
    if (ph === 'rank') h += `<section class="centro"><h1>Classifica</h1>${lista()}${btn('Prossima sfida')}</section>`;
    if (ph === 'end') { const t = classifica(); h += `<section class="centro"><h1>${esc(t[0]?.nome)} vince!</h1><div class="podio">` + [1, 0, 2].map(j => t[j] ? `<div class="p${j}" style="--c:${colore(t[j].c)}"><em>${esc(t[j].av)}</em><b>${esc(t[j].nome)}</b><span>${fmt(t[j].pt)}</span></div>` : '').join('') + `</div>${t.length > 3 ? lista() : ''}${btn('Nuova partita')}</section>`; }
    app.className = 'tabellone'; app.innerHTML = h; aggiornaOnline(); contaRisposte(); if (item?.k === 'tap') aggiornaGara();
    $('#avanti')?.addEventListener('click', () => { sbloccaAudio(); avanti(); });
    document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { G.lungo = b.dataset.l === '1'; disegnaT(); });
  }
  function aggiornaOnline() {
    const e = $('#presenti'); if (!e) return;
    const h = G.p.length ? G.p.map(p => `<button class="pill ${on(p) ? '' : 'spento'}" data-via="${p.id}" title="Togli ${esc(p.nome)}" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)}</button>`).join('') : '<p class="sotto">Ancora nessuno...</p>';
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  app.addEventListener('click', e => { const b = e.target.closest('[data-via]'); if (b && confirm('Togliere ' + perId(b.dataset.via)?.nome + ' dal gioco?')) { G.via.push(b.dataset.via); G.p = G.p.filter(p => p.id !== b.dataset.via); salva(); disegnaT(); invia(); } });
  function contaRisposte() { const e = $('#conta'); if (e) e.textContent = ['tap'].includes(item.k) ? '' : `${Object.keys(ans).length}/${G.p.filter(on).length} pronti`; }
  function aggiornaGara() {
    const max = Math.max(50, ...Object.values(ans).map(a => a.v));
    document.querySelectorAll('.corsia').forEach(c => { const v = ans[c.dataset.id]?.v || 0; c.style.setProperty('--x', v / max); c.lastElementChild.textContent = v; });
  }
  addEventListener('keydown', e => { if ((e.code === 'Space' || e.key === 'ArrowRight') && ph !== 'lobby' && !e.repeat) { e.preventDefault(); avanti(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { schermoAcceso(); rete.controlla(true); } });
  if (salvato && G.idx >= 0) { if (!G.fatto) G.idx--; prossimo(); } else disegnaT();
}
function statoRete(t) { const e = $('#stato'); e.hidden = !t; if (e.textContent !== t) e.textContent = t; }
