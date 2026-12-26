/* Preset library: 30 looks with gradient, lighting and animation settings. */
(() => {
  const A = AG.app, C = AG.colors, G = AG.gradients, S = AG.storage, { state, $, $$, el } = A;
  const categories = ['Cinematic', 'Atmospheric', 'Neon', 'Nature', 'Luxury', 'Retro', 'Minimal', 'Experimental'];
  /* name | category | colors | gradient: type angle stop-positions | stage: mode speed light grain | light: direction intensity softness glow haze */
  const table = `
Midnight Ocean|Atmospheric|030B1A 0A2647 144272 2C74B3 8FD3E8|linear 180 0 30 55 78 100|liquid 3 55 20|300 70 75 40 45
Solar Eclipse|Cinematic|07060A 2B1B17 8C2F0D FF8C1A FFE3A3|radial 0 0 38 55 68 100|cinematic 2 80 30|90 90 20 85 30
Electric Horizon|Neon|0B0724 2D1B69 5B2EFF 00C2FF C6FFF5|linear 0 0 30 55 68 100|sunset 5 75 15|180 80 45 75 25
Aurora Borealis|Nature|04131C 0B3B46 13A57A 6EF2A6 B69CFF|linear 165 0 25 55 75 100|aurora 4 70 15|20 70 80 60 50
Cyber Sunset|Retro|14062B 4B1173 D1248F FF5E62 FFC15E|linear 180 0 35 62 80 100|sunset 4 70 20|200 85 35 70 30
Deep Space|Atmospheric|010104 0B0D21 1F1E4D 4C3F91 C9C3F5|radial 0 0 30 55 80 100|atmospheric 2 45 35|40 55 60 45 65
Ember Night|Cinematic|0E0708 2E0D10 6E1A14 D9481C FFB067|linear 190 0 30 58 82 100|atmospheric 4 65 40|160 75 50 55 55
Frozen Glass|Minimal|0E1C2B 3C6680 7FB7CC C4E6EF F4FCFF|linear 135 0 20 45 70 100|studio 2 60 8|320 65 90 25 35
Neon Noir|Neon|050507 15121F FF2E88 21E6C1 EDE9FF|linear 100 0 42 55 70 100|cinematic 5 80 45|250 90 15 80 40
Golden Hour|Nature|2A1520 7A3045 D0663F F2A950 FFE7B8|linear 20 0 28 55 80 100|sunset 2 70 20|110 80 65 55 30
Teal and Orange|Cinematic|061A1F 0F4C5C 2A8C8C E36414 F4A259|linear 75 0 30 50 68 100|cinematic 3 65 30|60 80 40 40 25
Silver Screen|Cinematic|08080A 2A2B2F 6D6F76 B9BBC0 F2F1EC|radial 0 0 25 55 80 100|studio 1 70 60|315 85 30 30 30
Morning Fog|Atmospheric|39424E 6B7A8A 9AAAB5 C5CFD3 E9ECEA|linear 0 0 25 50 75 100|atmospheric 2 50 20|20 45 95 20 85
Monsoon Glass|Atmospheric|10201F 244442 4F7C74 8DB5A8 D7E8D9|linear 205 0 35 60 80 100|liquid 3 45 30|230 55 85 30 70
Ultraviolet|Neon|0A0014 2A0066 7A00FF D400FF FFB3FF|radial 0 0 28 58 80 100|liquid 6 85 15|270 90 40 95 35
Acid Signal|Neon|050A02 12300A 39FF14 D4FF00 F6FFE0|linear 45 0 55 70 85 100|minimal 7 60 25|140 85 20 80 15
Rainforest Canopy|Nature|07130A 143D22 2F6B35 7FA650 E3D98B|linear 160 0 30 52 76 100|aurora 2 50 30|10 65 70 25 55
Desert Dune|Nature|3B2418 8A5432 C68B59 E7C39A A9CBD6|linear 345 0 30 52 68 100|sunset 1 55 25|80 90 25 25 20
Obsidian Gold|Luxury|0B0A08 1F1B12 6B5320 C9A227 F5E6B3|linear 115 0 40 60 78 100|studio 2 65 15|340 75 50 50 15
Burgundy Velvet|Luxury|12040A 35091B 6E1234 A8415B E8C7B7|radial 0 0 30 55 78 100|cinematic 2 50 30|290 60 80 35 30
Emerald Atelier|Luxury|03110D 0A3327 11694E B79C5B EFE9D8|linear 225 0 35 58 80 100|studio 1 55 10|45 70 70 30 15
Kodak Summer|Retro|2E2A27 1F6F78 E0A526 D9512C F3E9D2|linear 90 0 25 50 75 100|minimal 2 45 65|120 75 45 25 35
Arcade Carpet|Retro|16123A 3A2E8C E5446D 00B2A9 FFD23F|linear 300 0 25 50 72 100|liquid 6 60 50|210 80 35 60 20
Paper and Ink|Minimal|17181C 4A4C55 9C9A94 D9D5CA F7F4EC|linear 90 0 18 38 62 100|minimal 1 30 45|0 55 85 0 0
Quiet Sage|Minimal|2F3A34 66796B 9FB09C CDD6C3 F1F0E6|linear 30 0 30 55 78 100|studio 1 45 12|60 50 95 10 10
Blush Plaster|Minimal|5A3F42 A8787A D6A9A0 EBCFC3 FAF1EB|radial 0 0 30 58 80 100|minimal 1 40 20|135 50 90 15 20
Holographic Foil|Experimental|1A1633 8EC5FF C3A6FF FF9CCB C8FFE0|linear 55 0 22 46 70 100|liquid 7 90 30|190 70 60 75 20
Thermal Vision|Experimental|10004A 2400D8 D7005B FF8A00 FFF600|radial 0 0 25 50 72 100|atmospheric 6 60 40|0 100 30 70 20
Toxic Orchid|Experimental|120318 5C0A72 E000A1 8CFF66 FDF0FF|linear 260 0 33 52 72 100|aurora 8 80 35|100 85 35 80 45
Infrared Meadow|Experimental|1B0610 7D0F2F E2364E FF9AA2 B8F1F0|linear 140 0 28 52 74 100|aurora 3 55 55|330 65 55 45 40
`.trim().split('\n');

  const presets = table.map(line => {
    const [name, category, hex, gradient, stage, light] = line.split('|');
    const colors = hex.split(' ').map(c => '#' + c);
    const [type, angle, ...pos] = gradient.split(' ');
    const [mode, speed, glowLevel, grain] = stage.split(' ');
    const [direction, intensity, softness, glow, haze] = light.split(' ').map(Number);
    return {
      name, category, colors,
      gradient: { type, angle: +angle, speed: +speed, stops: colors.map((color, i) => ({ color, pos: +pos[i] })) },
      stage: { mode, light: +glowLevel, grain: +grain },
      lighting: { primary: colors[3], secondary: colors[2], ambient: colors[1], direction, intensity, softness, glow, haze }
    };
  });

  const names = new Set(presets.map(p => p.name));
  const list = key => { const l = S.get(key, []); return Array.isArray(l) ? l.filter(n => names.has(n)) : []; };
  let favorites = list('favorites'), recent = list('recent'), filter = 'All', viewing = null;

  function apply(p) {
    Object.assign(state.stage, p.stage);
    Object.assign(state.gradient, { type: p.gradient.type, angle: p.gradient.angle, speed: p.gradient.speed });
    A.setPalette(p.colors, { keepLocks: false });
    state.gradient.stops = p.gradient.stops.map(s => ({ ...s }));
    AG.timeline?.stop();
    AG.lighting?.set(p.lighting);
    A.stage.render(); A.renderGradient(); A.persist();
    recent = [p.name, ...recent.filter(n => n !== p.name)].slice(0, 8);
    A.write('recent', recent);
    render(); A.toast(`${p.name} applied`);
  }
  function art(p) {
    const n = el('div', { className: `art mode-${p.stage.mode}` });
    n.style.setProperty('--g', G.css(p.gradient));
    p.colors.forEach((c, i) => n.style.setProperty(`--p${i + 1}`, c));
    return n;
  }
  function preview(p) {
    viewing = p;
    $('#presetBig').replaceChildren(art(p));
    $('#presetTitle').textContent = p.name;
    $('#presetMeta').textContent = `${p.category} · ${p.stage.mode} stage · ${p.gradient.type} gradient · speed ${p.gradient.speed} · light from ${p.lighting.direction}°`;
    $('#presetView').showModal();
  }
  function card(p) {
    const fav = favorites.includes(p.name);
    const star = el('button', { className: 'star', textContent: fav ? '★' : '☆', onclick: () => {
      favorites = fav ? favorites.filter(n => n !== p.name) : [...favorites, p.name];
      A.write('favorites', favorites); render();
      $(`[data-preset="${p.name}"] .star`)?.focus();
    } });
    star.setAttribute('aria-label', `${fav ? 'Remove' : 'Add'} favorite ${p.name}`);
    star.setAttribute('aria-pressed', fav);
    const thumb = el('button', { className: 'thumb', onclick: () => apply(p) }, art(p));
    thumb.setAttribute('aria-label', `Apply ${p.name}`);
    const strip = el('div', { className: 'strip' }, ...p.colors.map(c => { const i = el('i'); i.style.background = c; return i; }));
    const n = el('article', { className: 'preset' }, thumb, el('div', { className: 'row head' }, el('b', { textContent: p.name }), star), strip,
      el('div', { className: 'row' }, el('small', { textContent: p.category }), el('button', { className: 'btn', textContent: 'Preview', onclick: () => preview(p) }), el('button', { className: 'btn', textContent: 'Apply', onclick: () => apply(p) })));
    n.dataset.preset = p.name;
    return n;
  }
  function render() {
    const q = $('#presetSearch').value.trim().toLowerCase();
    let items = filter === 'Favorites' ? presets.filter(p => favorites.includes(p.name))
      : filter === 'Recent' ? recent.map(n => presets.find(p => p.name === n))
      : presets.filter(p => filter === 'All' || p.category === filter);
    items = items.filter(p => `${p.name} ${p.category} ${p.colors.join(' ')}`.toLowerCase().includes(q));
    $('#presets').replaceChildren(...items.map(card));
    if (!items.length) $('#presets').append(el('p', { className: 'muted', textContent: filter === 'Favorites' ? 'Star a preset to keep it here.' : filter === 'Recent' ? 'Presets you apply will appear here.' : 'No presets match that search.' }));
    $('#presetCount').textContent = `${items.length} of ${presets.length}`;
    $$('#cats button').forEach(b => b.setAttribute('aria-pressed', b.textContent === filter));
  }
  $('#cats').append(...['All', 'Favorites', 'Recent', ...categories].map(c => el('button', { className: 'chip', textContent: c, onclick: () => { filter = c; render(); } })));
  $('#presetSearch').addEventListener('input', render);
  $('#presetApply').onclick = () => { $('#presetView').close(); apply(viewing); };
  A.library = { presets, apply, refresh() { favorites = list('favorites'); render(); } };
  render();
})();
