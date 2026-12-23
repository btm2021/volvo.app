// Hồ Koi: everything painted once and then reused (fish skins, pond floor, lily pads, lotus, caustics).
window.koiArt = (() => {
  const TAU = Math.PI * 2;
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // A fish skin covers this stretch of the body (0 nose .. 1 tail root) and this half width, in body lengths.
  const S0 = -.06, S1 = 1.34, HALF = .25, W = 512, H = 256;
  const X = s => (s - S0) / (S1 - S0) * W;
  const Y = l => H / 2 + l / HALF * H / 2;
  // Half width of the body, nose to tail root.
  const PROFILE = [[0, .056], [.02, .078], [.06, .1], [.15, .123], [.27, .14], [.38, .137], [.52, .115], [.66, .084], [.8, .051], [.91, .028], [1, .01]];
  function width(s) {
    for (let i = 1; i < PROFILE.length; i++) if (s <= PROFILE[i][0]) {
      const a = PROFILE[i - 1], b = PROFILE[i], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1);
      return a[1] + (b[1] - a[1]) * t;
    }
    return PROFILE[PROFILE.length - 1][1];
  }
  function bodyPath(g) {
    g.beginPath(); g.moveTo(X(0), Y(-width(0)));
    for (let i = 1; i <= 60; i++) { const s = i / 60; g.lineTo(X(s), Y(-width(s))); }
    g.quadraticCurveTo(X(1.015), Y(0), X(1), Y(width(1)));
    for (let i = 59; i >= 0; i--) { const s = i / 60; g.lineTo(X(s), Y(width(s))); }
    // A blunt, rounded snout.
    g.bezierCurveTo(X(-.034), Y(width(0) * .75), X(-.034), Y(-width(0) * .75), X(0), Y(-width(0)));
    g.closePath();
  }
  // An organic patch of colour: a circle with a ragged edge.
  function blob(g, r, x, y, rx, ry, colour) {
    const waves = [2, 3, 5, 9].map((n, i) => [n, r() * TAU, [.2, .14, .09, .05][i] * (.5 + r())]);
    const path = grow => {
      g.beginPath();
      for (let i = 0; i <= 56; i++) {
        const a = i / 56 * TAU, k = grow * (1 + waves.reduce((sum, [n, p, m]) => sum + Math.sin(a * n + p) * m, 0));
        g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
      }
      g.closePath();
    };
    g.fillStyle = colour;
    g.globalAlpha = .28; path(1.1); g.fill();
    g.globalAlpha = .55; path(1.04); g.fill();
    g.globalAlpha = 1; path(.98); g.fill();
  }
  function fan(g, x, y, angle, length, spread, colour, rays) {
    const tip = (a, k) => [x + Math.cos(a) * length * k, y + Math.sin(a) * length * k];
    const fill = g.createRadialGradient(x, y, 0, x, y, length);
    fill.addColorStop(0, colour + 'e6'); fill.addColorStop(.55, colour + '99'); fill.addColorStop(1, colour + '14');
    g.fillStyle = fill; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(...tip(angle - spread * 1.15, .72), ...tip(angle - spread * .55, 1));
    g.quadraticCurveTo(...tip(angle - spread * .1, .82), ...tip(angle + spread * .3, .96));
    g.quadraticCurveTo(...tip(angle + spread, .86), ...tip(angle + spread * 1.05, .5));
    g.quadraticCurveTo(...tip(angle + spread, .18), x, y);
    g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < rays; i++) {
      const a = angle - spread * .75 + spread * 1.6 * i / (rays - 1);
      g.strokeStyle = i % 2 ? '#ffffff55' : colour + 'aa'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...tip(a - .08, .5), ...tip(a, .9)); g.stroke();
    }
  }

  function koi(v, seed) {
    const c = sheet(W, H), g = c.getContext('2d'), r = seeded(seed % 2147483646 + 1);
    for (let i = 0; i < 6; i++) r();
    const fins = v.finColour || (v.base[1] < '6' ? '#8f93a6' : v.base);
    // Tail: two long soft lobes, then the small fins near it.
    for (const side of [-1, 1]) fan(g, X(.91), Y(side * .006), side * .24, X(1.31) - X(.91), .32, fins, 10);
    for (const side of [-1, 1]) fan(g, X(.58), Y(side * width(.58) * .8), Math.PI / 2 * side * .52, 46, .34, fins, 5);

    bodyPath(g); g.fillStyle = v.base; g.fill();
    g.save(); g.clip();
    // Saddles of colour sit across the back, spaced from head to tail.
    for (const [colour, count, size, edge] of v.p) {
      for (let i = 0; i < count; i++) {
        const s = edge ? .12 + r() * .66 : .1 + (i + .2 + r() * .6) / count * .76;
        const side = edge ? (i % 2 ? 1 : -1) * (.8 + r() * .3) : (r() - .5) * 1.3;
        const rx = (20 + r() * 30) * size, ry = (width(s) * (.6 + r() * .65)) * size * H / 2 / HALF;
        blob(g, r, X(s), Y(side * width(s)), rx, Math.max(5, ry), colour);
        if (size > .6 && r() < .6) blob(g, r, X(s + (r() - .5) * .09), Y(side * width(s) + (r() - .5) * .09), rx * .5, ry * .55, colour);
      }
    }
    if (v.crown) blob(g, seeded(9), X(.115), Y(0), 25, 25, v.crown);
    // Scales, row on row, finer towards the tail.
    for (let col = 0, s = .2; s < .93; col++) {
      const w = width(s), step = .016 + w * .13, R = step * W / (S1 - S0) * .95;
      for (let l = -w + (col % 2) * step * .5; l <= w; l += step * 1.02) {
        const x = X(s), y = Y(l), flank = Math.abs(l) / w;
        if (v.net) { g.fillStyle = '#0a1a2838'; g.beginPath(); g.ellipse(x - R * .2, y, R * .55, R * .5, 0, 0, TAU); g.fill(); }
        g.strokeStyle = v.net ? '#ffffff80' : '#00101838'; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, R * .72, -1.25, 1.25); g.stroke();
        g.strokeStyle = v.metal ? '#ffffffa8' : '#ffffff42'; g.lineWidth = .9; g.globalAlpha = 1 - flank * .7; g.beginPath(); g.arc(x - 1.6, y - .6, R * .72, -.9, .9); g.stroke(); g.globalAlpha = 1;
      }
      s += step * .82;
    }
    // Round the body: dark flanks, a soft sheen along the back. Whole-pixel columns, so no seams.
    for (let x = 0; x < W; x += 3) {
      const at = S0 + (x + 1.5) / W * (S1 - S0);
      if (at > 1.06) break;
      const w = Math.max(3, width(clamp(at, 0, 1)) / HALF * H / 2), gr = g.createLinearGradient(0, H / 2 - w, 0, H / 2 + w);
      gr.addColorStop(0, '#000b14b0'); gr.addColorStop(.2, '#000b1440'); gr.addColorStop(.4, '#000b1400'); gr.addColorStop(.6, '#000b1400'); gr.addColorStop(.8, '#000b1455'); gr.addColorStop(1, '#000b14c4');
      g.fillStyle = gr; g.fillRect(x, 0, 3, H);
    }
    g.save(); g.translate(X(.34), Y(-.028)); g.scale(1, .13);
    const shine = g.createRadialGradient(0, 0, 0, 0, 0, 130);
    shine.addColorStop(0, v.metal ? '#ffffffd0' : '#ffffff70'); shine.addColorStop(1, '#ffffff00');
    g.fillStyle = shine; g.beginPath(); g.arc(0, 0, 130, 0, TAU); g.fill(); g.restore();
    // Gill covers and the line of the head.
    g.lineCap = 'round';
    for (const side of [-1, 1]) {
      g.strokeStyle = '#00101855'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X(.19), Y(side * .025)); g.quadraticCurveTo(X(.23), Y(side * .08), X(.17), Y(side * .11)); g.stroke();
      g.strokeStyle = '#ffffff40'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(.198), Y(side * .03)); g.quadraticCurveTo(X(.24), Y(side * .08), X(.182), Y(side * .108)); g.stroke();
      g.strokeStyle = '#00101830'; g.beginPath(); g.moveTo(X(.01), Y(side * .012)); g.quadraticCurveTo(X(.04), Y(side * .03), X(.055), Y(side * .05)); g.stroke();
    }
    g.restore();
    // Thin outline so the fish reads against dark water.
    bodyPath(g); g.strokeStyle = '#00141f66'; g.lineWidth = 1.4; g.stroke();
    // Dorsal fin, eyes, barbels.
    g.beginPath(); g.moveTo(X(.3), Y(0)); g.quadraticCurveTo(X(.48), Y(-.02), X(.72), Y(.006)); g.quadraticCurveTo(X(.5), Y(.022), X(.3), Y(0));
    g.fillStyle = fins + 'cc'; g.fill(); g.strokeStyle = '#00101866'; g.lineWidth = 1; g.stroke();
    for (let s = .34; s < .68; s += .034) { g.strokeStyle = '#ffffff45'; g.beginPath(); g.moveTo(X(s - .02), Y(-.004)); g.lineTo(X(s + .03), Y(.01)); g.stroke(); }
    for (const side of [-1, 1]) {
      const ex = X(.075), ey = Y(side * width(.075) * .82);
      g.fillStyle = '#d9b869'; g.beginPath(); g.arc(ex, ey, 7.2, 0, TAU); g.fill();
      g.fillStyle = '#05080c'; g.beginPath(); g.arc(ex, ey, 5.2, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 1.8, ey - 1.8, 1.7, 0, TAU); g.fill();
      g.strokeStyle = fins + 'bb'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(X(.006), Y(side * .04)); g.quadraticCurveTo(X(-.02), Y(side * .056), X(-.014), Y(side * .075)); g.stroke();
    }
    return c;
  }
  // One pectoral fin, root at the middle of the left edge, pointing right.
  function fin(v) {
    const c = sheet(128, 128), g = c.getContext('2d');
    fan(g, 6, 64, 0, 116, .46, v.finColour || (v.base[1] < '6' ? '#9aa0b4' : v.base), 9);
    return c;
  }

  // ---------- the pond floor ----------
  function stone(g, r, x, y, size, hue, sat, lit, alpha) {
    const n = 11, pts = [], squash = .62 + r() * .3, turn = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, k = size * (.82 + r() * .3), px = Math.cos(a) * k, py = Math.sin(a) * k * squash;
      pts.push([x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)]);
    }
    const path = (dx, dy) => {
      g.beginPath(); g.moveTo((pts[n - 1][0] + pts[0][0]) / 2 + dx, (pts[n - 1][1] + pts[0][1]) / 2 + dy);
      pts.forEach((p, i) => { const q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0] + dx, p[1] + dy, (p[0] + q[0]) / 2 + dx, (p[1] + q[1]) / 2 + dy); });
      g.closePath();
    };
    g.globalAlpha = alpha * .3; g.fillStyle = '#000';
    for (const k of [.42, .3, .18]) { path(size * k, size * k * 1.2); g.fill(); }
    g.globalAlpha = alpha;
    const face = g.createRadialGradient(x - size * .35, y - size * .4, size * .05, x, y, size * 1.15);
    face.addColorStop(0, `hsl(${hue},${sat}%,${lit + 17}%)`); face.addColorStop(.6, `hsl(${hue + 8},${sat}%,${lit}%)`); face.addColorStop(1, `hsl(${hue + 14},${sat + 6}%,${lit * .45}%)`);
    g.fillStyle = face; path(0, 0); g.fill();
    g.save(); g.clip();
    for (let i = 0; i < size * 1.6; i++) { g.fillStyle = r() < .5 ? '#ffffff1c' : '#00000030'; g.fillRect(x + (r() - .5) * size * 2, y + (r() - .5) * size * 2, 1 + r() * 2, 1 + r() * 2); }
    g.restore();
    g.globalAlpha = 1;
  }
  function floor(t, w, h, dpr, unit) {
    const c = sheet(w * dpr, h * dpr), g = c.getContext('2d'), r = seeded(1234);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const deep = g.createRadialGradient(w * .55, h * .42, 0, w * .5, h * .5, Math.max(w, h) * .72);
    deep.addColorStop(0, t.a); deep.addColorStop(.6, t.b); deep.addColorStop(1, t.c);
    g.fillStyle = deep; g.fillRect(0, 0, w, h);
    const [hue, sat, lit] = t.stone;
    // Silt, then pebbles that fade into the deep middle.
    for (let i = 0; i < Math.min(2200, w * h / 260); i++) { g.fillStyle = r() < .5 ? '#ffffff08' : '#00000018'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
    for (let i = 0; i < Math.min(340, w * h / 1500); i++) {
      const x = r() * w, y = r() * h, far = Math.min(1, Math.hypot((x - w / 2) / w, (y - h / 2) / h) * 2);
      stone(g, r, x, y, (3 + r() * r() * 17) * unit, hue + r() * 50 - 25, sat, lit * (.6 + r() * .6), .06 + far * far * .5);
    }
    // Larger rocks around the banks.
    const bank = (n, at) => { for (let i = 0; i < n; i++) { const size = (16 + r() * r() * 52) * unit, [x, y] = at((i + r() * .8) / n, r() * 14 * unit); stone(g, r, x, y, size, hue + r() * 36 - 18, sat * .8, lit * (.75 + r() * .5), .97); } };
    const across = Math.ceil(w / (34 * unit)), down = Math.ceil(h / (38 * unit));
    bank(across, (u, j) => [u * w, -14 * unit + j]); bank(across, (u, j) => [u * w, h + 12 * unit - j]);
    bank(down, (u, j) => [-16 * unit + j, u * h]); bank(down, (u, j) => [w + 16 * unit - j, u * h]);
    // Water swallows light towards the banks.
    const shade = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .72);
    shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#0007');
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
    return c;
  }

  // ---------- above the water ----------
  function pad(seed, hue) {
    const R = 111, c = sheet(256, 256), g = c.getContext('2d'), r = seeded(seed);
    for (let i = 0; i < 5; i++) r();
    g.translate(128, 128);
    const edge = a => R * (.97 + .025 * Math.sin(a * 7 + seed) + .012 * Math.sin(a * 17));
    g.beginPath(); g.moveTo(0, 0);
    for (let a = .17; a <= TAU - .17; a += .06) g.lineTo(Math.cos(a) * edge(a), Math.sin(a) * edge(a));
    g.closePath();
    const leaf = g.createRadialGradient(-R * .25, -R * .3, 6, 0, 0, R);
    leaf.addColorStop(0, `hsl(${hue - 8},52%,40%)`); leaf.addColorStop(.7, `hsl(${hue + 8},56%,26%)`); leaf.addColorStop(1, `hsl(${hue + 20},50%,17%)`);
    g.fillStyle = leaf; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 900; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; g.fillStyle = r() < .5 ? `hsla(${hue - 20},60%,62%,.12)` : '#00120a26'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, .8 + r() * 3, 0, TAU); g.fill(); }
    g.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const a = .34 + i / 12 * (TAU - .68), bend = (r() - .5) * .25;
      for (const [width, colour, off] of [[3.2, '#00180c40', 2], [1.8, `hsla(${hue - 16},55%,66%,.42)`, 0]]) {
        g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); g.moveTo(off, off); g.quadraticCurveTo(Math.cos(a + bend) * R * .5 + off, Math.sin(a + bend) * R * .5 + off, Math.cos(a) * R * .93 + off, Math.sin(a) * R * .93 + off); g.stroke();
        for (const fork of [-.2, .2]) { g.lineWidth = width * .45; g.beginPath(); g.moveTo(Math.cos(a + bend * .6) * R * .55 + off, Math.sin(a + bend * .6) * R * .55 + off); g.lineTo(Math.cos(a + fork) * R * .84 + off, Math.sin(a + fork) * R * .84 + off); g.stroke(); }
      }
    }
    g.restore();
    g.strokeStyle = `hsla(${hue - 25},65%,68%,.55)`; g.lineWidth = 2; g.beginPath();
    for (let a = .17; a <= TAU - .17; a += .06) g[a === .17 ? 'moveTo' : 'lineTo'](Math.cos(a) * edge(a), Math.sin(a) * edge(a));
    g.stroke();
    // A few drops resting on the leaf.
    for (let i = 0; i < 4; i++) {
      const a = .5 + r() * 5.2, d = R * (.3 + r() * .5), x = Math.cos(a) * d, y = Math.sin(a) * d, s = 3 + r() * 5;
      g.fillStyle = '#00150c55'; g.beginPath(); g.arc(x + 2, y + 2.5, s, 0, TAU); g.fill();
      g.fillStyle = '#d8fff044'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * .35, y - s * .35, s * .28, 0, TAU); g.fill();
    }
    return c;
  }
  function lotus() {
    const R = 100, c = sheet(R * 2.2, R * 2.2), g = c.getContext('2d');
    g.translate(R * 1.1, R * 1.1);
    for (const [n, size, turn, root, tip] of [[11, 1, 0, '#fff0f4', '#e4568c'], [9, .8, .3, '#fff5f7', '#ee7aa6'], [7, .6, .05, '#fffafa', '#f59dbe'], [5, .4, .5, '#fff', '#ffc4d8']]) {
      for (let i = 0; i < n; i++) {
        g.save(); g.rotate(i / n * TAU + turn);
        const L = R * size, w = L * .27, petal = g.createLinearGradient(0, 0, L, 0);
        petal.addColorStop(0, root); petal.addColorStop(1, tip);
        g.shadowColor = '#5a103055'; g.shadowBlur = 9;
        g.fillStyle = petal; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .3, -w * 1.25, L * .75, -w * .9, L, 0); g.bezierCurveTo(L * .75, w * .9, L * .3, w * 1.25, 0, 0); g.fill();
        g.shadowBlur = 0; g.strokeStyle = '#ffffff66'; g.lineWidth = 1;
        for (const k of [-.45, 0, .45]) { g.beginPath(); g.moveTo(L * .12, 0); g.quadraticCurveTo(L * .55, w * k * 1.3, L * .92, k * w * .2); g.stroke(); }
        g.restore();
      }
    }
    g.fillStyle = '#f3b21c'; g.beginPath(); g.arc(0, 0, R * .13, 0, TAU); g.fill();
    for (let i = 0; i < 34; i++) { const a = i * 2.4, d = R * (.08 + (i % 7) * .016); g.strokeStyle = '#ffd94a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(Math.cos(a) * d * .5, Math.sin(a) * d * .5); g.lineTo(Math.cos(a) * d * 1.45, Math.sin(a) * d * 1.45); g.stroke(); g.fillStyle = '#fff1a0'; g.beginPath(); g.arc(Math.cos(a) * d * 1.45, Math.sin(a) * d * 1.45, 2, 0, TAU); g.fill(); }
    return c;
  }
  // Tileable web of light, the kind that ripples throw onto a pond floor.
  function caustic() {
    const S = 256, c = sheet(S, S), g = c.getContext('2d'), img = g.createImageData(S, S), r = seeded(99), cells = 6, pts = [];
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + .1 + r() * .8) / cells * S, (j + .1 + r() * .8) / cells * S]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let a = 1e9, b = 1e9;
      const wx = x + Math.sin(y / S * TAU * 2) * 7, wy = y + Math.sin(x / S * TAU * 3) * 7;
      for (const p of pts) {
        let dx = Math.abs(wx - p[0]) % S, dy = Math.abs(wy - p[1]) % S;
        if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy;
        const d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      const v = Math.pow(clamp(1 - (Math.sqrt(b) - Math.sqrt(a)) / 17, 0, 1), 2.2) * 255, o = (y * S + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  return { S0, S1, HALF, width, koi, fin, floor, pad, lotus, caustic, sheet };
})();
