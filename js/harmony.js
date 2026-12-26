/* Harmony instrument: draggable handles, HSL sliders and per-color locks. */
(() => {
  const A = AG.app, C = AG.colors, { state, $, $$, el } = A;
  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); parent?.append(n); return n; };
  const wheel = $('#wheel'), R = 92;
  let [hue, sat, light] = C.hsl(state.base), locks = {}, live = false, colors = [];

  for (let d = 0; d < 360; d += 6) {
    const a = d * Math.PI / 180, r = d % 30 ? 101 : 98;
    make('line', { class: 'tick', x1: Math.cos(a) * r, y1: Math.sin(a) * r, x2: Math.cos(a) * 105, y2: Math.sin(a) * 105 }, wheel);
  }
  const spokes = make('g', {}, wheel), handles = make('g', {}, wheel);

  const compute = () => C.harmony(state.base, state.rule).map((c, i) => locks[i] || c);
  const offsetOf = i => state.rule === 'monochromatic' ? 0 : (C.rules[state.rule].offsets[i] ?? 0);

  function set(h, s, l = light, fromUser = true) {
    hue = (h + 360) % 360; sat = C.clamp(s, 0, 100); light = C.clamp(l, 0, 100);
    state.base = C.fromHsl(hue, sat, light);
    render(fromUser);
  }
  function handle(i) {
    const g = make('g', { class: 'knob', tabindex: 0, role: 'slider' }, handles);
    make('circle', { class: 'ring' }, g); make('circle', { class: 'fill' }, g);
    const drag = e => {
      const r = wheel.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * 220 - 110, y = (e.clientY - r.top) / r.height * 220 - 110;
      /* Dragging any handle turns the whole set, so the rule stays true. */
      set(Math.atan2(y, x) * 180 / Math.PI + 90 - offsetOf(i), Math.hypot(x, y) / R * 100);
    };
    g.addEventListener('pointerdown', e => { e.preventDefault(); g.setPointerCapture(e.pointerId); g.focus(); drag(e); });
    g.addEventListener('pointermove', e => { if (g.hasPointerCapture(e.pointerId)) drag(e); });
    g.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
      if (d) { e.preventDefault(); set(hue + d[0], sat + d[1]); }
    });
    return g;
  }
  function render(fromUser) {
    colors = compute();
    const count = state.rule === 'monochromatic' ? 1 : C.rules[state.rule].offsets.length;
    while (handles.children.length < count) handle(handles.children.length);
    while (handles.children.length > count) handles.lastChild.remove();
    spokes.replaceChildren();
    [...handles.children].forEach((g, i) => {
      const locked = locks[i], [ch, cs] = locked ? C.hsl(locked) : [hue + offsetOf(i), sat];
      const a = (ch - 90) * Math.PI / 180, x = Math.cos(a) * cs / 100 * R, y = Math.sin(a) * cs / 100 * R;
      make('line', { class: 'spoke', x1: 0, y1: 0, x2: x, y2: y }, spokes);
      g.style.transform = `translate(${x}px,${y}px)`;
      g.classList.toggle('base', i === 0);
      g.classList.toggle('locked', !!locked);
      g.querySelector('.ring').setAttribute('r', i === 0 ? 11 : 8);
      const fill = g.querySelector('.fill');
      fill.setAttribute('r', i === 0 ? 8 : 5.5); fill.setAttribute('fill', colors[i]);
      g.setAttribute('aria-label', `Handle ${i + 1}`); g.setAttribute('aria-valuetext', colors[i]);
      g.setAttribute('aria-valuenow', Math.round((ch + 360) % 360));
    });
    for (const [id, v] of [['hue', hue], ['sat', sat], ['light', light]]) {
      const input = $('#' + id); input.value = Math.round(v); input.nextElementSibling.textContent = Math.round(v) + (id === 'hue' ? '°' : '%');
    }
    $('#base').value = state.base.toLowerCase();
    $('#ruleInfo').textContent = C.rules[state.rule].info + ' Extra swatches are lighter or darker tints.';
    $$('#rules button').forEach(b => b.setAttribute('aria-pressed', b.dataset.rule === state.rule));
    const out = $('#harmonyOut');
    while (out.children.length < 5) {
      const i = out.children.length;
      out.append(el('div', {}, el('button', { className: 'hcopy', onclick: () => A.copy(colors[i]) }),
        el('button', { className: 'hlock', onclick: () => { if (locks[i]) delete locks[i]; else locks[i] = colors[i]; render(); } })));
    }
    [...out.children].forEach((box, i) => {
      const [c, l] = box.children;
      box.style.background = colors[i]; box.style.color = C.readableOn(colors[i]);
      c.textContent = colors[i];
      l.textContent = locks[i] ? '🔒' : '🔓';
      l.setAttribute('aria-label', `${locks[i] ? 'Unlock' : 'Lock'} harmony color ${i + 1}`);
      l.setAttribute('aria-pressed', !!locks[i]);
    });
    if (fromUser && live) A.setPalette(colors);
    A.persist();
  }

  $('#rules').append(...Object.entries(C.rules).map(([k, r]) => {
    const b = el('button', { className: 'chip', textContent: r.name, onclick: () => { state.rule = k; locks = {}; render(true); } });
    b.dataset.rule = k; return b;
  }));
  $('#hue').oninput = e => set(+e.target.value, sat);
  $('#sat').oninput = e => set(hue, +e.target.value);
  $('#light').oninput = e => set(hue, sat, +e.target.value);
  $('#base').oninput = e => { const [h, s, l] = C.hsl(e.target.value); set(h, s, l); };
  $('#liveHarmony').onchange = e => { live = e.target.checked; if (live) A.setPalette(colors); };
  $('#applyHarmony').onclick = () => { A.setPalette(compute()); A.toast('Harmony applied to unlocked colors'); };
  render(false);
})();
