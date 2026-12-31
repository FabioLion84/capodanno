(function () {
  const pulisci = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const io = mem.get('io') || {}, code = pulisci(par.get('s')), salvata = mem.get('partita2');
  if (io.code && io.code === code && io.nome && AV.includes(io.avatar)) return avviaTelefono(code, io.nome, io.avatar); // rientro automatico
  let av = AV.includes(io.avatar) ? io.avatar : AV[Math.floor(Math.random() * AV.length)];
  const riprendi = salvata && Date.now() - salvata.quando < 8 * 36e5;
  app.className = 'telefono porta';
  app.innerHTML = `<section class="centro"><h1>Ultimo Brindisi</h1><p class="sotto">Le sfide di Capodanno, tutti contro tutti.</p>
  <form id="entra"><label for="nome">Il tuo nome o alias</label><input id="nome" maxlength="14" autocomplete="off" required value="${esc(io.nome)}">
  <fieldset><legend>Avatar</legend><div class="avatar">${AV.map(a => `<button type="button" data-a="${a}" aria-pressed="${a === av}">${a}</button>`).join('')}</div></fieldset>
  ${code.length === 4 ? '' : '<label for="cod">Codice sul tabellone</label><input id="cod" maxlength="4" autocomplete="off" autocapitalize="characters" required pattern="[A-Za-z]{4}" title="4 lettere">'}
  <button class="btn">Entra${code.length === 4 ? ' nella partita ' + code : ''}</button></form>
  ${code.length === 4 ? '' : `<div class="ospite"><p>Sei su TV o computer?</p>${riprendi ? `<button class="btn due" id="riprendi">Riprendi partita ${esc(salvata.code)}</button>` : ''}<button class="btn due" id="crea">Apri il tabellone</button></div>`}</section>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { av = b.dataset.a; app.querySelectorAll('[data-a]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#entra').onsubmit = e => { e.preventDefault(); const n = $('#nome').value.trim(), c = code.length === 4 ? code : pulisci($('#cod').value); if (!n || c.length !== 4) return; history.replaceState(null, '', '?s=' + c); avviaTelefono(c, n, av); };
  $('#crea')?.addEventListener('click', () => avviaTabellone()); $('#riprendi')?.addEventListener('click', () => avviaTabellone(salvata));
})();
