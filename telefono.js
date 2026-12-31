// Il telefono mostra lo stato ricevuto dal tabellone e rimanda sempre l'ultima risposta.
function avviaTelefono(code, nome, avatar) {
  schermoAcceso(); sbloccaAudio();
  let id = mem.get('id'); if (!/^[a-z0-9]{8,12}$/.test(id || '')) { id = (Math.random().toString(36).slice(2) + 'abcdefghij').slice(0, 10); mem.set('id', id); }
  mem.set('io', { nome, avatar, code });
  let S = null, chiave = '', r = '', v = null, ms = 0, go = '', arrivo = 0, ultimo = 0, tapInviati = 0, scoppioA = 0, fineLoc = 0, timer = [];
  const rete = new Rete(TOP(code) + '/h', ricevi), nato = Date.now();
  const invia = () => { ultimo = Date.now(); rete.invia(TOP(code) + '/p', { id, n: nome, a: avatar, r, v, ms, go }); };
  const vibra = x => { try { navigator.vibrate?.(x); } catch {} };
  const io = () => S?.p.find(p => p[0] === id);
  function ricevi(m) {
    if (!Array.isArray(m.p) || !m.s) return;
    if (S && (m.e < S.e || (m.e === S.e && m.s <= S.s))) return;
    S = m; arrivo = Date.now(); statoRete('');
    if ((m.via || []).includes(id)) { mem.set('id', null); mem.set('io', { nome, avatar }); location.reload(); return; }
    if (m.ph === 'play' && r !== m.step) { r = m.step; v = null; ms = 0; go = ''; timer.forEach(clearTimeout); timer = []; tapInviati = 0; scoppioA = 0; fineLoc = performance.now() + m.left; }
    const k = [m.ph, m.step, m.capo === id, io()?.join(), m.ph === 'lobby' ? m.p.length : ''].join('|');
    if (k !== chiave && !(m.ph === 'play' && chiave.startsWith('play|' + m.step + '|'))) { chiave = k; disegna(); }
    else if (k !== chiave) chiave = k;
  }
  function rispondi(x) { if (v !== null || S?.ph !== 'play') return; v = x; ms = Math.round(Math.max(0, S.g.dur - (fineLoc - performance.now()))); vibra(30); invia(); }
  function pulsanteCapo(t) { return S.capo === id ? `<button class="btn" id="go">${t}</button>` : ''; }
  function disegna() {
    app.className = 'telefono'; const me = io(), g = S.g || {}, ord = [...S.p].sort((a, b) => b[3] - a[3]), posto = ord.findIndex(p => p[0] === id) + 1;
    let h = `<header class="barra"><span class="chi">${esc(avatar)} ${esc(me?.[1] || nome)}</span>${S.ph === 'lobby' ? '<span data-conto></span>' : `<span>${posto}° · <b>${fmt(me?.[3])}</b></span>`}</header>`;
    if (!me) h += `<section class="centro"><div class="icona">⏳</div><h2>Ti sto facendo entrare...</h2></section>`;
    else if (S.ph === 'lobby') h += `<section class="centro"><div class="icona salta">${esc(avatar)}</div><h1>Sei dentro!</h1><p class="sotto">${S.p.length === 1 ? 'Sei la prima persona arrivata.' : 'Siete in ' + S.p.length + '.'} Tieni aperta questa pagina.</p>${pulsanteCapo('Ci siamo tutti, via!')}<button class="link" id="cambia">Cambia nome o avatar</button></section>`;
    else if (S.ph === 'intro') { const b = BLOCCHI[g.b] || ['', '', '']; h += `<section class="centro"><div class="icona">${b[0]}</div><h1>${b[1]}</h1><p class="sotto">${b[2]}</p></section>`; }
    else if (S.ph === 'play') {
      h += `<div class="tempo"><div id="tempo"></div></div><section class="gioca">`;
      if (g.q) h += `<h2>${esc(g.q)}</h2>`;
      if (g.k === 'quiz') h += `<div class="opzioni">${(g.op || []).map((o, i) => `<button class="op o${i}" data-v="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
      if (g.k === 'chi') h += `<div class="nomi">${S.p.map((p, i) => `<button data-v="${esc(p[0])}" style="--c:${colore(i)}"><em>${esc(p[2])}</em>${esc(p[1])}</button>`).join('')}</div>`;
      if (g.k === 'stima') h += `<form id="stima"><label for="num">La tua stima${g.u ? ' in ' + esc(g.u) : ''}</label><input id="num" inputmode="decimal" autocomplete="off" maxlength="12"><button class="btn">Invia</button></form>`;
      if (g.k === 'tap') h += `<button class="tappo" id="tappo"><em>🍾</em><b id="ntap">Pronti...</b></button>`;
      if (g.k === 'react') h += `<button class="riflesso" id="riflesso"><em>🧨</em><b>Aspetta...</b></button>`;
      h += `<p class="inviata" id="inviata" role="status"></p></section>`;
    } else if (S.ph === 'reveal') {
      const p = Number(S.res?.[id] ?? 0), ho = r === S.step && v !== null; let d = '';
      if (g.k === 'quiz') d = 'Risposta giusta: ' + esc(g.op?.[S.rv?.ok]);
      if (g.k === 'stima') d = 'Era ' + esc(S.rv?.ok) + (g.u ? ' ' + esc(g.u) : '');
      if (g.k === 'react' && ho) d = v < 0 ? 'Troppo presto!' : 'Il tuo tempo: ' + v + ' ms'; if (g.k === 'tap' && ho) d = v + ' tocchi';
      if (g.k === 'chi') d = 'Più votato: ' + (S.rv?.top || []).map(x => esc(S.p.find(q => q[0] === x)?.[1])).join(', ');
      h += `<section class="centro esito ${p > 0 ? 'bene' : 'male'}"><h1>${p > 0 ? '+' + fmt(p) : p < 0 ? '−' + fmt(-p) : 'Niente punti'}</h1><p class="sotto">${d}</p>${pulsanteCapo('Avanti')}</section>`; vibra(p > 0 ? [40, 40, 80] : 20);
    } else {
      const fine = S.ph === 'end'; if (fine && posto <= 3) festa(8);
      h += `<section class="centro"><div class="icona">${['🥇', '🥈', '🥉'][posto - 1] || esc(avatar)}</div><h1>${posto}° posto</h1><p class="sotto">${fmt(me[3])} punti${posto > 1 ? `, a ${fmt(ord[posto - 2][3] - me[3])} da ${esc(ord[posto - 2][1])}` : ''}</p><ol class="mini">${ord.slice(0, 20).map((p, i) => `<li class="${p[0] === id ? 'io' : ''}"><b>${i + 1}</b><span>${esc(p[2])} ${esc(p[1])}</span><strong>${fmt(p[3])}</strong></li>`).join('')}</ol>${pulsanteCapo(fine ? 'Nuova partita' : 'Prossima sfida')}</section>`;
    }
    app.innerHTML = h; collega(g);
  }
  function collega(g) {
    $('#go')?.addEventListener('click', e => { go = S.step + S.ph; e.target.disabled = true; invia(); setTimeout(() => { e.target.disabled = false; }, 2500); });
    $('#cambia')?.addEventListener('click', () => { mem.set('io', { nome, avatar }); location.reload(); });
    if (S.ph !== 'play') return;
    const segna = t => { const e = $('#inviata'); if (e) e.textContent = t; };
    const scelte = document.querySelectorAll('[data-v]');
    const mostra = () => { scelte.forEach(b => { b.disabled = true; b.classList.toggle('scelto', b.dataset.v === String(v)); }); segna('Risposta inviata'); };
    scelte.forEach(b => b.onclick = () => { rispondi(g.k === 'quiz' ? +b.dataset.v : b.dataset.v); mostra(); });
    if (v !== null && scelte.length) mostra();
    const f = $('#stima'); if (f) { f.onsubmit = e => { e.preventDefault(); const x = numero($('#num').value); if (x === null) { segna('Scrivi un numero'); return; } rispondi(x); $('#num').disabled = true; f.querySelector('button').disabled = true; $('#num').blur(); segna('Risposta inviata'); }; }
    const t = $('#tappo'); if (t) { v ??= 0;
      t.onpointerdown = e => { e.preventDefault(); const rim = fineLoc - performance.now(); if (rim > 10000 || rim < 0) return; v++; $('#ntap').textContent = v; t.style.setProperty('--s', 1 + (v % 2) * .06); if (Date.now() - tapInviati > 180) { tapInviati = Date.now(); invia(); } };
      timer.push(setTimeout(() => { $('#ntap') && ($('#ntap').textContent = 'VIA!'); t.classList.add('via'); vibra(80); }, Math.max(0, fineLoc - performance.now() - 10000)), setTimeout(() => { t.disabled = true; invia(); }, Math.max(0, fineLoc - performance.now()))); }
    const q = $('#riflesso'); if (q) {
      const attesa = fineLoc - performance.now() - (g.dur - g.d);
      if (attesa < 0) { q.innerHTML = '<em>⏳</em><b>Al prossimo fuoco</b>'; return; }
      timer.push(setTimeout(() => requestAnimationFrame(ts => { if (v !== null) return; q.classList.add('bum'); q.innerHTML = '<em>🎆</em><b>TOCCA!</b>'; scoppioA = ts; }), attesa));
      q.onpointerdown = e => { e.preventDefault(); if (v !== null) return; const t = scoppioA ? Math.round(performance.now() - scoppioA) : -1, x = t < 80 ? -1 : t; rispondi(x); q.classList.remove('bum'); q.innerHTML = x < 0 ? '<em>🙈</em><b>Troppo presto!</b>' : `<em>⚡</em><b>${x} ms</b>`; };
    }
  }
  // accetta 384.400 e 1,5
  function numero(s) { s = s.trim().replace(/\s/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); s = s.replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(s) ? +s : null; }
  setInterval(() => {
    const b = $('#tempo'); if (b && S?.g?.dur) b.style.transform = `scaleX(${Math.max(0, Math.min(1, (fineLoc - performance.now()) / S.g.dur))})`;
    const inSospeso = S?.ph === 'play' && v !== null && S.g?.k !== 'tap' && !(S.ok || []).includes(id);
    if (Date.now() - ultimo > (inSospeso ? 600 : 2500)) invia();
    if (!S) statoRete(Date.now() - nato > 7000 ? 'Non trovo la partita ' + code + '. Il tabellone è aperto?' : ''); else if (Date.now() - arrivo > 6000) statoRete('Riprovo a collegarmi...');
  }, 200);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { schermoAcceso(); rete.controlla(true); invia(); } });
  app.className = 'telefono'; app.innerHTML = `<section class="centro"><div class="icona salta">${esc(avatar)}</div><h2>Entro nella partita ${esc(code)}...</h2><button class="link" id="esci">Cambia codice</button></section>`;
  $('#esci').onclick = () => { mem.set('io', { nome, avatar }); location.href = location.pathname; };
}
