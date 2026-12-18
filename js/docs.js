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

  const draw = ORRERY.draw;

  const INST = ORRERY.instrument;
  const byAny = id => id === 'instrument' ? INST : ORRERY.byId[id];
  function section(c) {
    // the instrument's note unlocks once you've looked through it; the ten unlock as their notes are recovered
    const f = c === INST ? store.get('scopeUsed', false) : found()[c.id];
    return `
    <section id="c-${c.id}" class="comp">
      <div class="sec-label"><span>${c === INST ? '11 · composite' : c.n + ' / 10 · component'}</span><span>${esc(c.object)}</span></div>
      <div class="comp-grid">
        <div class="comp-meta">
          <div class="comp-num">${c.n}</div>
          <h2>${esc(c.name)}</h2>
          <p class="obj-name">${esc(c.object)}</p>
          <p class="job">${esc(c.job)}</p>
          <table class="spec"><tr><th>property</th><th>value</th></tr>
            ${c.specs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}
          </table>
          <p class="note ${f ? 'found' : ''}"><span class="note-text">${esc(f ? c.note : redact(c.note))}</span>${f ? `<span class="where">recovered in ${esc(c.where)}</span>` : ''}</p>
        </div>
        <div class="comp-body">
          <div class="example" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.object)}: use it">${draw[c.id](c.rest)}</div>
          <div class="states">${c.states.map(([k, l]) => `<div><span class="state-art">${draw[c.id](k)}</span><small>${esc(l)}</small></div>`).join('')}</div>
        </div>
      </div>
    </section>`;
  }

  const tile = c => `
    <a class="tile" href="#c-${c.id}">
      <span class="tile-top"><span>${c.n}</span><span class="dg" data-dg="${c.id}"></span></span>
      <span class="tile-art">${draw[c.id](c.rest)}</span>
      <span class="tile-name">${esc(c.name)}</span>
    </a>`;

  list.innerHTML = C.map(section).join('') + section(INST).replace('class="comp"', 'class="comp comp-composite"');
  document.getElementById('tiles').innerHTML = C.map(tile).join('');
  toc.innerHTML = C.map(c => `<a href="#c-${c.id}" data-spy="c-${c.id}"><i></i>${c.n} ${esc(c.name)}<span class="dg" data-dg="${c.id}"></span></a>`).join('')
    + `<a href="#c-instrument" data-spy="c-instrument" class="toc-composite"><i></i>11 Instrument<span class="dg"></span></a>`;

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

  // ---- using a live object: it reacts, then the page turns over into the world ----
  function launch(id, x, y, delay) {
    if (launching) return;
    launching = true;
    setTimeout(() => { ORRERY.enter(id, x, y); launching = false; }, delay);
  }

  list.querySelectorAll('.example').forEach(box => {
    const c = byAny(box.dataset.id);
    // mechanical parts (marked data-m) move smoothly to the new state; everything else crossfades
    const show = k => {
      const tmp = document.createElement('div');
      tmp.innerHTML = draw[c.id](k);
      const oldM = [...box.querySelectorAll('[data-m]')], newM = [...tmp.querySelectorAll('[data-m]')];
      if (oldM.length && oldM.length === newM.length) {
        oldM.forEach((o, i) => o.setAttribute('style', newM[i].getAttribute('style') || ''));
        const oc = box.querySelector('.cap'), nc = tmp.querySelector('.cap');
        if (oc && nc) oc.textContent = nc.textContent;
        return;
      }
      box.innerHTML = tmp.innerHTML;
      box.firstElementChild.classList.add('fade-in');
    };
    // hover shows the object's hover state where it has one
    const hoverKey = c.states.find(([k]) => k === 'hover') ? 'hover' : (c.id === 'tooltip' ? 'shown' : null);
    if (hoverKey) {
      box.addEventListener('pointerenter', () => { if (!launching) show(hoverKey); });
      box.addEventListener('pointerleave', () => { if (!launching) show(c.rest); });
    }
    function use(x, y) {
      if (c === INST) {                 // the instrument has no daylight action: it just takes you to where it lives
        if (launching) return;
        launching = true;
        setTimeout(() => { ORRERY.enterRoom('dome', x, y); launching = false; }, 300);
        return;
      }
      show(c.act); launch(c.id, x, y, 520);
    }
    box.addEventListener('click', e => use(e.clientX, e.clientY));
    box.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const r = box.getBoundingClientRect(); use(r.left + r.width / 2, r.top + r.height / 2);
    });
  });

  // ---- the orrery: a tilted, layered system anchored right of the wordmark ----
  // static ASCII (rings + sun) lives on the character grid; planets glide on their own layers.
  // back layers sit behind the title; front layers are difference-blended over it.
  (function orrery() {
    const back = document.getElementById('orrery-back'), front = document.getElementById('orrery-front');
    const pBack = document.getElementById('planets-back'), pFront = document.getElementById('planets-front');
    const wordmark = document.querySelector('.wordmark');
    if (!back || !front || !wordmark || !pBack || !pFront) return;
    const LH = 15, TILT = 0.34, RAMP = '.:-=+*#%@';
    const LIGHT = (() => { const l = [-0.5, -0.6, 0.62], m = Math.hypot(...l); return l.map(v => v / m); })();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cw, W, H, sx, sy, rings = [], sunR;

    function charWidth() {
      const s = document.createElement('span');
      s.textContent = '0000000000';
      s.style.cssText = 'position:absolute;visibility:hidden;font:inherit';
      back.appendChild(s);
      const w = s.getBoundingClientRect().width / 10;
      s.remove();
      return w || 8.4;
    }
    const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill(' '));
    function put(g, x, y, ch, soft) {
      const c = Math.floor(x / cw), r = Math.floor(y / LH);
      if (r < 0 || r >= g.length || c < 0 || c >= g[0].length) return;
      if (soft && g[r][c] !== ' ') return;
      g[r][c] = ch;
    }
    // shade a sphere of radius R centered at (x0, y0) into grid g
    function sphere(g, x0, y0, R) {
      const c0 = Math.floor((x0 - R) / cw), c1 = Math.ceil((x0 + R) / cw);
      const r0 = Math.floor((y0 - R) / LH), r1 = Math.ceil((y0 + R) / LH);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (r < 0 || r >= g.length || c < 0 || c >= g[0].length) continue;
        const dx = ((c + 0.5) * cw - x0) / R, dy = ((r + 0.5) * LH - y0) / R, d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const dz = Math.sqrt(1 - d2);
        const lit = Math.max(0, dx * LIGHT[0] + dy * LIGHT[1] + dz * LIGHT[2]);
        g[r][c] = RAMP[Math.min(RAMP.length - 1, Math.round((1 - lit) * (RAMP.length - 1)))];
      }
    }

    function layout() {
      cw = charWidth();
      const box = back.getBoundingClientRect(), wm = wordmark.getBoundingClientRect();
      W = Math.ceil(box.width / cw); H = Math.ceil(box.height / LH);
      sx = wm.left - box.left + wm.width * 0.86;
      sy = wm.top - box.top + wm.height * 0.48;
      const outer = sx - (wm.left - box.left) + cw * 6;
      sunR = Math.max(40, outer * 0.21);
      const fr = [0.36, 0.52, 0.68, 0.84, 1.0];
      const prev = rings;
      rings = fr.map((f, i) => ({
        rx: outer * f, ry: outer * f * TILT,
        ph: i * 2.1, sp: 0.4 / Math.pow(i + 1, 0.9),          // radians per second
        kind: i === 2 ? 'sphere' : 'dot',
        el: prev[i] ? prev[i].el : null
      }));

      // static layers: far half of rings + sun behind, near half in front
      const B = grid(W, H), F = grid(W, H);
      rings.forEach(rg => {
        const n = Math.max(24, Math.round(2 * Math.PI * rg.rx / (cw * 3.6)));
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2;
          put(Math.sin(a) > 0 ? F : B, sx + rg.rx * Math.cos(a), sy + rg.ry * Math.sin(a), '·', true);
        }
      });
      sphere(B, sx, sy, sunR);
      back.textContent = B.map(r => r.join('')).join('\n');
      front.textContent = F.map(r => r.join('')).join('\n');

      // planet elements
      rings.forEach(rg => {
        if (!rg.el) { rg.el = document.createElement('span'); rg.el.className = 'pl'; }
        if (rg.kind === 'sphere') {
          const R = Math.max(14, sunR * 0.22);
          const cols = Math.ceil(2 * R / cw) + 2, rows = Math.ceil(2 * R / LH) + 2;
          const g = grid(cols, rows);
          sphere(g, cols * cw / 2, rows * LH / 2, R);
          rg.el.textContent = g.map(r => r.join('')).join('\n');
          rg.w = cols * cw; rg.h = rows * LH;
        } else {
          rg.w = cw; rg.h = LH;
        }
      });
    }

    function frame(ts) {
      const t = ts / 1000;
      rings.forEach(rg => {
        const a = rg.ph + t * rg.sp, s = Math.sin(a), near = s > 0;
        const x = sx + rg.rx * Math.cos(a), y = sy + rg.ry * s;
        const host = near ? pFront : pBack;
        if (rg.el.parentNode !== host) host.appendChild(rg.el);
        if (rg.kind === 'sphere') {
          const k = 0.8 + 0.35 * (s + 1) / 2;                 // nearer reads bigger, continuously
          rg.el.style.transform = `translate(${(x - rg.w / 2).toFixed(2)}px, ${(y - rg.h / 2).toFixed(2)}px) scale(${k.toFixed(3)})`;
        } else {
          const ch = near ? '●' : 'o';
          if (rg.el.textContent !== ch) rg.el.textContent = ch;
          rg.el.style.transform = `translate(${(x - rg.w / 2).toFixed(2)}px, ${(y - rg.h / 2).toFixed(2)}px)`;
        }
      });
      if (!still) requestAnimationFrame(frame);
    }

    layout();
    requestAnimationFrame(frame);
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
    if (document.fonts) document.fonts.ready.then(layout);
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
    // put every live object back at rest
    list.querySelectorAll('.example').forEach(b => { b.innerHTML = draw[b.dataset.id](byAny(b.dataset.id).rest); });
    // the instrument's note, once you've looked through it
    const inote = document.querySelector('#c-instrument .note');
    if (inote && store.get('scopeUsed', false) && !inote.classList.contains('found')) {
      inote.classList.add('found');
      inote.querySelector('.note-text').textContent = INST.note;
      inote.insertAdjacentHTML('beforeend', `<span class="where">recovered in ${esc(INST.where)}</span>`);
    }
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
