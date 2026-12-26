/* Gradient model, CSS generation and draggable stop tracks. */
window.AG = window.AG || {};
AG.gradients = (() => {
  const { clamp, isHex, mix } = AG.colors;
  const fromPalette = colors => colors.map((color, i) => ({ color, pos: Math.round(i * 100 / (colors.length - 1)) }));
  const sorted = stops => [...stops].sort((a, b) => a.pos - b.pos);
  const list = stops => sorted(stops).map(s => `${s.color} ${Math.round(s.pos)}%`).join(', ');
  const css = g => g.type === 'radial' ? `radial-gradient(circle at 50% 50%, ${list(g.stops)})` : `linear-gradient(${g.angle}deg, ${list(g.stops)})`;

  function fullCss(g) {
    const base = `.afterglow {\n  background: ${css(g)};\n`;
    if (!g.animate) return base + '}';
    const secs = duration(g);
    return `${base}  background-size: 200% 200%;\n  animation: afterglow-drift ${secs}s ease-in-out infinite alternate;\n}\n\n@keyframes afterglow-drift {\n  from { background-position: 0% 0%; }\n  to { background-position: 100% 100%; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .afterglow { animation: none; }\n}`;
  }
  const duration = g => 44 - g.speed * 4;
  const valid = g => g && ['linear', 'radial'].includes(g.type) && Array.isArray(g.stops) && g.stops.length >= 2 && g.stops.every(s => isHex(s.color) && Number.isFinite(s.pos));

  function colorAt(stops, pos) {
    const s = sorted(stops);
    if (pos <= s[0].pos) return s[0].color;
    for (let i = 1; i < s.length; i++) if (pos <= s[i].pos) return mix(s[i - 1].color, s[i].color, (pos - s[i - 1].pos) / (s[i].pos - s[i - 1].pos || 1));
    return s[s.length - 1].color;
  }

  /* Handles are reused between renders so a drag or keyboard focus survives updates. */
  function track(el, getStops, onMove, onAdd) {
    const rail = document.createElement('div');
    rail.className = 'rail-line';
    el.append(rail);
    const at = e => { const r = rail.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width * 100, 0, 100); };
    el.addEventListener('dblclick', e => { if (!e.target.classList.contains('handle')) onAdd(at(e)); });
    function handle(i) {
      const b = document.createElement('button');
      b.className = 'handle';
      b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); e.preventDefault(); b.focus(); });
      b.addEventListener('pointermove', e => { if (b.hasPointerCapture(e.pointerId)) onMove(i, Math.round(at(e))); });
      b.addEventListener('keydown', e => {
        const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        onMove(i, clamp(getStops()[i].pos + d * (e.shiftKey ? 10 : 1), 0, 100));
      });
      return b;
    }
    return () => {
      const stops = getStops(), handles = () => el.querySelectorAll('.handle');
      while (handles().length < stops.length) el.append(handle(handles().length));
      handles().forEach((b, i) => {
        if (i >= stops.length) return b.remove();
        b.style.left = stops[i].pos + '%';
        b.style.background = stops[i].color;
        b.setAttribute('aria-label', `Stop ${i + 1}: ${stops[i].color} at ${Math.round(stops[i].pos)} percent`);
      });
    };
  }
  return { fromPalette, sorted, css, fullCss, duration, valid, colorAt, track };
})();
