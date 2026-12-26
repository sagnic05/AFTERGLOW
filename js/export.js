/* Clipboard, downloads and palette file formats. */
window.AG = window.AG || {};
AG.exporter = (() => {
  const C = AG.colors;
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.append(t); t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      t.remove();
      return ok;
    }
  }
  function download(name, content, type) {
    const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const hex = p => p.join(', ');
  const rgb = p => p.map(C.rgbText).join('\n');
  const vars = p => `:root {\n${p.map((c, i) => `  --color-${i + 1}: ${c};`).join('\n')}\n}`;
  const json = p => JSON.stringify({ app: 'AFTERGLOW', version: 1, palettes: [{ name: 'Current palette', colors: p, created: Date.now() }] }, null, 2);
  const svg = p => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="420" viewBox="0 0 1000 420">\n` +
    p.map((c, i) => `  <rect x="${i * 200}" width="200" height="420" fill="${c}"/>\n  <text x="${i * 200 + 20}" y="390" font-family="monospace" font-size="24" fill="${C.readableOn(c)}">${c}</text>`).join('\n') + '\n</svg>';
  function png(p) {
    const cv = document.createElement('canvas');
    cv.width = 2000; cv.height = 840;
    const x = cv.getContext('2d');
    p.forEach((c, i) => {
      x.fillStyle = c; x.fillRect(i * 400, 0, 400, 840);
      x.fillStyle = C.readableOn(c); x.font = '48px monospace'; x.fillText(c, i * 400 + 40, 780);
    });
    return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('PNG failed')), 'image/png'));
  }
  return { copy, download, hex, rgb, vars, json, svg, png };
})();
