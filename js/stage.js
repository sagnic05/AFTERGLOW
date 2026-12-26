/* Cinematic stage: preview modes, light and grain, reset and randomize. */
(() => {
  const A = AG.app, { state, $, $$, el } = A;
  const modes = ['cinematic', 'liquid', 'aurora', 'sunset', 'studio', 'minimal', 'atmospheric'];
  const title = m => m[0].toUpperCase() + m.slice(1);

  /* One small noise tile, generated once and reused everywhere. */
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d'), data = ctx.createImageData(128, 128);
  for (let i = 0; i < data.data.length; i += 4) { const v = Math.random() * 255; data.data.set([v, v, v, 255], i); }
  ctx.putImageData(data, 0, 0);
  document.documentElement.style.setProperty('--noise', `url(${cv.toDataURL()})`);

  function render() {
    if (!modes.includes(state.stage.mode)) state.stage.mode = 'cinematic';
    const stage = $('#stage');
    stage.dataset.mode = state.stage.mode;
    stage.style.setProperty('--light', state.stage.light / 100);
    stage.style.setProperty('--grain', state.stage.grain / 100);
    $('#stageName').textContent = title(state.stage.mode);
    $$('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === state.stage.mode));
    $$('[data-stage]').forEach(i => { i.value = state.stage[i.dataset.stage]; i.nextElementSibling.textContent = i.value; });
  }
  const update = () => { render(); A.persist(); };
  $('#modes').append(...modes.map(m => {
    const b = el('button', { className: 'mode', textContent: title(m), onclick: () => { state.stage.mode = m; update(); } });
    b.dataset.mode = m; return b;
  }));
  $$('[data-stage]').forEach(i => i.addEventListener('input', () => { state.stage[i.dataset.stage] = +i.value; update(); }));
  $('#resetStage').onclick = () => {
    Object.assign(state.stage, { mode: 'cinematic', light: 65, grain: 25 });
    Object.assign(state.gradient, { type: 'linear', angle: 120, speed: 4, stops: AG.gradients.fromPalette(state.palette) });
    state.link = true;
    AG.timeline?.stop();
    update(); A.renderGradient(); A.toast('Stage reset. Your palette is unchanged.');
  };
  $('#randomStage').onclick = () => {
    state.stage.mode = modes[(modes.indexOf(state.stage.mode) + 1 + Math.floor(Math.random() * (modes.length - 1))) % modes.length];
    state.gradient.angle = Math.floor(Math.random() * 361);
    update(); A.generate(); A.renderGradient();
  };
  A.stage = { modes, render: update };
  render();
})();
