// Reuse the game's sample. Reading rhythm twice consumes its one-shot beat flag.
window.createBeatMotion = function () {
  const gaps = [];
  let last = -Infinity, period = 0;
  const m = { hit:false, pulse:0, pace:1, band:-1, strength:0, count:0,
    update(dt, bass, mid, high, beat) {
      const now = performance.now() / 1000, gap = now - last;
      m.hit = !!beat && gap >= .235;
      if (gap > 1.45) { gaps.length = 0; period = 0; m.count = 0; }
      if (m.hit) {
        if (gap <= 1.45) {
          gaps.push(gap);
          if (gaps.length > 5) gaps.shift();
          const sorted = gaps.slice().sort((a,b) => a-b);
          const median = sorted[sorted.length >> 1];
          const stable = gaps.filter(g => Math.abs(g - median) < median * .2);
          period = stable.length < 2 ? 0 : stable.reduce((a,b) => a+b,0) / stable.length;
        }
        last = now;
        m.count++;
        m.pulse = 1;
        const bands = [bass, mid * 1.12, high * 1.24];
        m.strength = Math.min(1, Math.max(...bands));
        m.band = bands.indexOf(Math.max(...bands));
      } else m.pulse = Math.max(0, m.pulse - dt / Math.min(.38, (period || .5) * .65));
      const target = period && now - last < period * 2.2
        ? Math.max(.72, Math.min(1.36, .52 / period))
        : 1 + .16 * high - .12 * bass;
      m.pace += (target - m.pace) * (1 - Math.exp(-dt * 4));
    }
  };
  return m;
};
