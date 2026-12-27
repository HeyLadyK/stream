/* Softens the clicks and pops on old records (the radio's 78s). It listens a few milliseconds ahead: a very short, sharp spike
   that stands well above the music around it is smoothed over, joining the good sound on each side. Anything longer than about
   2.5 ms is left alone, so drums and plucked strings keep their attack. The overlay sets the strength for each song; 0 is off.
   It runs in the browser's audio thread (an AudioWorklet) and costs very little. */
class Declick {
  constructor(rate) {
    this.L = 160; this.N = 1024; this.margin = 6; this.maxLen = Math.round((rate || 44100) * 0.0025);
    this.k = 0; this.ch = [];
  }
  chan(i) {
    if (!this.ch[i]) this.ch[i] = { buf: new Float32Array(this.N), w: 0, p1: 0, p2: 0, env: 0.001, regs: [], open: null };
    return this.ch[i];
  }
  run(i, inp, out) {   // one block of one channel; output lags input by L samples
    const c = this.chan(i), N = this.N, L = this.L, k = this.k, M = this.margin;
    for (let n = 0; n < inp.length; n++) {
      const x = inp[n], w = c.w; c.buf[w % N] = x;
      const d = x - 2 * c.p1 + c.p2; c.p2 = c.p1; c.p1 = x; const ad = d < 0 ? -d : d;
      const open = c.open;
      if (k > 0 && (ad > k * c.env + 0.0003 || (open && ad > 0.33 * k * c.env))) {   // a spike, or the tail of one still well above the music
        if (open) open.end = w + M; else c.open = { start: w - M, end: w + M };
      } else {
        c.env += (ad - c.env) * 0.0005;   // the music's own sharpness, about 50 ms, not counting spikes
        if (open && w > open.end) { if (open.end - open.start <= this.maxLen + 2 * M) c.regs.push(open); c.open = null; }
      }
      if (c.open && c.open.end - c.open.start > this.maxLen + 2 * M) c.open = null;   // too long to be a click
      const r = w - L; let y = r >= 0 ? c.buf[r % N] : 0;
      while (c.regs.length && c.regs[0].end < r) c.regs.shift();
      const g = c.regs[0];
      if (g && r >= g.start && r <= g.end) {   // a smooth curve that meets the good sound on each side at the same slope
        const B = i => c.buf[(i + N) % N], p0 = B(g.start - 1), p1 = B(g.end + 1), m0 = p0 - B(g.start - 2), m1 = B(g.end + 2) - p1;
        const len = g.end - g.start + 2, t = (r - g.start + 1) / len, t2 = t * t, t3 = t2 * t;
        y = (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 * len + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1 * len;
        const lo = p0 < p1 ? p0 : p1, hi = p0 < p1 ? p1 : p0; y = y < lo ? lo : y > hi ? hi : y;   // never louder than the sound on either side
      }
      out[n] = y; c.w = w + 1;
    }
  }
}
if (typeof registerProcessor === "function") {
  registerProcessor("hlk-declick", class extends AudioWorkletProcessor {
    constructor() { super(); this.d = new Declick(sampleRate); this.port.onmessage = e => { this.d.k = +e.data.k || 0; }; }
    process(inputs, outputs) {
      const inp = inputs[0], out = outputs[0];
      for (let i = 0; i < out.length; i++) this.d.run(i, inp && inp[i] ? inp[i] : new Float32Array(out[i].length), out[i]);
      return true;
    }
  });
}
if (typeof module !== "undefined") module.exports = { Declick };
