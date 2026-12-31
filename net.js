// Mini client MQTT 3.1.1 su WebSocket (QoS 0), collegato a più server insieme.
// I messaggi contengono sempre lo stato completo, quindi doppioni e perdite non fanno danni.
const SERVER = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
class Rete {
  constructor(topic, onMsg) {
    this.topic = topic; this.onMsg = onMsg; this.enc = new TextEncoder(); this.dec = new TextDecoder();
    this.link = SERVER.map(url => ({ url, ok: false, ws: null, tent: 0, visto: 0 }));
    this.link.forEach(l => this.apri(l));
    this.timer = setInterval(() => this.controlla(), 5000);
  }
  get attivi() { return this.link.filter(l => l.ok).length; }
  str(s) { const b = this.enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  pacchetto(tipo, corpo) {
    const len = []; let n = corpo.length;
    do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; len.push(b); } while (n);
    return new Uint8Array([tipo, ...len, ...corpo]);
  }
  apri(l) {
    clearTimeout(l.t);
    let ws; try { ws = new WebSocket(l.url, 'mqtt'); } catch { return; }
    l.ws = ws; l.ok = false; l.visto = Date.now(); l.buf = new Uint8Array(0);
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(this.pacchetto(0x10, [...this.str('MQTT'), 4, 2, 0, 60, ...this.str('cap' + Math.random().toString(36).slice(2, 14))]));
    ws.onmessage = e => { if (l.ws === ws) { l.visto = Date.now(); this.leggi(l, new Uint8Array(e.data)); } };
    ws.onclose = () => { if (l.ws !== ws) return; l.ok = false; l.ws = null; l.t = setTimeout(() => this.apri(l), Math.min(8000, 600 * 2 ** l.tent++)); };
    ws.onerror = () => {};
  }
  leggi(l, dati) {
    const b = new Uint8Array(l.buf.length + dati.length); b.set(l.buf); b.set(dati, l.buf.length);
    let i = 0;
    while (i + 2 <= b.length) {
      let p = i + 1, len = 0, m = 1, x;
      do { if (p >= b.length) { l.buf = b.slice(i); return; } x = b[p++]; len += (x & 127) * m; m *= 128; } while (x & 128);
      if (p + len > b.length) break;
      const tipo = b[i] >> 4, corpo = b.subarray(p, p + len);
      if (tipo === 2 && corpo[1] === 0) { l.ws.send(this.pacchetto(0x82, [0, 1, ...this.str(this.topic), 0])); }
      else if (tipo === 9) { l.ok = true; l.tent = 0; }
      else if (tipo === 3) {
        const t = corpo[0] * 256 + corpo[1];
        try { const o = JSON.parse(this.dec.decode(corpo.subarray(2 + t))); if (o && typeof o === 'object') this.onMsg(o); } catch (e) { console.warn('messaggio scartato', e.message); }
      }
      i = p + len;
    }
    l.buf = b.slice(i);
  }
  invia(topic, obj) {
    const m = this.pacchetto(0x30, [...this.str(topic), ...this.enc.encode(JSON.stringify(obj))]);
    for (const l of this.link) if (l.ok && l.ws.readyState === 1) l.ws.send(m);
  }
  controlla(subito) {
    const ora = Date.now();
    for (const l of this.link) {
      if (!l.ws) { if (subito) this.apri(l); continue; }
      if (ora - l.visto > 25000) { const w = l.ws; l.ws = null; l.ok = false; try { w.close(); } catch {} this.apri(l); }
      else if (l.ok && ora - l.visto > 9000 && l.ws.readyState === 1) l.ws.send(new Uint8Array([0xC0, 0]));
    }
  }
}
if (typeof module !== 'undefined') module.exports = { Rete };
