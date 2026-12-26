/* Color math: conversions, harmony rules, WCAG contrast. */
window.AG = window.AG || {};
AG.colors = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = h => ((h % 360) + 360) % 360;
  const isHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const toHex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();

  function hsl(hex) {
    const [r, g, b] = rgb(hex).map(v => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    }
    return [wrap(h * 60), s * 100, l * 100];
  }
  function fromHsl(h, s, l) {
    h = wrap(h); s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
    const a = s * Math.min(l, 1 - l);
    const f = n => { const k = (n + h / 30) % 12; return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
    return toHex([f(0), f(8), f(4)]);
  }
  const rgbText = h => `rgb(${rgb(h).join(', ')})`;
  const hslText = h => { const [a, s, l] = hsl(h).map(Math.round); return `hsl(${a % 360}, ${s}%, ${l}%)`; };

  const luminance = hex => {
    const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const readableOn = bg => contrast('#FFFFFF', bg) >= contrast('#000000', bg) ? '#FFFFFF' : '#000000';
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };

  /* Closest lightness (same hue and saturation) that reaches the target ratio against `other`. */
  function accessible(color, other, target) {
    const [h, s, l] = hsl(color);
    for (let d = 0; d <= 100; d += 0.5) {
      for (const L of [l - d, l + d]) {
        if (L < 0 || L > 100) continue;
        const c = fromHsl(h, s, L);
        if (contrast(c, other) >= target) return c;
      }
    }
    return null;
  }

  const rules = {
    complementary: { name: 'Complementary', offsets: [0, 180], info: 'Two hues 180° apart.' },
    analogous: { name: 'Analogous', offsets: [-30, 0, 30], info: 'Neighbours within 30° of the base.' },
    triadic: { name: 'Triadic', offsets: [0, 120, 240], info: 'Three hues 120° apart.' },
    monochromatic: { name: 'Monochromatic', offsets: [0], info: 'One hue at five lightness levels.' },
    split: { name: 'Split complementary', offsets: [0, 150, 210], info: 'The base plus both neighbours of its complement.' },
    tetradic: { name: 'Tetradic', offsets: [0, 90, 180, 270], info: 'Four hues 90° apart (square).' }
  };
  function harmony(base, key) {
    const [h, s, l] = hsl(base), off = rules[key].offsets;
    if (key === 'monochromatic') return [base, ...[-28, -14, 14, 28].map(d => fromHsl(h, s, clamp(l + d, 6, 94)))];
    const out = off.map(o => o === 0 ? base.toUpperCase() : fromHsl(h + o, s, l));
    for (let i = 0; out.length < 5; i++) out.push(fromHsl(h + off[i % off.length], s, clamp(l + (l > 50 ? -22 : 22) * (i < off.length ? 1 : -1), 8, 92)));
    return out;
  }

  /* A cinematic ramp: deep shadow to soft highlight with a drifting hue. */
  function randomPalette(n = 5) {
    const h = Math.random() * 360, drift = (25 + Math.random() * 45) * (Math.random() < .5 ? -1 : 1);
    const L = [9, 24, 45, 64, 84], S = [50, 58, 72, 82, 75];
    const five = L.map((l, i) => fromHsl(h + drift * i + (i === 3 && Math.random() < .5 ? 150 : 0), S[i] + Math.random() * 16 - 8, l + Math.random() * 8 - 4));
    return n === 5 ? five : resample(five, n);
  }

  const presets = [
    ['Midnight Ocean', ['#030B1A', '#0A2647', '#144272', '#2C74B3', '#8FD3E8'], 'tide'],
    ['Solar Eclipse', ['#07060A', '#2B1B17', '#8C2F0D', '#FF8C1A', '#FFE3A3'], 'eclipse'],
    ['Electric Horizon', ['#0B0724', '#2D1B69', '#5B2EFF', '#00C2FF', '#C6FFF5'], 'horizon'],
    ['Aurora Borealis', ['#04131C', '#0B3B46', '#13A57A', '#6EF2A6', '#B69CFF'], 'aurora'],
    ['Cyber Sunset', ['#14062B', '#4B1173', '#D1248F', '#FF5E62', '#FFC15E'], 'grid'],
    ['Deep Space', ['#010104', '#0B0D21', '#1F1E4D', '#4C3F91', '#C9C3F5'], 'stars'],
    ['Ember Night', ['#0E0708', '#2E0D10', '#6E1A14', '#D9481C', '#FFB067'], 'embers'],
    ['Frozen Glass', ['#0E1C2B', '#3C6680', '#7FB7CC', '#C4E6EF', '#F4FCFF'], 'frost'],
    ['Neon Noir', ['#050507', '#15121F', '#FF2E88', '#21E6C1', '#EDE9FF'], 'noir'],
    ['Golden Hour', ['#2A1520', '#7A3045', '#D0663F', '#F2A950', '#FFE7B8'], 'dusk']
  ].map(([name, colors, mood]) => ({ name, colors, mood }));

  function resample(list, n) {
    return Array.from({ length: n }, (_, i) => { const t = i * (list.length - 1) / (n - 1), a = Math.floor(t); return mix(list[a], list[Math.min(a + 1, list.length - 1)], t - a); });
  }

  return { resample, clamp, isHex, rgb, toHex, hsl, fromHsl, rgbText, hslText, luminance, contrast, readableOn, mix, accessible, rules, harmony, randomPalette, presets };
})();
