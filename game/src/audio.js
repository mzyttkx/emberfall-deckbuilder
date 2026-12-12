// Tiny WebAudio voice: no files, just oscillators shaped per event.
let ctx = null;
export function sound(kind) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const notes = {
      card: [520, 0.06, 'triangle'], hit: [140, 0.12, 'sawtooth'], block: [300, 0.09, 'square'],
      hurt: [90, 0.18, 'sawtooth'], win: [660, 0.25, 'triangle'], lose: [110, 0.5, 'sine'],
      coin: [990, 0.08, 'sine'], turn: [440, 0.05, 'sine'],
    }[kind] || [440, 0.05, 'sine'];
    const [freq, dur, type] = notes;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch { /* silence is fine */ }
}
