// Music mechanics must not mistake the player's BPM clock for a frequency band.
// One read per rendered frame: a native kick is consumed by the first reader.
window.createBandResonance = function () {
  const levels = [0, 0, 0], accents = [0, 0, 0], hits = [false, false, false];
  const previous = [0, 0, 0], floor = [0, 0, 0], cooldown = [0, 0, 0];
  const gaps = [.48, .54, .34];
  return {
    levels, accents, hits, live: false,
    read(seconds, providedFrame) {
      const dt = Math.max(0, Math.min(.1, seconds));
      // A caller sharing the raw frame with Music Motion must not consume the beat twice.
      const frame = arguments.length > 1 ? providedFrame : window.fjordOutput?.sample();
      const raw = frame && [frame.bass, frame.mid, frame.high];
      const valid = raw && raw.every(Number.isFinite);
      this.live = !!valid && raw.some(v => v > .012);
      for (let i = 0; i < 3; i++) {
        const v = valid ? Math.max(0, Math.min(1, raw[i])) : 0;
        cooldown[i] = Math.max(0, cooldown[i] - dt);
        // Tap the actual transient; a steady note still drives the sustained layer
        // but cannot keep firing a spell or spawning food on every frame.
        const rise = v - previous[i];
        hits[i] = !!(this.live && !cooldown[i] &&
          ((i === 0 && frame.beat) || (v > .14 && rise > .055 && v > floor[i] + .055)));
        if (hits[i]) cooldown[i] = gaps[i];
        accents[i] = hits[i] ? 1 : accents[i] * Math.exp(-dt * 4);
        const rate = v > levels[i] ? 20 : 7;
        levels[i] += (v - levels[i]) * (1 - Math.exp(-dt * rate));
        floor[i] += (v - floor[i]) * (1 - Math.exp(-dt * 2.5));
        previous[i] = v;
      }
    }
  };
};
