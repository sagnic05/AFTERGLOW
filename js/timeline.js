/* Keyframed gradient animation. The preview and the exported CSS use the same easing curves. */
(() => {
  const A = AG.app, C = AG.colors, G = AG.gradients, S = AG.storage, { state, $, $$, el } = A;
  const EASE = {
    linear: ['Linear', [0, 0, 1, 1]], in: ['Ease in', [.42, 0, 1, 1]], out: ['Ease out', [0, 0, .58, 1]],
    inout: ['Ease in-out', [.42, 0, .58, 1]], cinematic: ['Smooth cinematic', [.7, 0, .2, 1]]
  };
  function bezier([x1, y1, x2, y2], x) {
    const at = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; at(t, x1, x2) < x ? lo = t : hi = t; }
    return at(t, y1, y2);
  }
  const copyStops = s => s.map(x => ({ color: x.color, pos: x.pos }));
  const fresh = () => {
    const p = state.palette;
    return { duration: 8, loop: true, easing: 'cinematic', keys: [
      { t: 0, angle: state.gradient.angle, stops: G.fromPalette(p) },
      { t: .5, angle: (state.gradient.angle + 60) % 360, stops: G.fromPalette([...p].reverse()) },
      { t: 1, angle: state.gradient.angle, stops: G.fromPalette(p) }] };
  };
  const valid = d => d && Number.isFinite(d.duration) && d.duration >= 1 && d.duration <= 60 && EASE[d.easing] && Array.isArray(d.keys) && d.keys.length >= 2 && d.keys.length <= 12 &&
    d.keys.every(k => Number.isFinite(k.t) && k.t >= 0 && k.t <= 1 && Number.isFinite(k.angle) && G.valid({ type: 'linear', stops: k.stops }) && k.stops.length <= 10);

  const stored = S.get('timeline', null);
  let data = valid(stored) ? stored : fresh(), sel = data.keys[0], time = 0, frame = 0, last = 0, painted = 0, active = false;
  const save = () => A.write('timeline', data);
  const sort = () => data.keys.sort((a, b) => a.t - b.t);

  /* Every keyframe sampled to the same number of stops so they can be interpolated. */
  const size = () => Math.max(...data.keys.map(k => k.stops.length));
  function normal(k, n) {
    if (k.stops.length === n) return G.sorted(k.stops);
    const s = G.sorted(k.stops);
    return Array.from({ length: n }, (_, i) => { const pos = s[0].pos + (s[s.length - 1].pos - s[0].pos) * i / (n - 1); return { pos, color: G.colorAt(s, pos) }; });
  }
  function sample(t) {
    const keys = data.keys, n = size();
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], span = b.t - a.t;
    const u = span ? C.clamp((t - a.t) / span, 0, 1) : 1, e = u <= 0 ? 0 : u >= 1 ? 1 : bezier(EASE[data.easing][1], u);
    const x = normal(a, n), y = normal(b, n);
    return { angle: a.angle + (b.angle - a.angle) * e, stops: x.map((s, j) => ({ color: C.mix(s.color, y[j].color, e), pos: s.pos + (y[j].pos - s.pos) * e })) };
  }
  function paint() {
    const s = sample(time), css = G.css({ type: state.gradient.type, angle: Math.round(s.angle), stops: s.stops });
    $$('#stage .flow, #workStage .flow').forEach(f => f.style.background = css);
  }
  function head() {
    $('#tlHead').style.left = time * 100 + '%';
    $('#tlScrub').value = Math.round(time * 1000);
    $('#tlTime').textContent = `${(time * data.duration).toFixed(2)} / ${data.duration.toFixed(2)} s`;
  }
  function tick(now) {
    time += Math.min(now - last, 100) / 1000 / data.duration; last = now;
    let done = false;
    if (time >= 1) { if (data.loop) time %= 1; else { time = 1; done = true; } }
    if (now - painted > 30 || done) { paint(); head(); painted = now; }
    if (done) pause(); else frame = requestAnimationFrame(tick);
  }
  function play() {
    if (frame) return;
    if (time >= 1) time = 0;
    active = true; last = performance.now(); frame = requestAnimationFrame(tick);
    $('#tlPlay').textContent = 'Pause timeline';
  }
  function pause() { cancelAnimationFrame(frame); frame = 0; $('#tlPlay').textContent = 'Play timeline'; }
  function stop() { pause(); active = false; time = 0; $$('.stage .flow').forEach(f => f.style.background = ''); head(); }
  function scrub(t) { time = C.clamp(t, 0, 1); active = true; paint(); head(); }

  function select(k) { sel = k; scrub(k.t); render(); }
  function changed() { save(); if (active) paint(); }
  function render() {
    sort();
    if (!data.keys.includes(sel)) sel = data.keys[0];
    $$('#tlBar .key').forEach(n => n.remove());
    $('#tlBar').append(...data.keys.map((k, i) => {
      const b = el('button', { className: 'key' });
      b.style.left = k.t * 100 + '%';
      b.style.background = G.css({ type: 'linear', angle: 180, stops: k.stops });
      b.setAttribute('aria-pressed', k === sel);
      b.setAttribute('aria-label', `Keyframe ${i + 1} at ${Math.round(k.t * 100)} percent`);
      /* The node is moved in place while dragging so pointer capture survives. */
      const move = t => { k.t = Math.round(C.clamp(t, 0, 1) * 100) / 100; b.style.left = k.t * 100 + '%'; $('#kfTime').value = Math.round(k.t * 100); sort(); save(); scrub(k.t); };
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); pause(); sel = k; $$('#tlBar .key').forEach(n => n.setAttribute('aria-pressed', n === b)); renderEditor(); scrub(k.t); });
      b.addEventListener('pointermove', e => { if (b.hasPointerCapture(e.pointerId)) { const r = $('#tlBar').getBoundingClientRect(); move((e.clientX - r.left) / r.width); } });
      b.addEventListener('pointerup', () => render());
      b.addEventListener('keydown', e => {
        const d = { ArrowLeft: -.01, ArrowRight: .01 }[e.key];
        if (d) { e.preventDefault(); move(k.t + d); }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(k); }
      });
      return b;
    }));
    $('#tlLoop').checked = data.loop; $('#tlDur').value = data.duration; $('#tlEase').value = data.easing;
    renderEditor(); head();
  }
  function renderEditor() {
    $('#kfTitle').textContent = `Selected keyframe ${data.keys.indexOf(sel) + 1} of ${data.keys.length}`;
    $('#kfTime').value = Math.round(sel.t * 100); $('#kfAngle').value = Math.round(sel.angle);
    const k = sel;
    $('#kfStops').replaceChildren(...k.stops.map((s, i) => {
      const color = el('input', { type: 'color', value: s.color.toLowerCase(), oninput: e => { s.color = e.target.value.toUpperCase(); changed(); } });
      const pos = el('input', { type: 'range', min: 0, max: 100, value: s.pos, oninput: e => { s.pos = +e.target.value; e.target.nextElementSibling.textContent = s.pos + '%'; changed(); } });
      color.setAttribute('aria-label', `Keyframe stop ${i + 1} color`); pos.setAttribute('aria-label', `Keyframe stop ${i + 1} position`);
      return el('div', { className: 'stop' }, color, pos, el('output', { textContent: Math.round(s.pos) + '%' }));
    }));
  }
  function add() {
    if (data.keys.length >= 12) return A.toast('Twelve keyframes is the maximum');
    let t = time;
    if (data.keys.some(k => Math.abs(k.t - t) < .02)) {
      const ts = [0, ...data.keys.map(k => k.t), 1];
      let best = 0;
      for (let i = 1; i < ts.length - 1; i++) if (ts[i + 1] - ts[i] > ts[best + 1] - ts[best]) best = i;
      t = (ts[best] + ts[best + 1]) / 2;
    }
    const s = sample(t);
    const k = { t: Math.round(t * 100) / 100, angle: Math.round(s.angle), stops: s.stops.map(x => ({ color: x.color, pos: Math.round(x.pos) })) };
    data.keys.push(k); sel = k; save(); render(); scrub(k.t);
  }
  function remove() {
    if (data.keys.length <= 2) return A.toast('The timeline needs two keyframes');
    const gone = sel, i = data.keys.indexOf(gone);
    data.keys.splice(i, 1); sel = data.keys[Math.max(0, i - 1)]; save(); render();
    A.toast('Keyframe deleted', { label: 'Undo', run: () => { data.keys.push(gone); sel = gone; save(); render(); } });
  }
  /* Registered custom properties let CSS interpolate colors, positions and angle. */
  function css() {
    const n = size(), ease = `cubic-bezier(${EASE[data.easing][1].join(', ')})`, idx = [...Array(n).keys()];
    const prop = (name, syntax, init) => `@property ${name} { syntax: '${syntax}'; inherits: false; initial-value: ${init}; }`;
    const vars = k => { const s = normal(k, n); return `${state.gradient.type === 'linear' ? `--ag-a: ${Math.round(k.angle)}deg; ` : ''}${s.map((x, i) => `--ag-c${i}: ${x.color}; --ag-p${i}: ${+x.pos.toFixed(2)}%;`).join(' ')}`; };
    const stops = idx.map(i => `var(--ag-c${i}) var(--ag-p${i})`).join(', ');
    const fn = state.gradient.type === 'linear' ? `linear-gradient(var(--ag-a), ${stops})` : `radial-gradient(circle at 50% 50%, ${stops})`;
    const keys = [...data.keys];
    const frames = keys.map(k => `  ${+(k.t * 100).toFixed(2)}% { ${vars(k)} }`);
    /* CSS would otherwise animate from the element's own values before the first key. */
    if (keys[0].t > 0) frames.unshift(`  0% { ${vars(keys[0])} }`);
    if (keys[keys.length - 1].t < 1) frames.push(`  100% { ${vars(keys[keys.length - 1])} }`);
    return [prop('--ag-a', '<angle>', '0deg'), ...idx.flatMap(i => [prop(`--ag-c${i}`, '<color>', '#000000'), prop(`--ag-p${i}`, '<percentage>', '0%')]), '',
      `.afterglow-timeline {\n  background: ${fn};\n  animation: ag-timeline ${data.duration}s ${ease} ${data.loop ? 'infinite' : '1 forwards'};\n}`, '',
      `@keyframes ag-timeline {\n${frames.join('\n')}\n}`, '',
      '@media (prefers-reduced-motion: reduce) {\n  .afterglow-timeline { animation: none; }\n}'].join('\n');
  }

  $('#tlEase').append(...Object.entries(EASE).map(([value, [textContent]]) => el('option', { value, textContent })));
  $('#tlPlay').onclick = () => frame ? pause() : play();
  $('#tlReset').onclick = () => { stop(); scrub(0); };
  $('#tlExit').onclick = stop;
  $('#tlAdd').onclick = add;
  $('#tlDel').onclick = remove;
  $('#tlLoop').onchange = e => { data.loop = e.target.checked; save(); };
  $('#tlDur').onchange = e => { data.duration = C.clamp(+e.target.value || 8, 1, 60); e.target.value = data.duration; save(); head(); };
  $('#tlEase').onchange = e => { data.easing = e.target.value; changed(); };
  $('#tlScrub').oninput = e => { pause(); scrub(e.target.value / 1000); };
  $('#kfTime').onchange = e => { sel.t = C.clamp((+e.target.value || 0) / 100, 0, 1); save(); render(); scrub(sel.t); };
  $('#kfAngle').onchange = e => { sel.angle = C.clamp(+e.target.value || 0, 0, 360); e.target.value = sel.angle; changed(); };
  $('#tlCss').onclick = () => A.copy(css(), 'animation CSS');
  /* Editing the static gradient hands the preview back to it. */
  A.hooks.gradient.push(() => { if (active) stop(); });
  A.hooks.view.push(() => { if (!['studio', 'gradient'].includes(state.view)) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  AG.timeline = {
    stop, css, sample, valid,
    get data() { return data; },
    load(d) { if (!valid(d)) return; stop(); data = JSON.parse(JSON.stringify(d)); sel = data.keys[0]; save(); render(); }
  };
  render();
})();
