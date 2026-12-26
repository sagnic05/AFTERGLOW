/* Intro, sidebar, low-motion mode and the command palette. Loaded last. */
(() => {
  const A = AG.app, C = AG.colors, S = AG.storage, { state, $, el } = A;
  const prefs = Object.assign({ collapsed: false, lowMotion: false, seenIntro: false }, S.get('prefs', {}));
  const save = () => A.write('prefs', prefs);
  const still = () => A.reduced.matches || prefs.lowMotion;

  function applyPrefs() {
    $('.shell').classList.toggle('collapsed', prefs.collapsed);
    $('#collapse').textContent = prefs.collapsed ? '⟩' : '⟨';
    $('#collapse').setAttribute('aria-label', prefs.collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    $('#collapse').setAttribute('aria-expanded', !prefs.collapsed);
    document.body.classList.toggle('low-motion', prefs.lowMotion);
    $('#lowMotion').setAttribute('aria-pressed', prefs.lowMotion);
  }
  $('#collapse').onclick = () => { prefs.collapsed = !prefs.collapsed; save(); applyPrefs(); A.show(state.view); };
  $('#lowMotion').onclick = () => { prefs.lowMotion = !prefs.lowMotion; if (prefs.lowMotion) AG.timeline.stop(); save(); applyPrefs(); };

  /* ---------- intro: 4.4 seconds, particles converge on the logo ---------- */
  let frame = 0, timer = 0;
  function particles() {
    const cv = $('#introCanvas'), ctx = cv.getContext('2d'), w = cv.width = innerWidth, h = cv.height = innerHeight;
    const hues = ['#7B5CFF', '#35E0FF', '#FFB35C', '#FF5EA8', '#8FF5C8'];
    const dots = Array.from({ length: Math.min(150, Math.round(w / 8)) }, (_, i) => {
      const a = Math.random() * Math.PI * 2, r = Math.max(w, h) * (.35 + Math.random() * .4);
      return { x: w / 2 + Math.cos(a) * r, y: h / 2 + Math.sin(a) * r * .6, c: hues[i % 5], d: Math.random() * .25, s: .8 + Math.random() * 1.8 };
    });
    const began = performance.now();
    const draw = now => {
      const t = (now - began) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of dots) {
        const u = Math.min(1, Math.max(0, (t - .9 - p.d) / 1.5)), e = u * u * (3 - 2 * u);
        if (!u) continue;
        const k = 1 - e, turn = k * 1.4, x = p.x - w / 2, y = p.y - h / 2;
        ctx.globalAlpha = Math.min(1, u * 3) * (t > 2.6 ? Math.max(0, 1 - (t - 2.6) * 1.6) : .9);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(w / 2 + (x * Math.cos(turn) - y * Math.sin(turn)) * k, h / 2 - 50 * e + (x * Math.sin(turn) + y * Math.cos(turn)) * k, p.s, 0, 7);
        ctx.fill();
      }
      frame = t < 3.4 ? requestAnimationFrame(draw) : 0;
    };
    frame = requestAnimationFrame(draw);
  }
  function finish() {
    const intro = $('#intro');
    if (intro.hidden || intro.classList.contains('out')) return;
    clearTimeout(timer); intro.classList.add('out'); $('.shell').inert = false;
    prefs.seenIntro = true; save();
    timer = setTimeout(() => { cancelAnimationFrame(frame); intro.hidden = true; intro.classList.remove('out'); }, 700);
  }
  function play() {
    if (still()) return A.toast('The intro is off while reduced or low motion is on');
    const intro = $('#intro');
    clearTimeout(timer); cancelAnimationFrame(frame);
    intro.hidden = false; intro.classList.remove('out'); $('.shell').inert = true;
    particles(); $('#skip').focus();
    timer = setTimeout(finish, 3700);
  }
  $('#skip').onclick = finish;
  $('#replay').onclick = play;

  /* ---------- command palette ---------- */
  const dialog = $('#cmd'), input = $('#cmdInput'), list = $('#cmdList');
  let found = [], active = 0;
  const commands = () => [
    ...Object.entries(A.views).map(([k, v]) => ({ label: 'Go to ' + v, hint: 'Workspace', run: () => A.show(k) })),
    { label: 'Generate palette', hint: 'Space', run: A.generate },
    { label: 'Save palette', hint: 'S', run: () => A.savePalette() },
    { label: 'Add color', hint: 'Palette', run: A.actions.addColor },
    { label: 'Play or pause gradient', hint: 'P', run: A.actions.play },
    { label: 'Fullscreen stage', hint: 'F', run: A.actions.fullscreen },
    { label: 'Toggle theme', hint: 'T', run: A.actions.theme },
    { label: 'Toggle low motion', hint: 'View', run: () => $('#lowMotion').click() },
    { label: 'Replay intro', hint: 'View', run: play },
    { label: 'Keyboard shortcuts', hint: '?', run: A.actions.help },
    ...A.stage.modes.map(m => ({ label: `Stage mode: ${m}`, hint: 'Stage', run: () => { state.stage.mode = m; A.stage.render(); A.show('studio'); } })),
    ...A.library.presets.map(p => ({ label: `Apply preset: ${p.name}`, hint: p.category, run: () => A.library.apply(p) }))
  ];
  function filter() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    found = commands().filter(c => words.every(w => (c.label + ' ' + c.hint).toLowerCase().includes(w)));
    active = 0; draw();
  }
  function draw() {
    list.replaceChildren(...found.map((c, i) => {
      const o = el('div', { id: 'cmd' + i, className: 'cmd-item', onclick: () => run(i) }, el('span', { textContent: c.label }), el('small', { textContent: c.hint }));
      o.setAttribute('role', 'option'); o.setAttribute('aria-selected', i === active); return o;
    }));
    if (!found.length) list.append(el('p', { className: 'muted', textContent: 'No matching command.' }));
    input.setAttribute('aria-activedescendant', found.length ? 'cmd' + active : '');
    list.children[active]?.scrollIntoView({ block: 'nearest' });
  }
  function run(i) { const c = found[i]; if (!c) return; dialog.close(); c.run(); }
  function open() { if (dialog.open) return dialog.close(); if ($('dialog[open]') || !$('#intro').hidden) return; input.value = ''; dialog.showModal(); filter(); input.focus(); }
  input.addEventListener('input', filter);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); draw(); }
    if (e.key === 'Enter') { e.preventDefault(); run(active); }
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  $('#cmdOpen').onclick = open;
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    if (e.key === 'Escape') finish();
  });

  applyPrefs();
  A.start();
  /* Animate the sidebar only after the first paint. */
  requestAnimationFrame(() => requestAnimationFrame(() => $('.shell').classList.add('ready')));
  if (!prefs.seenIntro && !still()) play();
})();
