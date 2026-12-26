/* Sized image export with a live preview. */
(() => {
  const A = AG.app, C = AG.colors, G = AG.gradients, X = AG.exporter, { state, $ } = A;
  const size = () => ({ w: Math.round(+$('#exW').value), h: Math.round(+$('#exH').value) });
  const status = text => $('#exStatus').textContent = text;
  const filename = ext => ($('#exName').value.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'afterglow') + '.' + ext;

  function check() {
    const { w, h } = size();
    if (![w, h].every(v => v >= 16 && v <= 8000)) return 'Width and height must be between 16 and 8000 pixels.';
    if (w * h > 36e6) return 'That is over 36 megapixels. Use a smaller size.';
    return '';
  }
  /* Matches the geometry CSS uses, so the file looks like the preview. */
  function svg(w, h) {
    const source = $('#exSource').value;
    if (source === 'lighting') return AG.lighting.svg(w, h);
    const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
    if (source === 'palette') {
      const n = state.palette.length, step = w / n, font = Math.max(6, Math.min(step / 6, h / 12));
      return open + state.palette.map((c, i) => `<rect x="${i * step}" width="${step + 1}" height="${h}" fill="${c}"/><text x="${i * step + step / 2}" y="${h - font}" text-anchor="middle" font-family="monospace" font-size="${font}" fill="${C.readableOn(c)}">${c}</text>`).join('') + '</svg>';
    }
    const g = state.gradient, stops = G.sorted(g.stops).map(s => `<stop offset="${s.pos / 100}" stop-color="${s.color}"/>`).join('');
    let def;
    if (g.type === 'radial') def = `<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${w / 2}" cy="${h / 2}" r="${Math.hypot(w, h) / 2}">${stops}</radialGradient>`;
    else {
      const a = g.angle * Math.PI / 180, len = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
      const x = Math.sin(a) * len, y = -Math.cos(a) * len;
      def = `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${w / 2 - x}" y1="${h / 2 - y}" x2="${w / 2 + x}" y2="${h / 2 + y}">${stops}</linearGradient>`;
    }
    return `${open}<defs>${def}</defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`;
  }
  function raster(markup, w, h) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' })), img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        cv.toBlob(b => b ? resolve(b) : reject(new Error('empty')), 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('render')); };
      img.src = url;
    });
  }
  let url = '';
  function preview() {
    if (state.view !== 'export') return;
    const problem = check(); status(problem);
    if (problem) return $('#exPreview').replaceChildren();
    const { w, h } = size();
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob([svg(w, h)], { type: 'image/svg+xml' }));
    $('#exPreview').replaceChildren(Object.assign(new Image(), { src: url, alt: `Preview of ${w} by ${h} export` }));
  }
  async function download(type) {
    const problem = check();
    if (problem) return status(problem);
    const { w, h } = size();
    try {
      status('Rendering…');
      const markup = svg(w, h);
      X.download(filename(type), type === 'svg' ? markup : await raster(markup, w, h), 'image/svg+xml');
      status(`Download started: ${filename(type)} (${w} × ${h})`); A.toast('Download started');
    } catch { status('Export failed. Try a smaller size.'); }
  }
  ['#exSource', '#exW', '#exH'].forEach(s => $(s).addEventListener('change', preview));
  $('#exPng').onclick = () => download('png');
  $('#exSvg').onclick = () => download('svg');
  A.hooks.view.push(preview); A.hooks.palette.push(preview); A.hooks.gradient.push(preview);
  AG.imageExport = { svg };
})();
