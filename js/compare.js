/* Side-by-side palette comparison. */
(() => {
  const A = AG.app, C = AG.colors, { state, $, $$, el } = A;
  const envs = { Website: 'Landing page', Mobile: 'Mobile app', Poster: 'Typography poster', Brand: 'Brand identity', Scene: 'Cinematic scene', Presentation: 'Presentation' };
  let env = 'Website', pick = ['current', ''];

  const options = () => [{ id: 'current', name: 'Current palette', colors: state.palette }, ...A.collection, ...A.library.presets.map(p => ({ id: 'preset:' + p.name, name: 'Preset · ' + p.name, colors: p.colors }))];
  const stats = colors => {
    let best = { ratio: 0 }, pass = 0, pairs = 0;
    colors.forEach((a, i) => colors.slice(i + 1).forEach(b => { const ratio = C.contrast(a, b); pairs++; if (ratio >= 4.5) pass++; if (ratio > best.ratio) best = { ratio, a, b }; }));
    const avg = n => colors.reduce((t, c) => t + C.hsl(c)[n], 0) / colors.length;
    return { best, pass, pairs, sat: avg(1), light: avg(2) };
  };
  function panel(p, side) {
    const s = stats(p.colors);
    const strip = el('div', { className: 'strip tall' }, ...p.colors.map(c => { const b = el('button', { title: c, onclick: () => A.copy(c) }); b.style.background = c; b.setAttribute('aria-label', 'Copy ' + c); return b; }));
    const plot = el('div', { className: 'plot' });
    plot.innerHTML = `<svg viewBox="0 0 360 110" role="img" aria-label="Hue against lightness"><path d="M0 100H360" />${p.colors.map(c => { const [h, , l] = C.hsl(c); return `<circle cx="${8 + h / 360 * 344}" cy="${100 - l * .9}" r="7" fill="${c}"/>`; }).join('')}</svg>`;
    const table = el('table', {}, el('caption', { textContent: 'Contrast between colors' }));
    table.append(el('tr', {}, el('td'), ...p.colors.map(c => { const th = el('th', { title: c }); th.style.background = c; return th; })),
      ...p.colors.map(a => { const th = el('th', { title: a }); th.style.background = a; return el('tr', {}, th, ...p.colors.map(b => { const r = C.contrast(a, b); return el('td', { textContent: a === b ? '·' : r.toFixed(1), className: r >= 4.5 ? 'pass' : '' }); })); }));
    return el('div', { className: 'panel' }, el('h3', { textContent: `${side}: ${p.name}` }), strip,
      el('p', { className: 'muted', textContent: `Average saturation ${s.sat.toFixed(0)}% · average lightness ${s.light.toFixed(0)}% · ${s.pass} of ${s.pairs} pairs pass AA · best ${s.best.ratio.toFixed(2)}:1` }),
      plot, el('div', { className: 'table-wrap' }, table),
      el('button', { className: 'btn', textContent: `Prefer ${side}: save it`, onclick: () => { A.savePalette(p.colors, 'Preferred · ' + p.name.replace(/^Preset · /, '')); } }));
  }
  function render() {
    if (state.view !== 'compare') return;
    const all = options(), byId = id => all.find(p => p.id === id);
    if (!byId(pick[0])) pick[0] = 'current';
    if (!byId(pick[1])) pick[1] = (A.collection[0] || all.find(p => p.id === 'preset:Teal and Orange')).id;
    ['#cmpA', '#cmpB'].forEach((s, i) => { $(s).replaceChildren(...all.map(p => el('option', { value: p.id, textContent: p.name }))); $(s).value = pick[i]; });
    const both = pick.map(byId);
    $('#cmpStats').replaceChildren(panel(both[0], 'A'), panel(both[1], 'B'));
    $('#cmpViews').replaceChildren(...both.map((p, i) => {
      const view = el('div', { className: 'pv small' });
      view.innerHTML = A.previews[envs[env]];
      Object.entries(A.roles(p.colors)).forEach(([k, v]) => view.style.setProperty('--' + k, v));
      C.resample(p.colors, 5).forEach((c, j) => view.style.setProperty('--c' + (j + 1), c));
      return el('figure', {}, el('figcaption', { textContent: 'AB'[i] + ': ' + p.name }), view);
    }));
    $$('#envs button').forEach(b => b.setAttribute('aria-pressed', b.textContent === env));
  }
  $('#envs').append(...Object.keys(envs).map(n => el('button', { className: 'chip', textContent: n, onclick: () => { env = n; render(); } })));
  $('#cmpA').onchange = e => { pick[0] = e.target.value; render(); };
  $('#cmpB').onchange = e => { pick[1] = e.target.value; render(); };
  $('#cmpSwap').onclick = () => { pick.reverse(); render(); };
  A.hooks.view.push(render); A.hooks.palette.push(render); A.hooks.collection.push(render);
})();
