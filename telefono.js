// Il telefono mostra lo stato ricevuto dal tabellone e rimanda sempre l'ultima risposta.
function avviaTelefono(code, nome, avatar) {
  schermoAcceso(); sbloccaAudio();
  let id = mem.get('id'); if (!/^[a-z0-9]{8,12}$/.test(id || '')) { id = (Math.random().toString(36).slice(2) + 'abcdefghij').slice(0, 10); mem.set('id', id); }
  mem.set('io', { nome, avatar, code });
  let S = null, chiave = '', r = '', v = null, ms = 0, go = '', arrivo = 0, ultimo = 0, fineLoc = 0, cm = null, bozza = null, testo = '';
  const rete = new Rete(TOP(code) + '/h', ricevi), nato = Date.now();
  const invia = () => { ultimo = Date.now(); rete.invia(TOP(code) + '/p', { id, n: nome, a: avatar, r, v: (S?.ok || []).includes(id) && S?.step === r ? null : v, ms, go, cm }); };
  const vibra = x => { try { navigator.vibrate?.(x); } catch {} };
  const io = () => S?.p.find(p => p[0] === id);
  function ricevi(m) {
    if (!Array.isArray(m.p) || !m.s) return;
    if (S && (m.e < S.e || (m.e === S.e && m.s <= S.s))) return;
    const eraFermo = S?.pz; S = m; arrivo = Date.now(); statoRete('');
    if ((m.via || []).includes(id)) { mem.set('id', null); mem.set('io', { nome, avatar }); location.reload(); return; }
    if (m.ph === 'play' && r !== m.step) { r = m.step; v = null; ms = 0; go = ''; bozza = []; testo = ''; fineLoc = performance.now() + m.left; }
    if (m.ph === 'play' && (m.pz || eraFermo)) fineLoc = performance.now() + m.left;
    pausaTel();
    const k = [m.ph, m.step, m.capo === id, io()?.join(), m.ph === 'lobby' ? m.p.length : ''].join('|');
    if (k !== chiave && !(m.ph === 'play' && chiave.startsWith('play|' + m.step + '|'))) { chiave = k; disegna(); }
    else if (k !== chiave) chiave = k;
  }
  function rispondi(x) { if (v !== null || S?.ph !== 'play' || S.pz) return; v = x; ms = Math.round(Math.max(0, S.g.dur - (fineLoc - performance.now()))); vibra(30); invia(); }
  function pulsanteCapo(t) { return S.capo === id ? `<button class="btn" id="go">${t}</button>` : ''; }
  const comanda = x => { cm = [S.e, Math.random().toString(36).slice(2, 9), x]; invia(); };
  function pausaTel() {
    const e = $('#pausa'), h = S.pz ? `<b>Pausa</b><small>Si riprende tra poco.</small>${S.capo === id ? '<button class="btn">Riprendi</button>' : ''}` : '';
    e.hidden = !S.pz; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
    const c = $('#comandi'); c.hidden = S.capo !== id || S.pz || ['lobby', 'end'].includes(S.ph); document.body.classList.toggle('capo', !c.hidden);
  }
  $('#pausa').onclick = e => { if (e.target.closest('button')) comanda('r'); };
  $('#comandi').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c === 'p') comanda('p'); else if (confirm('Chiudere la partita e andare al podio?')) comanda('f'); };
  function disegna() {
    app.className = 'telefono'; const me = io(), g = S.g || {}, ord = [...S.p].sort((a, b) => b[3] - a[3]), posto = ord.findIndex(p => p[0] === id) + 1;
    let h = `<header class="barra"><span class="chi">${esc(avatar)} ${esc(me?.[1] || nome)}</span>${S.ph === 'lobby' ? '<span data-conto></span>' : `<span>${posto}° · <b>${fmt(me?.[3])}</b></span>`}</header>`;
    if (!me) h += `<section class="centro"><div class="icona">⏳</div><h2>Ti sto facendo entrare...</h2></section>`;
    else if (S.ph === 'lobby') h += `<section class="centro"><div class="icona salta">${esc(avatar)}</div><h1>Sei dentro!</h1><p class="sotto">${S.p.length === 1 ? 'Sei la prima persona arrivata.' : 'Siete in ' + S.p.length + '.'} Tieni aperta questa pagina.</p>${pulsanteCapo('Ci siamo tutti, via!')}<button class="link" id="cambia">Cambia nome o avatar</button></section>`;
    else if (S.ph === 'intro') { const b = BLOCCHI[g.b] || ['', '', '']; h += `<section class="centro"><div class="icona">${b[0]}</div><h1>${b[1]}</h1><p class="sotto">${b[2]}</p>${S.bl ? `<p>Sfida ${esc(S.bl[0])} di ${esc(S.bl[1])}</p>` : ''}</section>`; }
    else if (S.ph === 'play') {
      h += `${g.k === 'stappa' ? '' : '<div class="tempo"><div id="tempo"></div></div>'}<section class="gioca">`;
      if (g.q) h += `<h2>${g.k === 'disegna' || g.k === 'galleria' ? 'Disegna: ' : ''}${esc(g.q).replace('___', '<u>&emsp;&emsp;&emsp;</u>')}</h2>`;
      if (g.k === 'quiz') h += `<div class="opzioni">${(g.op || []).map((o, i) => `<button class="op o${i}" data-v="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
      if (g.k === 'chi') h += `<div class="nomi">${S.p.map((p, i) => `<button data-v="${esc(p[0])}" style="--c:${colore(i)}"><em>${esc(p[2])}</em>${esc(p[1])}</button>`).join('')}</div>`;
      if (g.k === 'stima') h += `<form id="stima"><label for="num">La tua stima${g.u ? ' in ' + esc(g.u) : ''}</label><input id="num" inputmode="decimal" autocomplete="off" maxlength="12"><button class="btn">Invia</button></form>`;
      if (g.k === 'stappa') h += `<button class="tappo" id="tappo"><em>🍾</em><b id="ntap"></b><span id="cosa">Tieniti pronto</span></button>`;
      if (g.k === 'scrivi') h += `<form id="scrivi"><label for="balla">La tua balla credibile</label><input id="balla" maxlength="40" autocomplete="off"><button class="btn">Invia</button><p class="sotto">Scrivi solo ciò che riempie il buco.</p></form>`;
      if (g.k === 'vota') h += `<p class="sotto">Qual è quella vera?</p><div class="lista">${(g.op || []).filter(o => !(g.au?.[o[0]] || []).includes(id)).map(o => `<button data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
      if (g.k === 'galleria') h += `<p class="sotto">Guarda la TV e vota il disegno migliore.</p><div class="numeri">${(g.op || []).filter(o => !(g.au?.[o[0]] || []).includes(id)).map(o => `<button data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
      if (g.k === 'disegna') h += `<canvas id="foglio" width="640" height="640" aria-label="Foglio da disegno"></canvas><div class="tinte">${TINTE.map((c, i) => `<button data-t="${i}" style="background:${c}" aria-label="Colore ${i + 1}" aria-pressed="${i === 0}"></button>`).join('')}<button id="annulla">Annulla</button></div><button class="btn" id="fatto">Ho finito</button>`;
      h += `<p class="inviata" id="inviata" role="status"></p></section>`;
    } else if (S.ph === 'reveal') {
      const p = Number(S.res?.[id] ?? 0), ho = r === S.step && v !== null; let d = '';
      if (g.k === 'quiz') d = 'Risposta giusta: ' + esc(g.op?.[S.rv?.ok]);
      if (g.k === 'stima') d = 'Era ' + esc(S.rv?.ok) + (g.u ? ' ' + esc(g.u) : '');
      if (g.k === 'stappa') d = ho ? 'Hai incassato in tempo. Esplodeva a ' + punti(S.rv?.d) + '.' : 'È esplosa prima che incassassi.';
      if (g.k === 'vota') d = 'Era vera: ' + esc(S.rv?.ok);
      if (g.k === 'galleria') d = 'Miglior artista: ' + (S.rv?.top || []).map(x => esc(S.p.find(q => q[0] === x)?.[1])).join(', ');
      if (g.k === 'chi') d = 'Più votato: ' + (S.rv?.top || []).map(x => esc(S.p.find(q => q[0] === x)?.[1])).join(', ');
      h += `<section class="centro esito ${p > 0 ? 'bene' : 'male'}"><h1>${p > 0 ? '+' + fmt(p) : p < 0 ? '−' + fmt(-p) : 'Niente punti'}</h1><p class="sotto">${d}</p>${pulsanteCapo('Avanti')}</section>`; vibra(p > 0 ? [40, 40, 80] : 20);
    } else {
      const fine = S.ph === 'end'; if (fine && posto <= 3) festa(8);
      h += `<section class="centro"><div class="icona">${['🥇', '🥈', '🥉'][posto - 1] || esc(avatar)}</div><h1>${posto}° posto</h1><p class="sotto">${fmt(me[3])} punti${posto > 1 ? `, a ${fmt(ord[posto - 2][3] - me[3])} da ${esc(ord[posto - 2][1])}` : ''}</p>${S.pg ? `<p class="pegno"><b>Pegno per ${esc(S.pg[0])}:</b> ${esc(S.pg[1])}</p>` : ''}<ol class="mini">${ord.slice(0, 20).map((p, i) => `<li class="${p[0] === id ? 'io' : ''}"><b>${i + 1}</b><span>${esc(p[2])} ${esc(p[1])}</span><strong>${fmt(p[3])}</strong></li>`).join('')}</ol>${pulsanteCapo(fine ? 'Nuova partita' : 'Prossima sfida')}</section>`;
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
    const w = $('#scrivi'); if (w) { const c = $('#balla'); c.value = testo; const chiuso = () => { c.disabled = true; w.querySelector('button').disabled = true; segna('Balla inviata'); }; c.oninput = () => testo = c.value; w.onsubmit = e => { e.preventDefault(); if (!testo.trim()) return segna('Scrivi qualcosa'); rispondi(testo.trim()); c.blur(); chiuso(); }; if (v !== null) chiuso(); }
    const t = $('#tappo'); if (t) {
      const giro = () => { if (!t.isConnected || S.ph !== 'play') return; requestAnimationFrame(giro); if (v !== null || S.pz) return;
        const e = g.dur - (fineLoc - performance.now()) - PRE; if (e < 0) { $('#ntap').textContent = Math.ceil(-e / 1000); return; }
        if (e >= g.d) { if (!t.disabled) { t.disabled = true; t.className = 'tappo persa'; $('#ntap').textContent = 'BOOM!'; $('#cosa').textContent = 'Troppo tardi'; vibra(300); } return; }
        t.classList.add('via'); $('#ntap').textContent = punti(e); $('#cosa').textContent = 'TOCCA PER INCASSARE'; t.style.setProperty('--f', Math.min(100, e / 140) + '%'); };
      t.onpointerdown = ev => { ev.preventDefault(); const e = Math.round(g.dur - (fineLoc - performance.now()) - PRE); if (e < 0 || e >= g.d || v !== null || S.pz) return; rispondi(e); t.className = 'tappo salva'; $('#ntap').textContent = '+' + punti(e); $('#cosa').textContent = 'Al sicuro! Guarda gli altri rischiare'; };
      giro(); }
    const f2 = $('#foglio'); if (f2) {
      const c = f2.getContext('2d'); let tinta = 0, cur = null; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 12;
      const ridai = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 640, 640); for (const l of bozza) { c.strokeStyle = TINTE[l[0]]; c.beginPath(); c.moveTo(l[1] * 6.4, l[2] * 6.4); for (let i = 1; i + 1 < l.length; i += 2) c.lineTo(l[i] * 6.4, l[i + 1] * 6.4); c.stroke(); } };
      const pos = e => { const b = f2.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top].map(n => Math.max(0, Math.min(100, Math.round(n / b.width * 100)))); };
      const pieno = () => bozza.reduce((n, l) => n + l.length, 0) > 5000;
      f2.onpointerdown = e => { e.preventDefault(); if (v !== null || pieno()) return; try { f2.setPointerCapture(e.pointerId); } catch {} cur = [tinta, ...pos(e)]; bozza.push(cur); ridai(); };
      f2.onpointermove = e => { if (!cur || v !== null || pieno()) return; const [x, y] = pos(e), n = cur.length; if (Math.hypot(x - cur[n - 2], y - cur[n - 1]) >= 1.4) { cur.push(x, y); ridai(); } };
      f2.onpointerup = f2.onpointercancel = () => cur = null;
      document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tinta = +b.dataset.t; document.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
      const chiuso = () => { $('#fatto').disabled = $('#annulla').disabled = true; segna('Capolavoro inviato'); };
      $('#annulla').onclick = () => { bozza.pop(); ridai(); }; $('#fatto').onclick = () => { if (!bozza.length) return segna('Disegna almeno una linea'); rispondi(bozza); chiuso(); };
      ridai(); if (v !== null) chiuso(); }
  }
  // accetta 384.400 e 1,5
  function numero(s) { s = s.trim().replace(/\s/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); s = s.replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(s) ? +s : null; }
  setInterval(() => {
    const b = $('#tempo'); if (b && S?.g?.dur && !S.pz) b.style.transform = `scaleX(${Math.max(0, Math.min(1, (fineLoc - performance.now()) / S.g.dur))})`;
    if (S?.ph === 'play' && v === null && !S.pz && fineLoc - performance.now() < 100) { if (S.g.k === 'disegna' && bozza.length) { rispondi(bozza); $('#fatto').disabled = true; } if (S.g.k === 'scrivi' && testo.trim()) { rispondi(testo.trim()); $('#balla').disabled = true; } }
    const inSospeso = S?.ph === 'play' && v !== null && !(S.ok || []).includes(id);
    if (Date.now() - ultimo > (inSospeso ? 600 : 2500)) invia();
    if (!S) statoRete(Date.now() - nato > 7000 ? 'Non trovo la partita ' + code + '. Il tabellone è aperto?' : ''); else if (Date.now() - arrivo > 6000) statoRete('Riprovo a collegarmi...');
  }, 200);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { schermoAcceso(); rete.controlla(true); invia(); } });
  app.className = 'telefono'; app.innerHTML = `<section class="centro"><div class="icona salta">${esc(avatar)}</div><h2>Entro nella partita ${esc(code)}...</h2><button class="link" id="esci">Cambia codice</button></section>`;
  $('#esci').onclick = () => { mem.set('io', { nome, avatar }); location.href = location.pathname; };
}
