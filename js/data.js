/* Saved gradients, projects, full backup, safe import and reset. */
(() => {
  const A = AG.app, C = AG.colors, G = AG.gradients, S = AG.storage, X = AG.exporter, { state, $, el } = A;
  const copy = o => JSON.parse(JSON.stringify(o));
  const name = (v, fallback) => String(v || fallback).slice(0, 60);

  const cleanGradient = g => g && G.valid(g.gradient) && g.gradient.stops.length <= 10
    ? { id: S.id(), name: name(g.name, 'Gradient'), gradient: { type: g.gradient.type, angle: C.clamp(+g.gradient.angle || 0, 0, 360), speed: C.clamp(+g.gradient.speed || 4, 1, 10), animate: !!g.gradient.animate, stops: g.gradient.stops.map(s => ({ color: s.color, pos: C.clamp(s.pos, 0, 100) })) } }
    : null;
  const cleanProject = p => p && S.validColors(p.colors) && cleanGradient(p)
    ? { ...cleanGradient(p), name: name(p.name, 'Project'), colors: p.colors.slice(), saved: +p.saved || Date.now(),
        timeline: AG.timeline.valid(p.timeline) ? p.timeline : null,
        lighting: AG.lighting.valid(p.lighting) ? p.lighting : null,
        stage: p.stage && A.stage.modes.includes(p.stage.mode) ? { mode: p.stage.mode, light: C.clamp(+p.stage.light || 0, 0, 100), grain: C.clamp(+p.stage.grain || 0, 0, 100) } : null }
    : null;
  const load = (key, clean) => { const l = S.get(key, []); return Array.isArray(l) ? l.map(x => { const c = clean(x); return c && { ...c, id: x.id || c.id }; }).filter(Boolean) : []; };
  let gradients = load('gradients', cleanGradient), projects = load('projects', cleanProject);
  /* Identity ignores ids and timestamps. */
  const sig = x => JSON.stringify([x.name, x.colors, x.gradient.type, x.gradient.angle, G.sorted(x.gradient.stops).map(s => [s.color.toUpperCase(), s.pos])]);

  function card(item, onLoad, remove) {
    const art = el('div', { className: 'grad-art' });
    art.style.background = G.css(item.gradient);
    return el('article', { className: 'card glass' }, art, el('b', { textContent: item.name }),
      el('div', { className: 'row' }, el('button', { className: 'btn', textContent: 'Load', onclick: onLoad }), el('button', { className: 'btn', textContent: 'Delete', onclick: remove })));
  }
  function deletable(list, item, key, label) {
    const i = list.indexOf(item);
    list.splice(i, 1); A.write(key, list); render();
    A.toast(`Deleted ${label}`, { label: 'Undo', run: () => { list.splice(i, 0, item); A.write(key, list); render(); } });
  }
  function useGradient(g) {
    Object.assign(state.gradient, copy(g));
    state.link = false; AG.timeline.stop(); A.renderGradient(); A.persist();
  }
  function render() {
    $('#gradList').replaceChildren(...gradients.map(g => card(g, () => { useGradient(g.gradient); A.toast(`${g.name} loaded`); }, () => deletable(gradients, g, 'gradients', g.name))));
    $('#projects').replaceChildren(...projects.map(p => card(p, () => {
      A.setPalette(p.colors, { keepLocks: false });
      if (p.stage) Object.assign(state.stage, p.stage);
      useGradient(p.gradient);
      if (p.timeline) AG.timeline.load(p.timeline);
      if (p.lighting) AG.lighting.set(p.lighting);
      A.stage.render(); A.toast(`${p.name} opened`);
    }, () => deletable(projects, p, 'projects', p.name))));
    if (!gradients.length) $('#gradList').append(el('p', { className: 'muted', textContent: 'No saved gradients yet.' }));
    if (!projects.length) $('#projects').append(el('p', { className: 'muted', textContent: 'No projects yet.' }));
  }
  $('#saveGrad').onclick = () => {
    gradients.unshift({ id: S.id(), name: `Gradient ${gradients.length + 1}`, gradient: copy(state.gradient) });
    A.write('gradients', gradients); render(); A.toast('Gradient saved');
  };
  $('#saveProject').onclick = () => {
    projects.unshift({ id: S.id(), name: `Project ${new Date().toLocaleString()}`, saved: Date.now(), colors: state.palette.slice(), gradient: copy(state.gradient),
      timeline: copy(AG.timeline.data), lighting: AG.lighting.state, stage: { ...state.stage } });
    const dropped = projects.length > 12 ? projects.pop() : null;
    A.write('projects', projects); render();
    A.toast(dropped ? `Project saved. The oldest one was removed.` : 'Project saved', dropped && { label: 'Keep oldest', run: () => { projects.push(dropped); A.write('projects', projects); render(); } });
  };
  function backup() {
    X.download('afterglow-backup.json', JSON.stringify({ app: 'AFTERGLOW', version: 2, palettes: A.collection, gradients, projects, favorites: S.get('favorites', []) }, null, 2), 'application/json');
    A.toast('Backup download started');
  }
  $('#backup').onclick = backup;
  $('#confirmBackup').onclick = backup;
  $('#resetData').onclick = () => $('#confirm').showModal();
  $('#confirmReset').onclick = () => {
    try { Object.keys(localStorage).filter(k => k.startsWith('afterglow.')).forEach(k => localStorage.removeItem(k)); } catch {}
    AG.resetting = true; location.reload();
  };

  /* Import merges: nothing already saved is replaced. Accepts V1 and V2 files. */
  $('#importFile').addEventListener('change', async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2e6) throw new Error('large');
      const data = JSON.parse(await file.text());
      const merge = (list, incoming, clean) => {
        const have = new Set(list.map(sig));
        const add = (Array.isArray(incoming) ? incoming : []).map(clean).filter(x => x && !have.has(sig(x)));
        list.unshift(...add); return add.length;
      };
      const source = Array.isArray(data) ? data : Array.isArray(data.palettes) ? data.palettes : data.colors ? [data] : [];
      const have = new Set(A.collection.map(p => p.name + p.colors.join()));
      const palettes = source.map(S.clean).filter(Boolean);
      const fresh = palettes.filter(p => !have.has(p.name + p.colors.join()));
      const g = merge(gradients, data.gradients, cleanGradient), p = merge(projects, data.projects, cleanProject);
      if (!palettes.length && !g && !p && !data.favorites?.length) throw new Error('empty');
      if (fresh.length) A.addPalettes(fresh);
      if (g) A.write('gradients', gradients);
      if (p) A.write('projects', projects);
      if (Array.isArray(data.favorites)) {
        const names = new Set(A.library.presets.map(x => x.name)), old = S.get('favorites', []);
        const all = [...new Set([...old, ...data.favorites.filter(n => names.has(n))])];
        if (all.length > old.length) { A.write('favorites', all); A.library.refresh(); }
      }
      render(); A.toast(`Imported ${fresh.length} palettes, ${g} gradients, ${p} projects`);
    } catch { A.toast('That file has no valid AFTERGLOW data'); }
  });
  $('#importBtn').onclick = () => $('#importFile').click();
  render();
})();
