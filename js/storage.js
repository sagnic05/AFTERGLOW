/* LocalStorage with safe fallbacks, plus validation for imported data. */
window.AG = window.AG || {};
AG.storage = (() => {
  const KEY = 'afterglow.';
  const damaged = [];
  /* Unreadable data is copied aside before anything can overwrite it. */
  const get = (k, fallback) => {
    let raw = null;
    try { raw = localStorage.getItem(KEY + k); return JSON.parse(raw) ?? fallback; }
    catch { if (raw) { damaged.push(k); try { localStorage.setItem(KEY + k + '.damaged-' + Date.now(), raw); } catch {} } return fallback; }
  };
  const set = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const validColors = c => Array.isArray(c) && c.length >= 3 && c.length <= 10 && c.every(AG.colors.isHex);
  const clean = p => p && validColors(p.colors)
    ? { id: id(), name: String(p.name || 'Untitled').slice(0, 60), colors: p.colors.map(c => c.toUpperCase()), created: Number(p.created) || Date.now() }
    : null;

  /* Accepts {palettes:[...]}, a bare array, or a single palette. */
  function parseImport(text) {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : Array.isArray(data.palettes) ? data.palettes : [data];
    return list.map(clean).filter(Boolean);
  }
  const collection = () => { const l = get('collection', []); return Array.isArray(l) ? l.filter(p => p && validColors(p.colors)) : []; };
  return { damaged, clean, get, set, id, validColors, parseImport, collection };
})();
