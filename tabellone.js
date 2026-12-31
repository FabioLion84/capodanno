// Il tabellone (TV o portatile) decide tutto: tempi, punti e classifica.
const PUNTI = [1000, 800, 650, 500, 400, 300, 250, 200, 150, 100];
const DUR = { intro: 8000, quiz: 17000, chi: 25000, stima: 30000, scrivi: 60000, vota: 35000, disegna: 75000, galleria: 40000, reveal: 11000 };
const GIOCHI = [['quiz', 3, 4, 24], ['stappa', 2, 3, 22], ['bluff', 1, 2, 85], ['chi', 2, 4, 28], ['disegno', 1, 1, 115], ['stima', 2, 3, 32], ['finale', 3, 5, 24]]; // nome, round breve, round completa, secondi a round
function avviaTabellone(salvato) {
  sbloccaAudio(); schermoAcceso();
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const G = salvato || { code: Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''), p: [], piano: [], idx: -1, fatto: false, lungo: true, no: [], via: [] };
  let pausa = false, pzPrima = false, ultimoCmd = '', pegno = null;
  const fermo = () => pausa || inMezzanotte;
  const link = location.origin + location.pathname.replace(/index\.html$/, '') + '?s=' + G.code;
  let ep = Date.now(), seq = 0, n = 0, ph = 'lobby', step = '', fine = 0, item = null, ans = {}, rv = null, res = {}, prima = [], chiusura = 0, ultimoTic = 0, scoppio = false;
  const visto = {}; let ultimoTick = Date.now();
  const on = p => Date.now() - (visto[p.id] || 0) < 9000;
  const perId = id => G.p.find(p => p.id === id);
  const capo = () => (G.p.find(on) || {}).id;
  const classifica = () => [...G.p].sort((a, b) => b.pt - a.pt);
  const salva = () => { G.quando = Date.now(); mem.set('partita2', G); };
  const rete = new Rete(TOP(G.code) + '/p', ricevi);
  window.ub = { G, get ph() { return ph; }, get item() { return item; }, prossimo, get ans() { return ans; }, rete };

  function invia() {
    const i = item || {}, gioco = ph === 'lobby' ? null : { k: i.k, b: i.b, q: i.q, op: i.op, u: i.u, x2: i.x2, au: i.au, d: i.d, dur: i.dur, num: i.num };
    rete.invia(TOP(G.code) + '/h', { e: ep, s: ++seq, pz: fermo() ? 1 : 0, bl: blocchi(), ph, step, left: Math.max(0, Math.round(fine - Date.now())), g: gioco, rv: ph === 'reveal' ? rv : null, res: ph === 'reveal' ? res : null, pg: ph === 'rank' ? pegno : null,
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
      if (!ans[p.id]) { const v = valida(m.v, p.id); if (v !== null) { ans[p.id] = { v, ms: Math.max(0, Math.min(item.dur, +m.ms || 0)) }; contaRisposte(); invia(); } }
    }
    if (Array.isArray(m.cm) && m.cm[0] === ep && m.id === capo() && ultimoCmd !== m.cm[1]) { ultimoCmd = m.cm[1]; if (m.cm[2] === 'f') termina(); else metti(m.cm[2] === 'p'); }
    if (m.go && m.go === step + ph && m.id === capo()) avanti();
  }
  function valida(v, id) { // restituisce la risposta ripulita, o null
    const k = item.k;
    if (k === 'chi') return perId(v) ? v : null;
    if (k === 'quiz') return [0, 1, 2, 3].includes(v) ? v : null;
    if (k === 'stima') return typeof v === 'number' && Number.isFinite(v) ? v : null;
    if (k === 'stappa') return typeof v === 'number' && v >= 0 && v < item.d ? Math.round(v) : null;
    if (k === 'scrivi') { const t = String(v).replace(/\s+/g, ' ').trim().slice(0, 40); return t || null; }
    if (k === 'vota' || k === 'galleria') return item.op.some(o => o[0] === v) && !(item.au[v] || []).includes(id) ? v : null;
    if (k === 'disegna') { if (!Array.isArray(v)) return null; const d = v.slice(0, 250).filter(Array.isArray).map(t => t.slice(0, 2500).map((n, i) => Math.max(0, Math.min(i ? 100 : 4, Math.round(+n) || 0)))).filter(t => t.length > 2); return d.length ? d : null; }
    return null;
  }
  const blocchi = () => { const l = G.piano.slice(0, G.idx + 1).filter(x => x.k === 'intro').length; return ph === 'lobby' ? null : [l, G.piano.filter(x => x.k === 'intro').length]; };
  function metti(v) { if (ph === 'lobby' || ph === 'end') v = false; pausa = v; disegnaPausa(); }
  function termina() { if (ph === 'lobby' || ph === 'end') return; pausa = false; disegnaPausa(); G.idx = G.piano.length - 2; prossimo(); }
  function disegnaPausa() { const e = $('#pausa'); e.hidden = !pausa; const b = $('#bpausa'); if (b) b.textContent = pausa ? 'Riprendi' : 'Pausa'; }
  const scelti = () => GIOCHI.filter(g => g[0] === 'finale' || !G.no.includes(g[0])).map(g => [g[0], g[G.lungo ? 2 : 1], g[3]]);
  const minuti = () => Math.round(scelti().reduce((t, g) => t + g[1] * g[2] + 35, 0) / 60);

  // ---- scaletta
  function pesca(nome, lista, quanti) {
    let usate = mem.get('usate_' + nome) || [], lib = lista.map((_, i) => i).filter(i => !usate.includes(i));
    if (lib.length < quanti) { usate = []; lib = lista.map((_, i) => i); }
    const out = []; while (out.length < quanti) out.push(lib.splice(Math.floor(Math.random() * lib.length), 1)[0]);
    mem.set('usate_' + nome, [...usate, ...out]); return out.map(i => lista[i]);
  }
  function mescola(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function nuovoPiano() {
    const scal = scelti();
    G.piano = [];
    for (const [b, q] of scal) {
      G.piano.push({ k: 'intro', b, dur: DUR.intro });
      const giro = (o, i) => G.piano.push({ b, num: q > 1 ? `${i + 1} di ${q}` : '', ...o });
      if (b === 'quiz' || b === 'finale') pesca('quiz', QUIZ, q).forEach((d, i) => { const op = mescola(d.slice(1)); giro({ k: 'quiz', q: d[0], op, giusta: op.indexOf(d[1]), dur: DUR.quiz, x2: b === 'finale' }, i); });
      if (b === 'chi') pesca('chi', CHI, q).forEach((d, i) => giro({ k: 'chi', q: 'Chi di noi ' + d, dur: DUR.chi }, i));
      if (b === 'stima') pesca('stima', STIMA, q).forEach((d, i) => giro({ k: 'stima', q: d[0], giusta: d[1], u: d[2], dur: DUR.stima }, i));
      if (b === 'stappa') for (let i = 0; i < q; i++) { const d = 3000 + Math.round(Math.random() * 11000); giro({ k: 'stappa', d, dur: PRE + d + 300 }, i); }
      if (b === 'bluff') pesca('bluff', BLUFF, q).forEach((d, i) => giro({ k: 'scrivi', q: d[0], vera: d[1], riserve: d.slice(2), dur: DUR.scrivi }, i));
      if (b === 'disegno') pesca('disegno', DISEGNO, q).forEach((d, i) => giro({ k: 'disegna', q: d, dur: DUR.disegna }, i));
      G.piano.push({ k: b === 'finale' ? 'end' : 'rank' });
    }
  }
  function inizia() { if (!G.p.length) return; G.p.forEach(p => p.pt = 0); prima = []; nuovoPiano(); G.idx = -1; prossimo(); }
  function prossimo() {
    G.idx++; G.fatto = false; item = G.piano[G.idx]; if (!item) { ph = 'lobby'; G.idx = -1; step = ''; salva(); disegnaT(); invia(); return; }
    step = ep.toString(36) + '.' + (++n); ans = {}; res = {}; rv = null; chiusura = 0; scoppio = false; ultimoTic = 0;
    if (item.q?.includes('{N}')) { const v = G.p.filter(on), l = v.length ? v : G.p; item.q = item.q.replace('{N}', l[Math.floor(Math.random() * l.length)]?.nome || 'il padrone di casa'); }
    if (item.k === 'rank') { const u = classifica().at(-1); pegno = G.p.length > 1 && u ? [u.nome, pesca('pegni', PEGNI, 1)[0]] : null; }
    ph = ['intro', 'rank', 'end'].includes(item.k) ? item.k : 'play';
    fine = item.dur ? Date.now() + item.dur : 0;
    if (ph === 'intro') suona('via'); if (ph === 'end') { suona('vince'); festa(16); }
    salva(); disegnaT(); invia();
  }
  function avanti() {
    if (fermo()) return;
    if (ph === 'lobby') inizia(); else if (ph === 'end') { G.idx = -1; ph = 'lobby'; item = null; step = ''; salva(); disegnaT(); invia(); } else if (ph !== 'play') prossimo();
  }
  // ---- punti
  function perPosto(lista, val) { // lista ordinata; a pari valore, pari punti
    let posto = 0; lista.forEach(([id, a], i) => { if (i && val(a) !== val(lista[i - 1][1])) posto = i; res[id] = PUNTI[Math.min(posto, 9)]; });
  }
  const norma = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').replace(/^(il|lo|la|i|gli|le|l|un|uno|una)(?=.{3})/, '');
  const mischiaId = l => mescola(l).map((o, i) => ['r' + i, ...o]);
  function secondaFase() { // dalle risposte scritte o disegnate alla votazione
    const e = Object.entries(ans), base = { b: item.b, num: item.num, q: item.q }; let nuovo = null;
    if (item.k === 'scrivi') {
      const m = new Map([[norma(item.vera), [item.vera, []]]]);
      for (const [id, a] of e) { const n = norma(a.v) || a.v; if (m.has(n)) m.get(n)[1].push(id); else m.set(n, [a.v, [id]]); }
      for (const f of item.riserve) if (m.size < 4 && !m.has(norma(f))) m.set(norma(f), [f, []]);
      const l = mischiaId([...m.values()]), g = l.find(o => o[1] === item.vera);
      nuovo = { ...base, k: 'vota', op: l.map(o => [o[0], o[1]]), au: Object.fromEntries(l.map(o => [o[0], o[2]])), giusta: g[0], dur: DUR.vota };
    } else if (e.length > 1) {
      const l = mischiaId(e.map(([id, a]) => [id, a.v]));
      nuovo = { ...base, k: 'galleria', op: l.map((o, i) => [o[0], String(i + 1)]), au: Object.fromEntries(l.map(o => [o[0], [o[1]]])), dis: l.map(o => o[2]), dur: DUR.galleria };
    }
    if (nuovo) G.piano.splice(G.idx + 1, 0, nuovo);
    prossimo();
  }
  function chiudi() {
    if (item.k === 'scrivi' || item.k === 'disegna') return secondaFase();
    const e = Object.entries(ans), k = item.k; res = {};
    const dai = (id, n) => res[id] = (res[id] || 0) + n, voti = {}; e.forEach(([, a]) => voti[a.v] = (voti[a.v] || 0) + 1);
    if (k === 'stappa') { e.sort((a, b) => b[1].v - a[1].v); e.forEach(([id, a]) => res[id] = punti(a.v)); rv = { d: item.d, l: e.map(([id, a]) => [id, punti(a.v)]) }; }
    if (k === 'vota') { e.forEach(([id, a]) => { if (a.v === item.giusta) dai(id, 600); }); for (const o in item.au) for (const id of item.au[o]) dai(id, o === item.giusta ? 600 : 300 * (voti[o] || 0)); rv = { ok: item.op.find(o => o[0] === item.giusta)[1], voti }; }
    if (k === 'galleria') { const max = Math.max(0, ...Object.values(voti)); e.forEach(([id]) => dai(id, 100)); for (const o in item.au) dai(item.au[o][0], 350 * (voti[o] || 0) + (max && voti[o] === max ? 400 : 0)); rv = { voti, top: Object.keys(item.au).filter(o => max && voti[o] === max).map(o => item.au[o][0]) }; }
    if (k === 'quiz') { for (const [id, a] of e) res[id] = a.v === item.giusta ? (500 + Math.round(50 * (1 - a.ms / item.dur)) * 10) * (item.x2 ? 2 : 1) : 0; rv = { ok: item.giusta, conta: item.op.map((_, i) => e.filter(x => x[1].v === i).length) }; }
    if (k === 'stima') { e.sort((a, b) => Math.abs(a[1].v - item.giusta) - Math.abs(b[1].v - item.giusta)); perPosto(e, a => Math.abs(a.v - item.giusta)); e.forEach(([id, a]) => { if (a.v === item.giusta) res[id] += 300; }); rv = { ok: item.giusta, l: e.map(([id, a]) => [id, a.v]) }; }
    if (k === 'chi') { const c = {}; e.forEach(([, a]) => c[a.v] = (c[a.v] || 0) + 1); const l = Object.entries(c).sort((a, b) => b[1] - a[1]), max = l[0]?.[1]; const top = l.filter(x => x[1] === max).map(x => x[0]); e.forEach(([id, a]) => res[id] = top.includes(a.v) ? 500 : 0); rv = { l, top }; }
    prima = classifica().map(p => p.id);
    for (const id in res) { const p = perId(id); if (p) p.pt = Math.max(0, p.pt + res[id]); }
    G.fatto = true; ph = 'reveal'; fine = Date.now() + DUR.reveal; suona('bene'); salva(); disegnaT(); invia();
  }
  // ---- orologio
  setInterval(() => {
    const ora = Date.now(), passo = ora - ultimoTick; ultimoTick = ora;
    if (fermo() !== pzPrima) { pzPrima = fermo(); invia(); }
    if (fermo()) { if (fine) fine += passo; if (chiusura) chiusura += passo; return; }
    const rim = fine - ora;
    if (ph === 'play') {
      const vivi = G.p.filter(on), tutti = vivi.length && vivi.every(p => ans[p.id]);
      const b = $('#tempo'); if (b) b.style.transform = `scaleX(${Math.max(0, Math.min(1, rim / item.dur))})`;
      const s = Math.ceil(rim / 1000), num = $('#sec'); if (num) num.textContent = item.k === 'stappa' ? '' : Math.max(0, s);
      if (item.k !== 'stappa' && s <= 5 && s > 0 && s !== ultimoTic) { ultimoTic = s; suona('tic'); }
      if (item.k === 'stappa') { // la TV va 300 ms dopo i telefoni, per non svelare il botto
        const t = item.dur - rim - PRE - 300, e = $('#press'), bt = $('.bott');
        if (e && !scoppio) { e.textContent = t < 0 ? Math.ceil(-t / 1000) : punti(t); if (bt && t > 0 && !calmo) { const f = Math.min(1, t / 14000); bt.style.transform = `rotate(${Math.sin(ora / 28) * (1 + f * 9)}deg) scale(${1 + f * .12})`; } }
        if (!scoppio && t >= item.d - 80) { scoppio = true; e.textContent = 'BOOM!'; bt?.classList.add('esplosa'); fuoco(innerWidth / 2, innerHeight * .35, 140, 1.8); suona('boom'); }
      }
      if (!chiusura && (tutti || rim <= 0)) chiusura = ora + (tutti ? 500 : ['scrivi', 'disegna'].includes(item.k) ? 2000 : 1100); // margine per i telefoni lenti
      if (chiusura && ora >= chiusura) chiudi();
    } else if ((ph === 'intro' || ph === 'reveal') && rim <= 0) prossimo();
  }, 100);
  setInterval(invia, 1500);
  setInterval(() => { statoRete(rete.attivi ? '' : 'Collegamento in corso...'); aggiornaOnline(); }, 1000);

  // ---- disegno
  const pill = p => `<span class="pill" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)}</span>`;
  const testa = () => `<header class="barra"><span class="logo">Ultimo Brindisi</span><span>${blocchi() && ph !== 'end' ? `Sfida ${blocchi()[0]} di ${blocchi()[1]}` : ''}</span><span data-conto></span>${ph === 'lobby' || ph === 'end' ? '' : `<span class="comandi"><button id="bpausa">${pausa ? 'Riprendi' : 'Pausa'}</button><button id="bfine">Termina</button></span>`}<span class="codice">Entra: <b>${G.code}</b></span></header>`;
  const btn = t => `<button class="btn" id="avanti">${t}</button>`;
  function lista() {
    const l = classifica(), max = Math.max(1, l[0]?.pt || 1);
    return `<ol class="classifica ${l.length > (ph === 'end' ? 4 : 8) ? 'due' : ''}">` + l.map((p, i) => { const v = prima.indexOf(p.id), d = v < 0 ? 0 : v - i; return `<li style="--c:${colore(p.c)};--w:${p.pt / max}"><b>${i + 1}</b><span class="chi">${esc(p.av)} ${esc(p.nome)}</span><i>${d > 0 ? '▲' + d : d < 0 ? '▼' + -d : ''}</i><strong>${fmt(p.pt)}</strong></li>`; }).join('') + '</ol>';
  }
  const guadagni = () => `<div class="guadagni">` + Object.entries(res).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([id, v]) => { const p = perId(id); return p ? `<span class="pill" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)} <b>${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}</b></span>` : ''; }).join('') + `</div>`;
  function disegnaT() {
    const i = item || {}, [ico, tit, reg] = BLOCCHI[i.b] || []; let h = testa();
    if (ph === 'lobby') h += `<section class="lobby"><div class="qr">${svgQR(link)}<p>${esc(link.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}<br>codice <b>${G.code}</b></p></div>
      <div><h1>Ultimo Brindisi</h1><p class="sotto">Inquadra il QR col telefono, scegli un nome e aspetta il via.</p><div class="presenti" id="presenti"></div>
      <div class="scelta" role="group" aria-label="Durata"><button data-l="0" aria-pressed="${!G.lungo}">Breve</button><button data-l="1" aria-pressed="${G.lungo}">Completa</button></div>
      <div class="presenti">${GIOCHI.slice(0, -1).map(([g]) => `<button class="gioco" data-g="${g}" aria-pressed="${!G.no.includes(g)}">${BLOCCHI[g][0]} ${BLOCCHI[g][1]}</button>`).join('')}</div>
      <p><b>${scelti().length} sfide, circa ${minuti()} minuti, poi il podio.</b></p>
      <button class="btn" id="avanti" ${G.p.length ? '' : 'disabled'}>Si comincia</button><p class="nota">Il primo entrato può far partire e avanzare il gioco dal telefono. Tocca una sfida per escluderla, un nome per togliere la persona.</p></div></section>`;
    if (ph === 'intro') h += `<section class="centro intro"><div class="icona">${ico}</div><h1>${tit}</h1><p class="sotto">${reg}</p></section>`;
    if (ph === 'play' || ph === 'reveal') {
      const riv = ph === 'reveal'; h += `<section class="round"><div class="info"><span>${ico} ${tit} ${i.num || ''}</span>${riv ? '' : `<span id="conta"></span><b id="sec"></b>`}</div>${riv || i.k === 'stappa' ? '' : '<div class="tempo"><div id="tempo"></div></div>'}`;
      if (i.q) h += `<h2>${i.k === 'disegna' || i.k === 'galleria' ? 'Disegna: ' : ''}${esc(i.q).replace('___', '<u>&emsp;&emsp;&emsp;</u>')}</h2>`;
      if (i.k === 'quiz') h += `<div class="opzioni">` + i.op.map((o, j) => `<div class="op o${j} ${riv ? (j === i.giusta ? 'si' : 'no') : ''}"><b>${'ABCD'[j]}</b><span>${esc(o)}</span>${riv ? `<i>${rv.conta[j]}</i>` : ''}</div>`).join('') + '</div>';
      if (i.k === 'stappa') h += `<div class="pressione">${riv ? '' : BOTTIGLIA}<div><strong id="press">${riv ? 'Esplosione a ' + punti(rv.d) : ''}</strong>${riv ? '' : '<div class="presenti" id="incassi"></div>'}${riv && !rv.l.length ? '<p class="sotto">Tutti inzuppati di spumante!</p>' : ''}</div></div>`;
      if (i.k === 'scrivi') h += `<p class="sotto mezzo">Inventate sul telefono una risposta credibile.</p><div class="cielo">🤥</div>`;
      if (i.k === 'disegna') h += `<p class="sotto mezzo">Dita sul telefono. Il talento non è richiesto.</p><div class="cielo">🎨</div>`;
      if (i.k === 'vota') h += `<div class="balle">` + i.op.map(o => `<div class="${riv ? (o[0] === i.giusta ? 'vera' : 'falsa') : ''}"><b>${esc(o[1])}</b>${riv ? `<small>${o[0] === i.giusta ? 'VERA' : i.au[o[0]].length ? 'di ' + i.au[o[0]].map(x => esc(perId(x)?.nome)).join(', ') : 'inventata dal gioco'} · ${rv.voti[o[0]] || 0} voti</small>` : ''}</div>`).join('') + '</div>';
      if (i.k === 'galleria') h += `<div class="galleria" style="--n:${i.op.length <= 4 ? i.op.length : Math.ceil(i.op.length / 2)};--h:${i.op.length <= 4 ? 40 : i.op.length <= 12 ? 23 : 19}vh">` + i.op.map((o, j) => `<figure class="${riv && rv.top.includes(i.au[o[0]][0]) ? 'top' : ''}">${svgDisegno(i.dis[j])}<figcaption>${riv ? esc(perId(i.au[o[0]][0])?.nome) + ' · ' + (rv.voti[o[0]] || 0) + ' voti' : o[1]}</figcaption></figure>`).join('') + '</div>';
      if (i.k === 'chi' && !riv) h += `<div class="presenti">${G.p.map(pill).join('')}</div>`;
      if (i.k === 'stima' && !riv) h += `<div class="cielo">🤔</div>`;
      if (riv && i.k === 'stima') h += `<div class="esatta">${i.q.startsWith('In che anno') ? i.giusta : fmt(i.giusta)} ${esc(i.u)}</div>`;
      if (riv && i.k === 'stima') h += `<ol class="esiti">` + rv.l.slice(0, 8).map(([id, v]) => { const p = perId(id); return p ? `<li>${pill(p)}<b>${v > 9999 ? fmt(v) : v}</b></li>` : ''; }).join('') + '</ol>';
      if (riv && i.k === 'chi') h += rv.l.length ? `<div class="votati">` + rv.l.slice(0, 5).map(([id, v]) => { const p = perId(id); return p ? `<div class="${rv.top.includes(id) ? 'top' : ''}"><em>${esc(p.av)}</em><b>${esc(p.nome)}</b><span>${v} ${v === 1 ? 'voto' : 'voti'}</span></div>` : ''; }).join('') + '</div>' : '<p class="sotto">Nessun voto!</p>';
      if (riv) h += guadagni() + btn('Avanti'); h += '</section>';
    }
    if (ph === 'rank') h += `<section class="centro"><h1>Classifica</h1>${lista()}${pegno ? `<p class="pegno"><b>Pegno per ${esc(pegno[0])}:</b> ${esc(pegno[1])}</p>` : ''}${btn('Prossima sfida')}</section>`;
    if (ph === 'end') { const t = classifica(); h += `<section class="centro"><h1>${esc(t[0]?.nome)} vince!</h1><div class="podio">` + [1, 0, 2].map(j => t[j] ? `<div class="p${j}" style="--c:${colore(t[j].c)}"><em>${esc(t[j].av)}</em><b>${esc(t[j].nome)}</b><span>${fmt(t[j].pt)}</span></div>` : '').join('') + `</div>${t.length > 3 ? lista() : ''}${btn('Nuova partita')}</section>`; }
    app.className = 'tabellone'; app.innerHTML = h; aggiornaOnline(); contaRisposte();
    $('#avanti')?.addEventListener('click', () => { sbloccaAudio(); avanti(); });
    $('#bpausa')?.addEventListener('click', () => metti(!pausa));
    $('#bfine')?.addEventListener('click', () => { if (confirm('Chiudere la partita e andare al podio?')) termina(); });
    document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = b.dataset.g; G.no = G.no.includes(g) ? G.no.filter(x => x !== g) : [...G.no, g]; disegnaT(); });
    document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { G.lungo = b.dataset.l === '1'; disegnaT(); });
  }
  function aggiornaOnline() {
    const e = $('#presenti'); if (!e) return;
    const h = G.p.length ? G.p.map(p => `<button class="pill ${on(p) ? '' : 'spento'}" data-via="${p.id}" title="Togli ${esc(p.nome)}" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)}</button>`).join('') : '<p class="sotto">Ancora nessuno...</p>';
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  app.addEventListener('click', e => { const b = e.target.closest('[data-via]'); if (b && confirm('Togliere ' + perId(b.dataset.via)?.nome + ' dal gioco?')) { G.via.push(b.dataset.via); G.p = G.p.filter(p => p.id !== b.dataset.via); salva(); disegnaT(); invia(); } });
  function contaRisposte() {
    const e = $('#conta'); if (e) e.textContent = `${Object.keys(ans).length}/${G.p.filter(on).length} ${item.k === 'stappa' ? 'hanno incassato' : 'pronti'}`;
    const c = $('#incassi'); if (c && item.k === 'stappa') c.innerHTML = Object.entries(ans).map(([id, a]) => { const p = perId(id); return p ? `<span class="pill" style="--c:${colore(p.c)}">${esc(p.av)} ${esc(p.nome)} <b>${punti(a.v)}</b></span>` : ''; }).join('');
  }
  $('#pausa').onclick = e => { if (e.target.closest('button')) metti(false); };
  addEventListener('keydown', e => { if (e.key === 'p' && !e.repeat) metti(!pausa); if ((e.code === 'Space' || e.key === 'ArrowRight') && ph !== 'lobby' && !e.repeat) { e.preventDefault(); avanti(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { schermoAcceso(); rete.controlla(true); } });
  if (salvato && G.idx >= 0) { if (!G.fatto) G.idx--; prossimo(); } else disegnaT();
}
function statoRete(t) { const e = $('#stato'); e.hidden = !t; if (e.textContent !== t) e.textContent = t; }
