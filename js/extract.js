/* Image to palette with k-means clustering. Nothing leaves the browser. */
(() => {
  const A = AG.app, C = AG.colors, X = AG.exporter, { $, el } = A;
  let pixels = null, result = [], seed = 1, url = '', token = 0, timer = 0;
  const say = t => $('#exMsg').textContent = t;

  function kmeans(px, k, seed) {
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = px.length / 3;
    const dist = (i, c) => 2 * (px[i * 3] - c[0]) ** 2 + 4 * (px[i * 3 + 1] - c[1]) ** 2 + 3 * (px[i * 3 + 2] - c[2]) ** 2;
    const at = i => [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]];
    /* k-means++ seeding */
    const centers = [at(Math.floor(rand() * n))], near = new Float64Array(n).fill(Infinity);
    while (centers.length < k) {
      let total = 0;
      for (let i = 0; i < n; i++) { near[i] = Math.min(near[i], dist(i, centers[centers.length - 1])); total += near[i]; }
      if (!total) break;
      let pick = rand() * total, i = 0;
      while (i < n - 1 && (pick -= near[i]) > 0) i++;
      centers.push(at(i));
    }
    let counts = [];
    for (let round = 0; round < 16; round++) {
      const sum = centers.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < n; i++) {
        let best = 0, d = Infinity;
        for (let j = 0; j < centers.length; j++) { const v = dist(i, centers[j]); if (v < d) { d = v; best = j; } }
        const s = sum[best]; s[0] += px[i * 3]; s[1] += px[i * 3 + 1]; s[2] += px[i * 3 + 2]; s[3]++;
      }
      let moved = 0;
      counts = sum.map(s => s[3]);
      sum.forEach((s, j) => { if (!s[3]) return; const next = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; moved += Math.abs(next[0] - centers[j][0]) + Math.abs(next[1] - centers[j][1]) + Math.abs(next[2] - centers[j][2]); centers[j] = next; });
      if (moved < 1) break;
    }
    return centers.map((c, j) => ({ color: C.toHex(c), share: counts[j] / n })).filter(c => c.share > 0).sort((a, b) => b.share - a.share);
  }
  /* Largest-remainder rounding so the figures add to exactly 100.0%. */
  function percents(list) {
    const raw = list.map(c => c.share * 1000), out = raw.map(Math.floor);
    let left = 1000 - out.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i]++; });
    return out.map(v => (v / 10).toFixed(1) + '%');
  }
  function run() {
    if (!pixels) return;
    const k = +$('#kRange').value;
    result = kmeans(pixels, k, seed);
    say(result.length < k ? `This image only has ${result.length} distinct color groups.` : `${result.length} colors from ${pixels.length / 3} sampled pixels.`);
    render();
  }
  function render() {
    const pct = percents(result);
    $('#share').replaceChildren(...result.map(c => { const i = el('i'); i.style.background = c.color; i.style.flexGrow = c.share; return i; }));
    $('#extracted').replaceChildren(...result.map((c, i) => {
      const b = el('button', { className: 'ex-row', onclick: () => A.copy(c.color) }, el('i'), el('b', { textContent: c.color }), el('span', { textContent: pct[i] }));
      b.firstChild.style.background = c.color; b.setAttribute('aria-label', `Copy ${c.color}, ${pct[i]}`);
      return b;
    }));
    ['#useExtract', '#saveExtract', '#exportExtract'].forEach(s => $(s).disabled = result.length < 3);
    $('#regen').disabled = $('#imgClear').disabled = !pixels;
  }
  function clear(message = '') {
    token++; pixels = null; result = [];
    if (url) URL.revokeObjectURL(url);
    url = ''; $('#imgPreview').hidden = true; $('#imgPreview').removeAttribute('src'); $('#dropText').hidden = false; $('#imgFile').value = '';
    render(); say(message);
  }
  async function load(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return say('That file is not an image.');
    if (file.size > 25e6) return say('That image is over 25 MB. Choose a smaller file.');
    clear('Reading image…');
    const mine = token, src = URL.createObjectURL(file), img = new Image();
    try {
      img.src = src; await img.decode();
      if (mine !== token) return URL.revokeObjectURL(src);
      const w = img.naturalWidth || 300, h = img.naturalHeight || 300;
      if (w * h > 60e6) throw new Error('huge');
      const scale = Math.min(1, 160 / Math.max(w, h));
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data, keep = [];
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) keep.push(d[i], d[i + 1], d[i + 2]);
      if (!keep.length) throw new Error('transparent');
      pixels = Uint8ClampedArray.from(keep); url = src; seed = 1;
      $('#imgPreview').src = url; $('#imgPreview').hidden = false; $('#dropText').hidden = true;
      run();
    } catch (e) {
      URL.revokeObjectURL(src);
      if (mine === token) clear(e.message === 'huge' ? 'That image has too many pixels (over 60 megapixels).' : e.message === 'transparent' ? 'That image is fully transparent.' : 'This browser could not read that image.');
    }
  }
  const drop = $('#drop');
  $('#imgFile').onchange = e => load(e.target.files[0]);
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#imgFile').click(); } });
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => load(e.dataTransfer.files[0]));
  /* A missed drop must not navigate away from the studio. */
  ['dragover', 'drop'].forEach(t => addEventListener(t, e => e.preventDefault()));
  $('#kRange').oninput = e => { $('#kOut').textContent = e.target.value; clearTimeout(timer); timer = setTimeout(run, 150); };
  $('#regen').onclick = () => { seed += 7919; run(); };
  $('#imgClear').onclick = () => clear('Image cleared.');
  const colors = () => result.map(c => c.color);
  $('#useExtract').onclick = () => { A.setPalette(colors(), { keepLocks: false }); A.toast('Extracted palette is in the studio'); };
  $('#saveExtract').onclick = () => A.savePalette(colors(), 'From image');
  $('#exportExtract').onclick = () => X.download('afterglow-image-palette.json', JSON.stringify({ app: 'AFTERGLOW', version: 2, palettes: [{ name: 'From image', colors: colors(), shares: result.map(c => +c.share.toFixed(4)) }] }, null, 2), 'application/json');
  AG.extract = { kmeans, percents };
  render();
})();
