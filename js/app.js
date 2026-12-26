/* State, rendering and events. */
(() => {
  const C = AG.colors, S = AG.storage, G = AG.gradients, X = AG.exporter;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- state ---------- */
  const saved = S.get('state', {});
  const state = {
    palette: S.validColors(saved.palette) ? saved.palette : C.presets[2].colors.slice(),
    locks: [],
    stage: Object.assign({ mode: 'cinematic', light: 65, grain: 25 }, saved.stage),
    theme: saved.theme === 'light' ? 'light' : 'dark',
    link: saved.link !== false,
    gradient: G.valid(saved.gradient) ? saved.gradient : { type: 'linear', angle: 120, speed: 4, animate: !reduced.matches, stops: [] },
    rule: C.rules[saved.rule] ? saved.rule : 'analogous',
    base: C.isHex(saved.base) ? saved.base : '#5B2EFF',
    view: 'studio', preview: 'Landing page', fg: null, bg: null
  };
  if (!state.gradient.stops.length) state.gradient.stops = G.fromPalette(state.palette);
  state.locks = state.palette.map((_, i) => !!(Array.isArray(saved.locks) && saved.locks[i]));
  let collection = S.collection();
  const hooks = { palette: [], gradient: [], view: [], collection: [] };
  const emit = name => hooks[name].forEach(f => f());
  let warned = false;
  const write = (key, value) => {
    const ok = S.set(key, value);
    if (!ok && !warned) { warned = true; toast('Storage is full or unavailable. Changes are not being saved.'); }
    return ok;
  };
  const persist = () => { const { view, preview, fg, bg, ...keep } = state; write('state', keep); };

  /* ---------- feedback ---------- */
  function toast(msg, action) {
    const t = el('div', { className: 'toast glass' }, el('span', { textContent: msg }));
    if (action) t.append(el('button', { className: 'btn', textContent: action.label, onclick: () => { action.run(); t.remove(); } }));
    $('#toasts').append(t);
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
    setTimeout(() => t.remove(), action ? 6000 : 2400);
  }
  const copy = async (text, label) => toast(await X.copy(text) ? `Copied ${label || text}` : 'Copy was blocked by the browser');

  /* ---------- palette ---------- */
  function setPalette(colors, { keepLocks = true } = {}) {
    const next = colors.map(c => c.toUpperCase());
    if (keepLocks) state.locks.forEach((locked, i) => { if (locked && state.palette[i]) next[i] = state.palette[i]; });
    state.locks = next.map((_, i) => keepLocks && !!state.locks[i]);
    state.palette = next;
    sync();
  }
  function sync() {
    if (state.link) state.gradient.stops = G.fromPalette(state.palette);
    state.fg = state.bg = null;
    renderPalette();
  }
  function generate() {
    if (state.locks.every(Boolean)) return toast('Every color is locked');
    setPalette(C.randomPalette(state.palette.length));
  }
  function moveColor(from, to) {
    if (to < 0 || to >= state.palette.length || from === to) return;
    for (const list of [state.palette, state.locks]) list.splice(to, 0, list.splice(from, 1)[0]);
    sync();
    $$('.swatch .grip')[to].focus();
  }
  function removeColor(i) {
    if (state.palette.length <= 3) return toast('A palette needs at least three colors');
    const [color] = state.palette.splice(i, 1), [locked] = state.locks.splice(i, 1);
    sync();
    toast(`Removed ${color}`, { label: 'Undo', run: () => {
      if (state.palette.length >= 10) return toast('The palette is full');
      state.palette.splice(i, 0, color); state.locks.splice(i, 0, locked); sync();
    } });
  }
  function addColor() {
    if (state.palette.length >= 10) return toast('Ten colors is the maximum');
    const [h, sat, l] = C.hsl(state.palette[state.palette.length - 1]);
    state.palette.push(C.fromHsl(h + 36, Math.max(sat, 40), l > 55 ? l - 28 : l + 28)); state.locks.push(false); sync();
  }
  function info(i) {
    const c = state.palette[i], [h, sat] = C.hsl(c);
    const names = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Teal', 'Cyan', 'Azure', 'Blue', 'Violet', 'Magenta', 'Rose'];
    const rows = [['HEX', c], ['RGB', C.rgbText(c)], ['HSL', C.hslText(c)], ['Family', sat < 8 ? 'Neutral' : names[Math.round(h / 30) % 12]],
      ['Luminance', (C.luminance(c) * 100).toFixed(1) + '%'], ['On white', C.contrast(c, '#FFFFFF').toFixed(2) + ' : 1'], ['On black', C.contrast(c, '#000000').toFixed(2) + ' : 1']];
    $('#infoChip').style.background = c;
    $('#infoList').replaceChildren(...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
    $('#info').showModal();
  }

  function swatch() {
    const index = e => $$('.swatch').indexOf(e.target.closest('.swatch'));
    const value = () => el('button', { className: 'value', title: 'Copy', onclick: async e => {
      const card = e.target.closest('.swatch'), text = e.target.textContent;
      await copy(text); card.classList.add('copied'); setTimeout(() => card.classList.remove('copied'), 900);
    } });
    const tool = (cls, text, label, onclick) => { const b = el('button', { className: 'tool ' + cls, textContent: text, title: label, onclick }); b.setAttribute('aria-label', label); return b; };
    const grip = tool('grip', '⠿', 'Drag to reorder, or use arrow keys');
    const pick = el('input', { type: 'color', title: 'Edit color', oninput: e => { state.palette[index(e)] = e.target.value.toUpperCase(); sync(); } });
    pick.setAttribute('aria-label', 'Edit color');
    const card = el('article', { className: 'swatch' },
      el('div', { className: 'chip-top' }, grip, tool('lock', '🔓', 'Lock color', e => { const i = index(e); state.locks[i] = !state.locks[i]; renderPalette(); }),
        pick, tool('info', 'i', 'Color information', e => info(index(e))), tool('del', '×', 'Delete color', e => removeColor(index(e)))),
      el('div', { className: 'values' }, value(), value(), value()));
    grip.addEventListener('keydown', e => {
      const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); moveColor(index(e), index(e) + d); }
    });
    grip.addEventListener('pointerdown', e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); card.classList.add('dragging'); });
    const target = e => $$('.swatch').indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest('.swatch'));
    grip.addEventListener('pointermove', e => {
      if (!grip.hasPointerCapture(e.pointerId)) return;
      const to = target(e);
      $$('.swatch').forEach((n, i) => n.classList.toggle('drop', i === to && n !== card));
    });
    const end = e => {
      if (!card.classList.contains('dragging')) return;
      card.classList.remove('dragging'); $$('.drop').forEach(n => n.classList.remove('drop'));
      const to = target(e);
      if (e.type === 'pointerup' && to >= 0) moveColor($$('.swatch').indexOf(card), to);
    };
    grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    /* Reflection and tilt follow the pointer. */
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width).toFixed(3));
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height).toFixed(3));
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--mx'); card.style.removeProperty('--my'); });
    return card;
  }

  function renderPalette() {
    const p = state.palette, root = document.documentElement.style, box = $('#swatches'), mini = $('#mini');
    C.resample(p, 5).forEach((c, i) => root.setProperty(`--c${i + 1}`, c));
    while (box.children.length < p.length) box.append(swatch());
    while (box.children.length > p.length) box.lastChild.remove();
    while (mini.children.length < p.length) { const b = el('button', { onclick: () => copy(state.palette[[...mini.children].indexOf(b)]) }); mini.append(b); }
    while (mini.children.length > p.length) mini.lastChild.remove();
    $$('.swatch').forEach((s, i) => {
      s.style.backgroundColor = p[i];
      s.style.color = C.readableOn(p[i]);
      const [h, r, l] = s.querySelectorAll('.value');
      h.textContent = p[i]; r.textContent = C.rgbText(p[i]); l.textContent = C.hslText(p[i]);
      const lock = s.querySelector('.lock');
      lock.textContent = state.locks[i] ? '🔒' : '🔓';
      lock.title = state.locks[i] ? 'Unlock color' : 'Lock color';
      lock.setAttribute('aria-label', lock.title);
      lock.setAttribute('aria-pressed', state.locks[i]);
      s.querySelector('input').value = p[i].toLowerCase();
    });
    [...mini.children].forEach((b, i) => { b.style.background = p[i]; b.setAttribute('aria-label', `Copy ${p[i]}`); b.title = p[i]; });
    renderGradient(); renderPreview(); renderAccess(); renderExport(); emit('palette'); persist();
  }

  /* ---------- gradient ---------- */
  let tracks = [];
  function customStops() { state.link = false; $('#link').checked = false; }
  function moveStop(i, pos) { customStops(); state.gradient.stops[i].pos = pos; renderGradient(); persist(); }
  function addStop(pos) {
    const st = state.gradient.stops;
    if (st.length >= 10) return toast('Ten stops is the maximum');
    if (pos === undefined) {
      const s = G.sorted(st);
      let gap = 0;
      for (let i = 1; i < s.length; i++) if (s[i].pos - s[i - 1].pos > s[gap + 1].pos - s[gap].pos) gap = i - 1;
      pos = (s[gap].pos + s[gap + 1].pos) / 2;
    }
    customStops();
    st.push({ pos: Math.round(pos), color: G.colorAt(st, pos) });
    renderGradient(); persist();
  }

  function renderStops() {
    const box = $('#stops'), st = state.gradient.stops;
    if (box.children.length !== st.length) {
      box.replaceChildren(...st.map((_, i) => {
        const color = el('input', { type: 'color', oninput: e => { customStops(); state.gradient.stops[i].color = e.target.value.toUpperCase(); renderGradient(); persist(); } });
        const pos = el('input', { type: 'range', min: 0, max: 100, oninput: e => moveStop(i, +e.target.value) });
        const del = el('button', { className: 'btn icon', textContent: '×', onclick: () => {
          if (state.gradient.stops.length <= 2) return toast('A gradient needs two stops');
          customStops(); state.gradient.stops.splice(i, 1); renderGradient(); persist();
        } });
        color.setAttribute('aria-label', `Stop ${i + 1} color`);
        pos.setAttribute('aria-label', `Stop ${i + 1} position`);
        del.setAttribute('aria-label', `Remove stop ${i + 1}`);
        return el('div', { className: 'stop' }, color, pos, el('output'), del);
      }));
    }
    [...box.children].forEach((row, i) => {
      const [color, pos] = row.querySelectorAll('input');
      color.value = st[i].color.toLowerCase(); pos.value = st[i].pos;
      row.querySelector('output').textContent = Math.round(st[i].pos) + '%';
    });
  }

  function renderGradient() {
    const g = state.gradient, value = G.css(g);
    document.documentElement.style.setProperty('--grad', value);
    document.documentElement.style.setProperty('--dur', G.duration(g) + 's');
    $$('.stage').forEach(s => { s.classList.toggle('playing', g.animate); s.classList.toggle('radial', g.type === 'radial'); });
    $$('[data-grad]').forEach(i => { if (i.type === 'checkbox') i.checked = g.animate; else i.value = g[i.dataset.grad]; });
    $$('[data-grad="angle"]').forEach(i => i.disabled = g.type === 'radial');
    $$('[data-out]').forEach(o => o.textContent = o.dataset.out === 'angle' ? g.angle + '°' : g.speed);
    $$('[data-act="play"]').forEach(b => b.textContent = g.animate ? 'Pause' : 'Play');
    $('#link').checked = state.link;
    $('#css').textContent = G.fullCss(g);
    tracks.forEach(t => t());
    renderStops();
    if (state.view === 'export') renderExport();
    emit('gradient');
  }

  async function fullscreen() {
    const stage = $('#stage');
    if (document.fullscreenElement) return document.exitFullscreen();
    if (stage.classList.contains('faux-full')) return stage.classList.remove('faux-full');
    show('studio');
    try { await stage.requestFullscreen(); } catch { stage.classList.add('faux-full'); }
  }

  /* ---------- previews ---------- */
  const bars = n => Array.from({ length: n }, (_, i) => `<i style="--h:${25 + (i * 37) % 70}%"></i>`).join('');
  const previews = {
    'Landing page': `<div class="m-land"><header><b>Lumen</b><span>Work</span><span>Studio</span><span>Contact</span></header><div class="hero"><h3>Design that glows after dark</h3><p>A creative studio for brands with a cinematic point of view.</p><span class="pill">Start a project</span> <span class="pill ghost">See the work</span></div><div class="tri"><div><b>Identity</b><p>Marks and systems</p></div><div><b>Motion</b><p>Film and interface</p></div><div><b>Web</b><p>Fast, bold sites</p></div></div></div>`,
    'Mobile app': `<div class="m-phone"><small>Good evening</small><h3>Today's focus</h3><div class="ring"><b>72%</b></div><div class="task">Sketch the storyboard</div><div class="task">Review color grade</div><div class="task">Publish the reel</div><span class="pill">Start session</span></div>`,
    'Music player': `<div class="m-music"><div class="cover"></div><h3>Afterlight</h3><p>Northern Signals</p><div class="prog"><i></i></div><div class="ctrl"><span>⏮</span><span class="play">▶</span><span>⏭</span></div></div>`,
    'Glass card': `<div class="m-glass"><i class="orb a"></i><i class="orb b"></i><div class="gcard"><small>Membership</small><h3>Aurora Pass</h3><p>•••• 2048</p><span class="pill">Activate</span></div></div>`,
    'Analytics': `<div class="m-data"><h3>Audience overview</h3><div class="tri"><div><p>Visitors</p><b>48.2k</b></div><div><p>Retention</p><b>63%</b></div><div><p>Revenue</p><b>$9,410</b></div></div><div class="bars">${bars(14)}</div><small>Sample data</small></div>`,
    'Typography poster': `<div class="m-poster"><small>An exhibition of light</small><h3>AFTER<br>GLOW</h3><p>12 — 28 June · Hall of Colour</p></div>`,
    'Wallpaper': `<div class="m-wall"><i></i><i></i><i></i></div>`
  ,
    'Brand identity': `<div class="m-brand"><div class="mark">A</div><h3>Afterlight</h3><p>Identity system</p><div class="kit"><div class="bc"><b>Afterlight</b><small>Creative direction</small></div><div class="bc alt"><b>AL</b></div><div class="bc line"><small>Headline / Body</small><b>Aa</b></div></div></div>`,
    'Cinematic scene': `<div class="m-scene"><i class="sun"></i><i class="ridge far"></i><i class="ridge"></i><i class="figure"></i><p>“We leave when the light turns.”</p></div>`,
    'Presentation': `<div class="m-deck"><small>Quarterly story · 03</small><h3>Color carries the narrative</h3><ul><li>One dominant mood per scene</li><li>Accent reserved for action</li><li>Contrast checked before release</li></ul><div class="donut"></div></div>`
  };
  function roles(p = state.palette) {
    const byLum = [...p].sort((a, b) => C.luminance(a) - C.luminance(b));
    let bg = byLum[0];
    for (let t = .2; C.luminance(bg) > .025 && t <= 1; t += .2) bg = C.mix(byLum[0], '#05060A', t);
    const surface = C.mix(bg, byLum[2], .22);
    const ink = C.accessible(byLum[byLum.length - 1], surface, 7) || '#FFFFFF';
    const [a, b] = byLum.slice(1).sort((x, y) => C.hsl(y)[1] - C.hsl(x)[1]);
    const accent = C.accessible(a, bg, 3) || a;
    return { bg, surface, ink, accent, second: b, on: C.readableOn(accent) };
  }
  function renderPreview() {
    const pv = $('#pv');
    Object.entries(roles()).forEach(([k, v]) => pv.style.setProperty('--' + k, v));
  }
  function initPreview() {
    const choose = name => {
      state.preview = name; $('#pv').innerHTML = previews[name];
      $$('#pvTabs button').forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
    };
    $('#pvTabs').append(...Object.keys(previews).map(n => el('button', { className: 'chip', textContent: n, onclick: () => choose(n) })));
    choose(state.preview);
  }

  /* ---------- accessibility ---------- */
  function renderAccess() {
    if (!state.fg) {
      const s = [...state.palette].sort((a, b) => C.luminance(a) - C.luminance(b));
      state.bg = s[0]; state.fg = s[s.length - 1];
    }
    const { fg, bg } = state, ratio = C.contrast(fg, bg);
    $('#fg').value = fg.toLowerCase(); $('#bg').value = bg.toLowerCase();
    $('#sample').style.color = fg; $('#sample').style.background = bg;
    /* Truncate, so a failing 4.496 is never shown as 4.50. */
    $('#ratio').textContent = (Math.floor(ratio * 100) / 100).toFixed(2) + ' : 1';
    $('#badges').replaceChildren(...[['AA normal', 4.5], ['AA large', 3], ['AAA normal', 7], ['AAA large', 4.5]].map(([n, t]) =>
      el('span', { className: 'badge ' + (ratio >= t ? 'pass' : 'fail'), textContent: `${ratio >= t ? '✓' : '✕'} ${n} ${ratio >= t ? 'pass' : 'fail'}` })));
    for (const key of ['fg', 'bg']) {
      $(`#${key}Chips`).replaceChildren(...state.palette.map(c => {
        const b = el('button', { onclick: () => { state[key] = c; renderAccess(); } });
        b.style.background = c; b.setAttribute('aria-label', `Use ${c}`); b.title = c;
        return b;
      }));
    }
    const options = [];
    for (const [target, level] of [[4.5, 'AA'], [7, 'AAA']]) {
      for (const [key, other, label] of [['fg', bg, 'text'], ['bg', fg, 'background']]) {
        const c = ratio < target && C.accessible(state[key], other, target);
        if (!c) continue;
        const b = el('button', { className: 'fix', onclick: () => { state[key] = c; renderAccess(); } },
          el('i'), el('span', { textContent: `${level}: change ${label} to ${c}` }));
        b.firstChild.style.background = c;
        options.push(b);
      }
    }
    if (!options.length) options.push(el('p', { className: 'muted', textContent: ratio >= 7 ? 'This pair already meets AAA.' : 'Changing one color alone cannot reach a higher level. Try another pair.' }));
    $('#fixes').replaceChildren(...options);
  }

  /* ---------- collection ---------- */
  const store = () => { write('collection', collection); emit('collection'); };
  function savePalette(colors = state.palette, label) {
    if (collection.some(p => p.colors.join() === colors.join())) return toast('This palette is already saved');
    collection.unshift({ id: S.id(), name: label || `Palette ${collection.length + 1}`, colors: colors.slice(), created: Date.now() });
    store(); renderCollection(); toast('Palette saved');
  }
  function renderCollection() {
    const q = $('#search').value.trim().toLowerCase();
    const items = collection.filter(p => (p.name + ' ' + p.colors.join(' ')).toLowerCase().includes(q));
    $('#collection').replaceChildren(...items.map(p => {
      const name = el('input', { value: p.name, maxLength: 60, onchange: e => { p.name = e.target.value.trim() || 'Untitled'; store(); renderCollection(); toast('Renamed'); } });
      name.setAttribute('aria-label', 'Palette name');
      const strip = el('div', { className: 'strip' }, ...p.colors.map(c => {
        const b = el('button', { onclick: () => copy(c), title: c }); b.style.background = c; b.setAttribute('aria-label', `Copy ${c}`); return b;
      }));
      return el('article', { className: 'card glass' }, name, strip, el('div', { className: 'row' },
        el('button', { className: 'btn', textContent: 'Load', onclick: () => { setPalette(p.colors, { keepLocks: false }); toast(`${p.name} loaded`); } }),
        el('button', { className: 'btn', textContent: 'Delete', onclick: () => {
          const i = collection.indexOf(p);
          collection.splice(i, 1); store(); renderCollection();
          toast(`Deleted ${p.name}`, { label: 'Undo', run: () => { collection.splice(i, 0, p); store(); renderCollection(); } });
        } })));
    }));
    if (!items.length) $('#collection').append(el('p', { className: 'muted', textContent: collection.length ? 'No palettes match that search.' : 'Nothing saved yet. Press S to save the current palette.' }));
  }
  function initCollection() {
    $('#search').addEventListener('input', renderCollection);
    $('#exportAll').onclick = () => collection.length
      ? X.download('afterglow-collection.json', JSON.stringify({ app: 'AFTERGLOW', version: 1, palettes: collection }, null, 2), 'application/json')
      : toast('Save a palette first');
    renderCollection();
  }

  /* ---------- export ---------- */
  let expKind = 'vars';
  const expText = k => ({ hex: X.hex, rgb: X.rgb, vars: X.vars, svg: X.svg, json: X.json, png: X.vars })[k]?.(state.palette) ?? G.fullCss(state.gradient);
  function renderExport() { $('#expOut').textContent = expText(expKind); }
  async function doExport(kind) {
    expKind = kind; renderExport();
    const p = state.palette;
    if (['hex', 'rgb', 'vars'].includes(kind)) return copy(expText(kind), kind === 'vars' ? 'CSS variables' : kind.toUpperCase() + ' values');
    try {
      if (kind === 'gradient') X.download('afterglow-gradient.css', G.fullCss(state.gradient), 'text/css');
      if (kind === 'svg') X.download('afterglow-palette.svg', X.svg(p), 'image/svg+xml');
      if (kind === 'json') X.download('afterglow-palette.json', X.json(p), 'application/json');
      if (kind === 'png') X.download('afterglow-palette.png', await X.png(p));
      toast('Download started');
    } catch { toast('Export failed in this browser'); }
  }

  /* ---------- navigation, theme, intro ---------- */
  const views = { studio: 'Studio', harmony: 'Harmony', presets: 'Presets', preview: 'Preview', gradient: 'Gradient', access: 'Contrast', collection: 'Collection', export: 'Export', lighting: 'Lighting', extract: 'Extract', compare: 'Compare' };
  const viewKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'c'];
  function show(name) {
    if (!views[name]) name = 'studio';
    state.view = name;
    $$('.view').forEach(v => v.hidden = v.id !== 'v-' + name);
    $$('.rail [data-view]').forEach(b => { const on = b.dataset.view === name; on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    const current = $(`.rail [data-view="${name}"]`);
    $('.rail').style.setProperty('--iy', current.offsetTop + 'px');
    $('.rail').style.setProperty('--ih', current.offsetHeight + 'px');
    if (matchMedia('(max-width:760px)').matches) current.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (name === 'export') renderExport();
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    emit('view');
  }
  function applyTheme() { document.documentElement.dataset.theme = state.theme; persist(); }
  const actions = {
    generate, fullscreen, addColor, save: () => savePalette(),
    theme: () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); },
    help: () => $('#help').open ? $('#help').close() : $('#help').showModal(),
    play: () => { state.gradient.animate = !state.gradient.animate; renderGradient(); persist(); if (state.gradient.animate && reduced.matches) toast('Reduced motion is on, so animation stays still'); },
    copyCss: () => copy(G.fullCss(state.gradient), 'gradient CSS')
  };
  /* ---------- boot ---------- */
  const icons = {
    studio: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6', harmony: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 0v9l7 5', presets: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    preview: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 100 6 3 3 0 000-6z', gradient: 'M4 7h16M4 17h16M8 4v6M16 14v6', access: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 0v18',
    collection: 'M6 3h12v18l-6-4-6 4z', export: 'M12 15V3m0 0L7 8m5-5l5 5M4 15v5h16v-5', lighting: 'M9 18h6m-5 3h4M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 00-3-11z',
    extract: 'M4 4h16v16H4zM4 16l5-5 6 6M15 9h.01', compare: 'M4 5h6v14H4zM14 5h6v14h-6z'
  };
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  function buildNav() {
    $('.rail').append(el('span', { className: 'indicator' }), ...Object.entries(views).map(([k, label], i) => {
      const b = el('button', { onclick: () => show(k), title: `${label} (${viewKeys[i].toUpperCase()})` });
      b.innerHTML = icon(icons[k]) + `<span>${label}</span><kbd>${viewKeys[i].toUpperCase()}</kbd>`;
      b.dataset.view = k; return b;
    }));
  }
  function start() {
    renderPalette();
    show(location.hash.slice(1));
    renderCollection();
    if (S.damaged.length) toast('Some saved data was unreadable. A backup copy was kept.');
  }
  buildNav();
  tracks = ['#stageTrack', '#workTrack'].map(t => G.track($(t), () => state.gradient.stops, moveStop, addStop));
  initPreview(); initCollection();

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'), x = e.target.closest('[data-exp]');
    if (a) actions[a.dataset.act]();
    if (x) doExport(x.dataset.exp);
  });
  $$('[data-grad]').forEach(i => i.addEventListener('input', () => {
    const k = i.dataset.grad;
    state.gradient[k] = k === 'type' ? i.value : k === 'animate' ? i.checked : +i.value;
    renderGradient(); persist();
  }));
  $('#addStop').onclick = () => addStop();
  $('#link').onchange = e => { state.link = e.target.checked; if (state.link) state.gradient.stops = G.fromPalette(state.palette); renderGradient(); persist(); };
  $('#fg').oninput = e => { state.fg = e.target.value.toUpperCase(); renderAccess(); };
  $('#bg').oninput = e => { state.bg = e.target.value.toUpperCase(); renderAccess(); };
  $('#swap').onclick = () => { [state.fg, state.bg] = [state.bg, state.fg]; renderAccess(); };

  addEventListener('keydown', e => {
    if ($('#intro:not([hidden])') || $('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'Escape') return $('#stage').classList.remove('faux-full');
    if (e.target.closest('input, select, textarea')) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') { if (e.target.closest('button, a, [tabindex]')) return; e.preventDefault(); generate(); }
    else if (viewKeys.includes(k)) show(Object.keys(views)[viewKeys.indexOf(k)]);
    else if (k === 's') savePalette();
    else if (k === 'p') actions.play();
    else if (k === 'f') fullscreen();
    else if (k === 't') actions.theme();
    else if (k === '?') actions.help();
  });
  /* Mouse clicks should not leave focus on a button, or Space would press it again. */
  document.addEventListener('mousedown', e => { if (e.target.closest('button:not(.handle)')) { e.preventDefault(); document.activeElement?.blur?.(); } });
  addEventListener('hashchange', () => show(location.hash.slice(1)));
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('idle', document.hidden));

  applyTheme();

  AG.app = {
    state, hooks, views, actions, previews, roles, toast, copy, el, $, $$, show, write, persist, reduced, start,
    setPalette, generate, savePalette, renderGradient, renderCollection, renderExport,
    get collection() { return collection; },
    addPalettes(list) { collection = list.concat(collection); store(); renderCollection(); }
  };
})();
