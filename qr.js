// QR code versione 4-L (fino a 78 caratteri), maschera 0. Restituisce una matrice 33x33.
function creaQR(testo) {
  const dati = [...new TextEncoder().encode(testo)]; if (dati.length > 78) throw Error('link troppo lungo');
  let bit = '0100' + dati.length.toString(2).padStart(8, '0') + dati.map(b => b.toString(2).padStart(8, '0')).join('') + '0000';
  bit = bit.slice(0, 640); while (bit.length % 8) bit += '0';
  const cw = bit.match(/.{8}/g).map(x => parseInt(x, 2)); for (let i = 0; cw.length < 80; i++) cw.push(i % 2 ? 0x11 : 0xEC);
  const mul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = (r << 1) ^ ((r >> 7) * 0x11D); r ^= ((b >> i) & 1) * a; } return r; };
  const gen = Array(20).fill(0); gen[19] = 1; let root = 1;
  for (let i = 0; i < 20; i++) { for (let j = 0; j < 20; j++) { gen[j] = mul(gen[j], root); if (j < 19) gen[j] ^= gen[j + 1]; } root = mul(root, 2); }
  const ec = Array(20).fill(0);
  for (const b of cw) { const f = b ^ ec.shift(); ec.push(0); gen.forEach((g, i) => ec[i] ^= mul(g, f)); }
  const tutti = [...cw, ...ec], N = 33, m = Array.from({ length: N }, () => Array(N).fill(null));
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = !!v; };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(26 + dx, 26 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  const f = 0b111011111000100, b = i => (f >> i) & 1;
  for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
  for (let i = 0; i < 8; i++) set(N - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, b(i)); set(8, N - 8, 1);
  let k = 0;
  for (let c = N - 1; c >= 1; c -= 2) { if (c === 6) c = 5; for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) {
    const x = c - j, y = ((c + 1) & 2) === 0 ? N - 1 - v : v;
    if (m[y][x] === null) { const d = k < 800 ? (tutti[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; m[y][x] = !!(d ^ ((x + y) % 2 === 0)); }
  } }
  return m;
}
function svgQR(testo) {
  let d = ''; creaQR(testo).forEach((r, y) => r.forEach((v, x) => { if (v) d += `M${x + 3} ${y + 3}h1v1h-1z`; }));
  return `<svg viewBox="0 0 39 39" shape-rendering="crispEdges" role="img" aria-label="QR per entrare"><rect width="39" height="39" fill="#fff"/><path d="${d}" fill="#0b1626"/></svg>`;
}
