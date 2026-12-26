/* Lighting simulator: an SVG scene lit by a key, a fill and an ambient color. */
(() => {
  const A = AG.app, C = AG.colors, S = AG.storage, { $, $$, el } = A;
  const P = (primary, secondary, ambient, direction, intensity, softness, glow, haze) => ({ primary, secondary, ambient, direction, intensity, softness, glow, haze });
  const presets = {
    'Neon Noir': P('#FF2E88', '#21E6C1', '#0D0A18', 285, 90, 15, 80, 40),
    'Golden Hour': P('#FFB454', '#C45A6A', '#3A2230', 75, 80, 65, 55, 30),
    'Cyber Dusk': P('#7B5CFF', '#FF5E62', '#17103A', 320, 85, 35, 75, 35),
    'Moonlight': P('#B8CCFF', '#24406B', '#060B18', 35, 60, 55, 35, 45),
    'Studio Portrait': P('#FFF1E0', '#8FA6C8', '#2A2C33', 315, 75, 85, 15, 5),
    'Retro Cinema': P('#FFD27A', '#2F8F83', '#2B1A14', 340, 70, 40, 35, 50),
    'Arctic Blue': P('#E6FAFF', '#3BA7E0', '#12324D', 20, 80, 70, 45, 40),
    'Crimson Night': P('#FF2D3F', '#5A0F4E', '#12040A', 250, 85, 25, 65, 45),
    'Desert Heat': P('#FFDD99', '#E2622B', '#5C2E14', 100, 95, 20, 45, 55),
    'Aurora': P('#6EF2A6', '#8A6CFF', '#05202A', 10, 70, 80, 65, 55)
  };
  const valid = s => s && ['primary', 'secondary', 'ambient'].every(k => C.isHex(s[k])) && ['direction', 'intensity', 'softness', 'glow', 'haze'].every(k => Number.isFinite(s[k]));
  const base = { ...presets['Neon Noir'], distance: 70, fx: 690, fy: 330, subject: 'sphere' };
  const stored = S.get('lighting', null);
  let st = valid(stored) ? { ...base, ...stored } : { ...base };

  const polar = () => { const a = (st.direction - 90) * Math.PI / 180, d = st.distance / 100; return [400 + Math.cos(a) * 340 * d, 250 + Math.sin(a) * 210 * d]; };

  /* A self-contained SVG string: the same markup is shown on screen and exported. */
  function svg(width = 800, height = 500, markers = false) {
    const [kx, ky] = polar(), i = st.intensity / 100, soft = st.softness / 100, glow = st.glow / 100, haze = st.haze / 100;
    const dx = C.clamp((400 - kx) / 340, -1, 1), dy = C.clamp((250 - ky) / 210, -1, 1);
    const lit = (x, y) => `cx="${x}" cy="${y}"`;
    const hi = C.mix(st.primary, '#FFFFFF', .35), shadow = C.mix(st.ambient, '#000000', .55);
    const body = C.mix(st.ambient, st.primary, .18 + .55 * i);
    const subject = {
      sphere: '<circle cx="400" cy="262" r="112"/>',
      bust: '<path d="M400 120c46 0 74 36 74 88 0 36-14 66-36 82v24c64 10 110 42 122 96H240c12-54 58-86 122-96v-24c-22-16-36-46-36-82 0-52 28-88 74-88z"/>',
      columns: '<path d="M285 180h62v230h-62zM369 120h62v290h-62zM453 215h62v195h-62z"/>'
    }[st.subject] || '<circle cx="400" cy="262" r="112"/>';
    const marker = (id, x, y, color, label) => `<g class="light-handle" data-h="${id}" tabindex="0" role="button" aria-label="${label} light position" transform="translate(${x} ${y})"><circle r="17" fill="${color}" stroke="#fff" stroke-width="3"/><text y="5" text-anchor="middle" font-size="14" font-family="sans-serif" fill="${C.readableOn(color)}">${label[0]}</text></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="lk" gradientUnits="userSpaceOnUse" ${lit(kx, ky)} r="${260 + soft * 360}"><stop offset="0" stop-color="${st.primary}" stop-opacity="${i}"/><stop offset="${.15 + soft * .2}" stop-color="${st.primary}" stop-opacity="${i * .55}"/><stop offset="1" stop-color="${st.primary}" stop-opacity="0"/></radialGradient>
<radialGradient id="lf" gradientUnits="userSpaceOnUse" ${lit(st.fx, st.fy)} r="420"><stop offset="0" stop-color="${st.secondary}" stop-opacity="${.3 + i * .5}"/><stop offset="1" stop-color="${st.secondary}" stop-opacity="0"/></radialGradient>
<radialGradient id="ls" cx="${.5 - dx * .34}" cy="${.45 - dy * .34}" r="${.55 + soft * .35}"><stop offset="0" stop-color="${C.mix(body, hi, i)}"/><stop offset="${.3 + soft * .2}" stop-color="${body}"/><stop offset="1" stop-color="${shadow}"/></radialGradient>
<linearGradient id="lr" x1="${st.fx > 400 ? 1 : 0}" x2="${st.fx > 400 ? 0 : 1}"><stop offset="0" stop-color="${st.secondary}" stop-opacity="${.35 + i * .45}"/><stop offset=".42" stop-color="${st.secondary}" stop-opacity="0"/></linearGradient>
<linearGradient id="lh" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="${st.ambient}" stop-opacity="0"/><stop offset="1" stop-color="${C.mix(st.ambient, st.secondary, .5)}"/></linearGradient>
<filter id="bs" x="-80%" y="-200%" width="260%" height="500%"><feGaussianBlur stdDeviation="${3 + soft * 28}"/></filter>
<filter id="bg" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="30"/></filter>
</defs>
<rect width="800" height="500" fill="${st.ambient}"/>
<rect width="800" height="500" fill="url(#lk)"/><rect width="800" height="500" fill="url(#lf)"/>
<rect y="390" width="800" height="110" fill="#000" opacity=".35"/>
<ellipse cx="${400 + dx * 170}" cy="410" rx="${120 + Math.abs(dx) * 90}" ry="${18 + soft * 10}" fill="#000" opacity="${.75 - soft * .35}" filter="url(#bs)"/>
<g fill="${st.primary}" opacity="${glow * .85}" filter="url(#bg)" transform="translate(${-dx * 14} ${-dy * 14})">${subject}</g>
<g fill="url(#ls)">${subject}</g><g fill="url(#lr)">${subject}</g>
<rect width="800" height="500" fill="url(#lh)" opacity="${haze * .8}"/>
${markers ? marker('key', kx, ky, st.primary, 'Key') + marker('fill', st.fx, st.fy, st.secondary, 'Fill') : ''}
</svg>`;
  }

  let queued = false;
  function render() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const focused = document.activeElement?.dataset?.h;
      $('#lightStage').innerHTML = svg('100%', '100%', true);
      if (focused) $(`#lightStage [data-h="${focused}"]`).focus({ preventScroll: true });
      sync();
    });
  }
  function sync() {
    $$('[data-light]').forEach(i => {
      const v = st[i.dataset.light];
      i.value = i.type === 'color' ? v.toLowerCase() : v;
      if (i.type === 'range') i.nextElementSibling.textContent = v;
    });
    $$('#lightPresets button').forEach(b => b.setAttribute('aria-pressed', ['primary', 'secondary', 'ambient', 'direction', 'intensity', 'softness', 'glow', 'haze'].every(k => presets[b.textContent][k] === st[k])));
  }
  const commit = () => { render(); A.write('lighting', st); };
  function place(which, x, y) {
    x = C.clamp(x, 20, 780); y = C.clamp(y, 20, 480);
    if (which === 'fill') { st.fx = Math.round(x); st.fy = Math.round(y); }
    else {
      const nx = (x - 400) / 340, ny = (y - 250) / 210;
      st.direction = Math.round((Math.atan2(ny, nx) * 180 / Math.PI + 450) % 360);
      st.distance = Math.round(C.clamp(Math.hypot(nx, ny) * 100, 10, 110));
    }
    commit();
  }
  /* Events live on the container because the SVG is redrawn. */
  const box = $('#lightStage');
  let dragging = null;
  const point = e => { const s = box.querySelector('svg'), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [p.x, p.y]; };
  box.addEventListener('pointerdown', e => { const h = e.target.closest('[data-h]'); if (!h) return; e.preventDefault(); dragging = h.dataset.h; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (dragging) place(dragging, ...point(e)); });
  box.addEventListener('pointerup', () => dragging = null);
  box.addEventListener('pointercancel', () => dragging = null);
  box.addEventListener('keydown', e => {
    const h = e.target.closest('[data-h]')?.dataset.h, d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (!h || !d) return;
    e.preventDefault();
    const [x, y] = h === 'key' ? polar() : [st.fx, st.fy];
    place(h, x + d[0], y + d[1]);
  });
  $('#lightPresets').append(...Object.keys(presets).map(n => el('button', { className: 'chip', textContent: n, onclick: () => { Object.assign(st, presets[n], { distance: 70 }); commit(); } })));
  $$('[data-light]').forEach(i => i.addEventListener('input', () => {
    st[i.dataset.light] = i.type === 'range' ? +i.value : i.type === 'color' ? i.value.toUpperCase() : i.value;
    commit();
  }));
  $('#lightToPalette').onclick = () => {
    A.setPalette([C.mix(st.ambient, '#000000', .5), st.ambient, st.secondary, st.primary, C.mix(st.primary, '#FFFFFF', .6)], { keepLocks: false });
    A.toast('Lighting colors are now your palette');
  };
  AG.lighting = {
    svg, presets, valid,
    get state() { return { ...st }; },
    set(next) { if (valid({ ...st, ...next })) { st = { ...st, ...next }; commit(); } }
  };
  render();
})();
