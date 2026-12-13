// Synthesised quiet paper-flip sound (no audio files needed).
let ctx: AudioContext | null = null;
export function playFlip(volume = 0.18) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const dur = 0.32;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.6)), 2) * (1 - t);
      d[i] = (Math.random() * 2 - 1) * env * (0.6 + 0.4 * Math.sin(t * 60));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400 + Math.random() * 800;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.value = volume;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start();
  } catch {
    /* audio unavailable */
  }
}
