// Spiral Reach Survey - synthesized sound, no audio files.
// Everything is WebAudio: a soft engine hum whose pitch follows the ship's
// speed, plus short blips for scanning, collecting, docking, warnings and
// damage. The context is created lazily on the first user gesture so the
// game never trips the browser's autoplay rules.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 52;
      engineGain.gain.value = 0;
      engineOsc.connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, seconds, type = 'square', volume = 0.12, slideTo = null) {
    if (muted || !ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setMuted(value) { muted = value; if (engineGain) engineGain.gain.value = 0; },
    isMuted() { return muted; },
    // Called every frame: engine pitch and volume follow speed and thrust.
    engine(speed, thrusting) {
      if (!ctx || muted) return;
      const target = thrusting ? 0.05 + Math.min(0.05, speed / 6000) : 0.0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(50 + speed * 0.55, ctx.currentTime, 0.08);
    },
    scanTick() { blip(880, 0.07, 'square', 0.05); },
    scanned() { blip(660, 0.12, 'square', 0.12, 990); setTimeout(() => blip(990, 0.16, 'square', 0.12, 1320), 90); },
    docked() { blip(520, 0.14, 'triangle', 0.14, 780); },
    hit() { blip(140, 0.18, 'sawtooth', 0.16, 60); },
    warn() { blip(1180, 0.1, 'square', 0.09); },
    countdown(final) { blip(final ? 1040 : 620, final ? 0.3 : 0.12, 'square', 0.12); },
    win() { blip(784, 0.16, 'triangle', 0.14); setTimeout(() => blip(1046, 0.24, 'triangle', 0.14), 140); },
    lose() { blip(320, 0.4, 'sawtooth', 0.12, 110); },
  };
}
