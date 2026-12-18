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

  // ---- the orrery: a tilted, layered system anchored right of the wordmark ----
  // back layer: far half of every ring, the sun, far planets (sits behind the title)
  // front layer: near half of every ring, near planets (difference-blended over the title)
  (function orrery() {
    const back = document.getElementById('orrery-back'), front = document.getElementById('orrery-front');
    const wordmark = document.querySelector('.wordmark');
    if (!back || !front || !wordmark) return;
    const LH = 15, TILT = 0.34, RAMP = '.:-=+*#%@';
    const LIGHT = (() => { const l = [-0.5, -0.6, 0.62], m = Math.hypot(...l); return l.map(v => v / m); })();
    let cw, W, H, sx, sy, rings, sunR, t = 0;

    function charWidth() {
      const s = document.createElement('span');
      s.textContent = '0000000000';
      s.style.cssText = 'position:absolute;visibility:hidden;font:inherit';
      back.appendChild(s);
      const w = s.getBoundingClientRect().width / 10;
      s.remove();
      return w || 8.4;
    }
    function layout() {
      cw = charWidth();
      const box = back.getBoundingClientRect(), wm = wordmark.getBoundingClientRect();
      W = Math.ceil(box.width / cw); H = Math.ceil(box.height / LH);
      // the sun sits under the end of the wordmark; the outer ring reaches past its first letter
      sx = wm.left - box.left + wm.width * 0.86;
      sy = wm.top - box.top + wm.height * 0.48;
      const outer = sx - (wm.left - box.left) + cw * 6;
      sunR = Math.max(40, outer * 0.21);
      const fr = [0.36, 0.52, 0.68, 0.84, 1.0];
      rings = fr.map((f, i) => ({
        rx: outer * f, ry: outer * f * TILT,
        ph: i * 2.1, sp: 0.16 / Math.pow(i + 1, 0.9),
        body: i === 2 ? 'sphere' : (i % 2 ? '●' : 'o')
      }));
    }
    const grid = () => Array.from({ length: H }, () => Array(W).fill(' '));
    function put(g, x, y, ch, soft) {
      const c = Math.floor(x / cw), r = Math.floor(y / LH);
      if (r < 0 || r >= H || c < 0 || c >= W) return;
      if (soft && g[r][c] !== ' ') return;
      g[r][c] = ch;
    }
    function sphere(g, x0, y0, R, clear) {
      const c0 = Math.floor((x0 - R) / cw), c1 = Math.ceil((x0 + R) / cw);
      const r0 = Math.floor((y0 - R) / LH), r1 = Math.ceil((y0 + R) / LH);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (r < 0 || r >= H || c < 0 || c >= W) continue;
        const dx = ((c + 0.5) * cw - x0) / R, dy = ((r + 0.5) * LH - y0) / R, d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const dz = Math.sqrt(1 - d2);
        const lit = Math.max(0, dx * LIGHT[0] + dy * LIGHT[1] + dz * LIGHT[2]);
        g[r][c] = RAMP[Math.min(RAMP.length - 1, Math.round((1 - lit) * (RAMP.length - 1)))];
        if (clear) clear[r][c] = ' ';
      }
    }
    function draw() {
      const B = grid(), F = grid();
      // rings: far half to the back layer, near half to the front
      rings.forEach(rg => {
        const n = Math.max(24, Math.round(2 * Math.PI * rg.rx / (cw * 3.6)));
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2, near = Math.sin(a) > 0;
          put(near ? F : B, sx + rg.rx * Math.cos(a), sy + rg.ry * Math.sin(a), '·', true);
        }
      });
      // the sun hides the far rings behind it
      sphere(B, sx, sy, sunR);
      // planets
      rings.forEach(rg => {
        const a = rg.ph + t * rg.sp, near = Math.sin(a) > 0;
        const x = sx + rg.rx * Math.cos(a), y = sy + rg.ry * Math.sin(a);
        if (rg.body === 'sphere') {
          const R = Math.max(14, sunR * 0.22) * (near ? 1.15 : 0.85);   // nearer reads bigger
          if (near) sphere(F, x, y, R); else sphere(B, x, y, R);
        } else {
          put(near ? F : B, x, y, near ? '●' : 'o');
        }
      });
      back.textContent = B.map(r => r.join('')).join('\n');
      front.textContent = F.map(r => r.join('')).join('\n');
      t++;
    }
    layout(); draw();
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); draw(); }, 120); });
    if (document.fonts) document.fonts.ready.then(() => { layout(); draw(); });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(draw, 400);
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
