// ORRERY/UI — the docs (daytime) layer.
(function () {
  const C = ORRERY.components;
  const store = ORRERY.store;
  const list = document.getElementById('components');
  const toc = document.getElementById('toc-list');
  let launching = false;

  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const found = () => store.get('found', {});
  const redact = s => s.replace(/[^ ]/g, '·');

  // ---- live examples ----
  const examples = {
    button: () => `<button class="ds-btn" data-act>[ START ]</button>
                   <button class="ds-btn" disabled>[ START ]</button>`,
    toggle: () => `<button class="ds-toggle" role="switch" aria-checked="false" data-act>[○····] off</button>`,
    checkbox: () => ['Vega', 'Deneb', 'Altair'].map(s =>
      `<button class="ds-opt" role="checkbox" aria-checked="false" data-act>[ ] ${s}</button>`).join(''),
    radio: () => ['Clear', 'Red', 'OIII'].map((s, i) =>
      `<button class="ds-opt" role="radio" aria-checked="${i === 0}" data-act data-label="${s}">${i === 0 ? '(•)' : '( )'} ${s}</button>`).join(''),
    slider: () => `<input class="ds-range" type="range" min="0" max="11" value="3" data-act aria-label="focus"><span class="out">03/12</span>`,
    input: () => `<span class="ds-input-wrap">&gt; <input class="ds-input" placeholder="UNNAMED" maxlength="10" data-act aria-label="name"></span>`,
    select: () => `<button class="ds-select" aria-haspopup="listbox" data-act>[ MESSIER ▾ ]</button>`,
    tooltip: () => `<span>Constellation: <span class="ds-tip" tabindex="0" data-tip="α Lyrae · Vega" data-act>Lyra</span></span>`,
    modal: () => `<button class="ds-btn" data-act>[ open dialog ]</button>`,
    progress: () => `<span class="ds-progress" data-act role="progressbar" aria-valuenow="40">[########············]  40%</span>`
  };

  // small local reactions before the page turns over
  const react = {
    toggle(el) { const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); el.textContent = on ? '[····●] on' : '[○····] off'; },
    checkbox(el) { const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); el.textContent = (on ? '[x] ' : '[ ] ') + el.textContent.slice(4); },
    radio(el) {
      el.parentNode.querySelectorAll('[role=radio]').forEach(r => { r.setAttribute('aria-checked', r === el); r.textContent = (r === el ? '(•) ' : '( ) ') + r.dataset.label; });
    },
    select(el) { el.textContent = '[ MESSIER ▴ ]'; }
  };

  function section(c) {
    const f = found()[c.id];
    return `
    <section id="c-${c.id}" class="comp">
      <div class="sec-label"><span>${c.n} / 10 · component</span><span>${esc(c.name)}</span></div>
      <div class="comp-grid">
        <div class="comp-meta">
          <div class="comp-num">${c.n}</div>
          <h2>${esc(c.name)}</h2>
          <p class="job">${esc(c.job)}</p>
          <table class="spec"><tr><th>property</th><th>value</th></tr>
            ${c.specs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}
          </table>
          <p class="note ${f ? 'found' : ''}"><span class="note-text">${esc(f ? c.note : redact(c.note))}</span>${f ? `<span class="where">recovered in ${esc(c.where)}</span>` : ''}</p>
        </div>
        <div class="comp-body">
          <div class="example" data-id="${c.id}">${examples[c.id]()}</div>
          <div class="states">${c.states.map(([g, l]) => `<div><code>${esc(g)}</code><small>${esc(l)}</small></div>`).join('')}</div>
        </div>
      </div>
    </section>`;
  }

  const tile = c => `
    <a class="tile" href="#c-${c.id}">
      <span class="tile-top"><span>${c.n}</span><span class="dg" data-dg="${c.id}"></span></span>
      <span class="tile-glyph">${esc(c.states[0][0])}</span>
      <span><span class="tile-name">${esc(c.name)}</span><br><span class="tile-job">${esc(c.job)}</span></span>
    </a>`;

  list.innerHTML = C.map(section).join('');
  document.getElementById('tiles').innerHTML = C.map(tile).join('');
  toc.innerHTML = C.map(c => `<a href="#c-${c.id}" data-spy="c-${c.id}"><i></i>${c.n} ${esc(c.name)}<span class="dg" data-dg="${c.id}"></span></a>`).join('');

  // ---- where am I: mark the section in view ----
  const spyLinks = [...document.querySelectorAll('#toc [data-spy]')];
  const spyTargets = spyLinks.map(a => document.getElementById(a.dataset.spy)).filter(Boolean);
  function spy() {
    const y = innerHeight * 0.35;
    let cur = spyTargets[0];
    for (const t of spyTargets) if (t.getBoundingClientRect().top <= y) cur = t;
    spyLinks.forEach(a => a.classList.toggle('active', a.dataset.spy === cur.id));
  }
  addEventListener('scroll', spy, { passive: true });
  spy();

  // ---- launching into the world ----
  function launch(id, x, y, delay) {
    if (launching) return;
    launching = true;
    setTimeout(() => { ORRERY.enter(id, x, y); launching = false; }, delay);
  }

  list.querySelectorAll('.example').forEach(box => {
    const id = box.dataset.id;
    box.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      if (react[id]) react[id](el);
      launch(id, e.clientX, e.clientY, id === 'input' ? 700 : 380);
    });
    if (id === 'slider') {
      const r = box.querySelector('input'), out = box.querySelector('.out');
      r.addEventListener('input', () => { out.textContent = String(+r.value + 1).padStart(2, '0') + '/12'; });
    }
    if (id === 'input') {
      box.querySelector('input').addEventListener('keydown', e => {
        if (e.key === 'Enter') { const rc = e.target.getBoundingClientRect(); launch(id, rc.left, rc.top, 100); }
      });
    }
  });

  // the progress bar quietly runs, as if waiting for something
  (function loopProgress() {
    const el = list.querySelector('.ds-progress');
    let v = 8;
    setInterval(() => {
      v = (v + 1) % 21;
      el.textContent = '[' + '#'.repeat(v) + '·'.repeat(20 - v) + ']  ' + String(v * 5).padStart(3, ' ') + '%';
      el.setAttribute('aria-valuenow', v * 5);
    }, 600);
  })();

  // ---- the orrery behind the wordmark: sized to fill the hero ----
  (function orrery() {
    const el = document.getElementById('orrery');
    if (!el) return;
    const LH = 15;                      // line height in px (matches CSS)
    const GLYPHS = ['o', '●', 'o', '*', 'O', '◦', '●'];
    let W, H, cx, cy, xf, radii, planets, t = 0;

    function charWidth() {
      const s = document.createElement('span');
      s.textContent = '0000000000';
      s.style.cssText = 'position:absolute;visibility:hidden;font:inherit';
      el.appendChild(s);
      const w = s.getBoundingClientRect().width / 10;
      s.remove();
      return w || 8.4;
    }
    function layout() {
      const cw = charWidth(), box = el.getBoundingClientRect();
      W = Math.max(20, Math.floor(box.width / cw));
      H = Math.max(10, Math.floor(box.height / LH));
      // center on the wordmark, not the box
      const wm = document.querySelector('.wordmark').getBoundingClientRect();
      cx = Math.round(((wm.left + wm.right) / 2 - box.left) / cw);
      cy = Math.round(((wm.top + wm.bottom) / 2 - box.top) / LH);
      xf = LH / cw;                     // stretch x so orbits read as circles
      // size by width; outer orbits are allowed to run off the top and bottom
      const rmax = Math.min((Math.min(cx, W - cx) - 1) / xf, H * 0.95);
      const n = rmax > 14 ? 7 : 5;
      radii = Array.from({ length: n }, (_, i) => rmax * (0.16 + 0.84 * i / (n - 1)));
      planets = radii.map((r, i) => ({ ch: GLYPHS[i % GLYPHS.length], ph: i * 1.7, sp: 0.6 / Math.pow(i + 1, 1.1) }));
    }
    function plot(g, x, y, ch, soft) {
      x = Math.round(x); y = Math.round(y);
      if (y < 0 || y >= H || x < 0 || x >= W) return;
      if (soft && g[y][x] !== ' ') return;
      g[y][x] = ch;
    }
    function draw() {
      const g = Array.from({ length: H }, () => Array(W).fill(' '));
      radii.forEach(r => {
        const n = Math.max(10, Math.round(Math.PI * r * 1.3));
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2;
          plot(g, cx + r * xf * Math.cos(a), cy + r * Math.sin(a), '·', true);
        }
      });
      plot(g, cx, cy, '@');
      planets.forEach((p, i) => {
        const a = p.ph + t * p.sp, r = radii[i];
        const x = cx + r * xf * Math.cos(a), y = cy + r * Math.sin(a);
        plot(g, x, y, p.ch);
        if (i === 3) plot(g, x + 2.2 * xf * Math.cos(t * 1.3), y + 2.2 * Math.sin(t * 1.3), '·'); // a moon
      });
      el.textContent = g.map(row => row.join('')).join('\n');
      t++;
    }
    layout(); draw();
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); draw(); }, 120); });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(draw, 500);
  })();

  // ---- counter + corner star ----
  function updateCount() {
    const f = found(), n = Object.keys(f).length;
    document.getElementById('count').textContent = `† ${n}/10 notes`;
    document.querySelectorAll('#tiles [data-dg]').forEach(el => el.classList.toggle('on', !!f[el.dataset.dg]));
    document.querySelectorAll('#toc [data-dg]').forEach(el => { el.textContent = f[el.dataset.dg] ? '†' : ''; });
    document.getElementById('corner').classList.toggle('awake', n > 0);
  }
  ORRERY.updateCount = updateCount;
  updateCount();

  // ---- coming back from the world ----
  ORRERY.onReturn = function (id) {
    updateCount();
    if (!id) return;
    // notes found elsewhere on this trip appear quietly
    const f = found();
    ORRERY.components.forEach(k => {
      if (k.id === id || !f[k.id]) return;
      const n = document.querySelector('#c-' + k.id + ' .note');
      if (n && !n.classList.contains('found')) {
        n.classList.add('found');
        n.querySelector('.note-text').textContent = k.note;
        n.insertAdjacentHTML('beforeend', `<span class="where">recovered in ${esc(k.where)}</span>`);
      }
    });
    const sec = document.getElementById('c-' + id);
    if (!sec) return;
    sec.scrollIntoView({ block: 'center', behavior: 'instant' });
    const c = ORRERY.byId[id];
    const note = sec.querySelector('.note');
    if (note.classList.contains('found')) return;
    const text = note.querySelector('.note-text');
    note.classList.add('found');
    // type the note in over its redaction
    let i = 0;
    setTimeout(function type() {
      i++;
      text.textContent = c.note.slice(0, i) + redact(c.note.slice(i));
      if (i < c.note.length) setTimeout(type, 28);
      else note.insertAdjacentHTML('beforeend', `<span class="where">recovered in ${esc(c.where)}</span>`);
    }, 800);
  };
})();
