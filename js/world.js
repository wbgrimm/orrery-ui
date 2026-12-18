// ASTRAL/UI — the Observatory (night) layer.
(function () {
  const store = ORRERY.store;
  const byId = ORRERY.byId;

  const world = document.getElementById('world');
  const svg = world.querySelector('svg');
  const titleEl = document.getElementById('roomTitle');
  const statusEl = document.getElementById('status');
  const wcount = document.getElementById('wcount');
  const tw = document.getElementById('tw');

  // ---------- state ----------
  const S = {
    power: false,          // resets each visit so the generator puzzle stays live
    lastUsed: null,        // where daylight returns you
    view: { x: 0, y: 0 },  // where the telescope is pointed (the dome eyepiece previews it)
    nebulaSeen: false,     // seeing NGC 6826 through OIII lets its pin go all the way in
    found: store.get('found', {}),
    shutter: false, filter: 0, focus: 2,
    path: [],              // ceiling-chart pins, in the order placed: they trace the constellation
    paper: false,          // the typewriter only has paper once the constellation is complete
    poster: store.get('poster', null),   // { name, pts } — the constellation hung on the library wall
    catalog: 'SUMMER',     // which region of sky the ceiling chart shows (the card catalog's selection)
    keyTrap: null,
    room: null
  };
  ORRERY.state = S;

  // ---------- helpers ----------
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const T = (x, y, s, a = '') => `<text x="${x}" y="${y}" ${a}>${esc(s)}</text>`;
  const hit = (x, y, w, h) => `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const nav = (go, label, inner, box) =>
    `<g class="hot nav obj" data-go="${go}" data-label="${label}">${hit(...box)}${inner}</g>`;
  const $ = sel => svg.querySelector(sel);
  const $$ = sel => svg.querySelectorAll(sel);

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function starsIn(x, y, w, h, n, seed, cls = '', g = ['.', '·', '.', '·', '+', '.', '·']) {
    const r = rng(seed);
    let s = '';
    for (let i = 0; i < n; i++) {
      s += T((x + r() * w).toFixed(1), (y + 10 + r() * (h - 12)).toFixed(1), g[Math.floor(r() * g.length)], `class="${cls}"`);
    }
    return s;
  }
  function svgPoint(e) {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }

  // timers + listeners scoped to the current room
  let timers = [], cleanups = [];
  const after = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); };
  function clearRoom() {
    timers.forEach(clearTimeout); timers = [];
    cleanups.forEach(f => f()); cleanups = [];
    S.keyTrap = null; S.trap = null;
    const sc = document.getElementById('scope'); if (sc) sc.remove();
    tw.blur();
  }

  // ---------- status line ----------
  let msg = '', msgTimer = null, hoverLabel = '';
  // the status block stacks three lines: title (the component), flavor (what happened), rule (how the component works)
  const stTitle = statusEl.querySelector('.st-title'), stFlavor = statusEl.querySelector('.st-flavor'), stRule = statusEl.querySelector('.st-rule');
  function renderStatus() { stFlavor.textContent = msg || (hoverLabel ? '› ' + hoverLabel : ''); }
  // every message stays up at least MIN_READ before the next one replaces it.
  // messages that arrive sooner wait in a short queue (oldest dropped if it grows past 3).
  const MIN_READ = 4000;
  let shownAt = 0, queue = [], queueTimer = null, soft = false;
  function showMsg(m, ms, isSoft = false) {
    msg = m; shownAt = Date.now(); soft = isSoft; renderStatus();
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { msg = ''; renderStatus(); }, Math.max(ms, MIN_READ));
  }
  function pump() {
    queueTimer = null;
    if (!queue.length) return;
    // ambient lines (room arrivals) are soft: a response to what you did replaces them at once
    const wait = msg && !soft ? MIN_READ - (Date.now() - shownAt) : 0;
    if (wait > 0) { queueTimer = setTimeout(pump, wait); return; }
    const [m, ms] = queue.shift();
    showMsg(m, ms);
    if (queue.length) queueTimer = setTimeout(pump, MIN_READ);
  }
  function say(m, ms = 4000) {
    if (!m) return;
    const last = queue.length ? queue[queue.length - 1][0] : msg;
    if (m === last) return;                       // no repeats back to back
    queue.push([m, ms]);
    if (queue.length > 3) queue.splice(0, queue.length - 3);
    if (!queueTimer) pump();
  }
  // a new room starts fresh: its line shows at once and anything stale is dropped
  function sayNow(m, ms = 4000) {
    queue = []; clearTimeout(queueTimer); queueTimer = null;
    showMsg(m, ms, true);
  }
  svg.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-label]');
    hoverLabel = t ? t.dataset.label : ''; renderStatus();
  });
  svg.addEventListener('pointerleave', () => { hoverLabel = ''; renderStatus(); });

  function updateCount() {
    const n = Object.keys(S.found).length;
    wcount.textContent = `† ${n}/10` + (S.lastUsed ? `  ·  daylight → ${byId[S.lastUsed].name.toLowerCase()}` : '');
    if (ORRERY.updateCount) ORRERY.updateCount();
  }

  // ---------- patterns (the only grays) ----------
  const DEFS = `<defs>
    <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="1.3" height="1.3" fill="#fff" stroke="none"/></pattern>
    <pattern id="dots2" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#fff" stroke="none"/></pattern>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke="#fff" stroke-width=".8"/></pattern>
    <pattern id="cross" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0 M0 0 L6 6" stroke="#fff" stroke-width=".7"/></pattern>
  </defs>`;

  // ---------- naming the component: plain words for people new to UI ----------
  let labelTimer = null;
  function nameIt(title, rule, ms = 4500) {
    stTitle.textContent = title;
    stRule.textContent = rule;
    statusEl.classList.add('named');
    clearTimeout(labelTimer);
    labelTimer = setTimeout(() => statusEl.classList.remove('named'), ms);
  }
  function identify(id, note) {
    const c = byId[id];
    nameIt(c.name.toUpperCase(), c.job.replace(/\.$/, '').toLowerCase() + (note ? ' · ' + note : ''));
  }

  // ---------- using an object recovers its note on the spot ----------
  function recover(id, x, y) {
    const c = byId[id];
    S.lastUsed = id;
    const fresh = !S.found[id];
    if (fresh) { S.found[id] = true; store.set('found', S.found); }
    updateCount();
    after(() => say(fresh
      ? `† note recovered: ${c.name.toLowerCase()}. keep exploring, or return to daylight to read it.`
      : `† ${c.name.toLowerCase()} · note already recovered.`, 5200), 350);
  }

  // =====================================================================
  //  THE TELESCOPE VIEW
  //  a composite instrument: the filter wheel (radio group) + focus knob (slider)
  //  chrome is drawn in the seated filter's color; the sky is plain white on black.
  // =====================================================================
  const SKY = (() => {
    const r = rng(1337), stars = [];
    for (let i = 0; i < 560; i++) {
      const v = r();
      // t = brightness tier; layer = depth: the focus setting (0–11) where this star is sharpest
      stars.push({ x: (r() - .5) * 2600, y: (r() - .5) * 1800, t: v > .94 ? 0 : v > .72 ? 1 : 2, layer: Math.floor(r() * 12) });
    }
    return stars;
  })();
  // focus stages, the same ones the dome eyepiece goes through: blur → sharp
  const STAGE_GLYPH = ['·', '∙', '+', '*', '✦'], STAGE_SIZE = [11, 12, 13, 15, 18];
  const TIER_CAP = [4, 3, 2];                      // bright stars get all the way to ✦; faint ones stop sooner
  // how sharp a star is depends on its distance from the focus plane: d = |focus − layer|
  const stageFor = d => d === 0 ? 4 : d === 1 ? 3 : d === 2 ? 2 : d <= 4 ? 1 : 0;
  const dimFor = d => d >= 5 ? .3 : d >= 3 ? .6 : 1;
  // twelve named stars, one per depth layer. each surfaces faintly one step away, and on its own layer
  // its pulsing ring glows in the color of the filter (f) needed to collect it. three per filter.
  // `span` is how many focus settings each star stays sharp across: 3 (layer ±1), 2 (layer and the next), or 1 (only its layer).
  // five stars span 3, four span 2, three span 1.
  const NAMED = [
    { n: 'ALBIREO', x: 40, y: -420, layer: 0, f: 1, span: 2 }, { n: 'ε LYRAE', x: -170, y: -260, layer: 1, f: 2, span: 1 }, { n: 'VEGA', x: -150, y: -90, layer: 2, f: 0, span: 3 },
    { n: 'SHELIAK', x: -380, y: -330, layer: 3, f: 1, span: 3 }, { n: 'FAWARIS', x: 960, y: -120, layer: 4, f: 3, span: 2 }, { n: 'DENEB', x: 380, y: 170, layer: 5, f: 0, span: 3 },
    { n: 'SULAFAT', x: -90, y: -560, layer: 6, f: 3, span: 1 }, { n: 'SADR', x: 560, y: 30, layer: 7, f: 2, span: 3 }, { n: 'ALSHAIN', x: -960, y: 520, layer: 8, f: 2, span: 2 },
    { n: 'ALTAIR', x: -520, y: 380, layer: 9, f: 0, span: 3 }, { n: 'GIENAH', x: 840, y: 330, layer: 10, f: 1, span: 2 }, { n: 'TARAZED', x: -700, y: 160, layer: 11, f: 3, span: 1 }
  ];
  // what the roof tells you about a star you've caught (real, approximate)
  const STAR_FACTS = {
    'ALBIREO': ['CYGNUS', '430', 'a gold star and a blue one, so close they look like one'],
    'ε LYRAE': ['LYRA', '160', 'the double double: two pairs of stars, four in all'],
    'VEGA': ['LYRA', '25', 'once the pole star, and will be again in about 12,000 years'],
    'SHELIAK': ['LYRA', '960', 'two stars eclipsing each other, dimming every 13 days'],
    'FAWARIS': ['CYGNUS', '165', "a bright star in the swan's wing, with a faint companion"],
    'DENEB': ['CYGNUS', '2,600', 'one of the most luminous stars known, seen across a vast gap'],
    'SULAFAT': ['LYRA', '620', "'the tortoise' in arabic: the first lyre was a tortoise shell"],
    'SADR': ['CYGNUS', '1,800', 'the heart of the northern cross, wrapped in glowing gas'],
    'ALSHAIN': ['AQUILA', '45', "one of altair's two flanking stars, the eagle's shoulder"],
    'ALTAIR': ['AQUILA', '17', 'spins once every nine hours, so fast it bulges at the middle'],
    'GIENAH': ['CYGNUS', '72', "an orange giant out on the swan's wing"],
    'TARAZED': ['AQUILA', '460', 'an orange giant beside altair: far more luminous, far farther off']
  };
  // where a telescope-sky position lands in the roof's sky
  const roofAt = st => [480 + st.x * 0.3, 235 + st.y * 0.3];
  NAMED.forEach(st => {
    st.lo = Math.max(0, st.span === 3 ? st.layer - 1 : st.layer);
    st.hi = Math.min(11, st.span === 1 ? st.layer : st.layer + 1);
  });
  // how many focus steps a setting is from a star's sharp range (0 = sharp, collectable)
  const offRange = (st, f = S.focus) => f < st.lo ? st.lo - f : f > st.hi ? f - st.hi : 0;
  // things the filters reveal, centered at (x, y) in sky space
  const FEATURES = [
    { id: 'nebula', x: 640, y: -260, name: 'NGC 6826', filter: 2,
      hint: 'a faint star with something ghostly around it. the eye slides off it. try another filter.',
      found: 'NGC 6826. the oxygen ring blooms around its dying star. now you can see it whole.' },
    { id: 'cloud', x: -780, y: -360, name: 'IC 1396', filter: 3,
      hint: 'this patch of sky looks oddly empty, like something is in the way.',
      found: 'IC 1396. a hydrogen cloud glows where stars are being born.' },
    { id: 'mars', x: -120, y: 560, name: 'MARS', filter: 1,
      hint: 'a small steady disc. no twinkle, so a planet. its face is lost in the haze.',
      found: 'mars. the red filter cuts the haze: dark markings and a white polar cap.' },
    { id: 'named', x: 160, y: 40, name: '', always: true }
  ];
  // collected stars live only for this page load: a reload starts the sky fresh at 0/12
  S.stars = new Set();
  try { localStorage.removeItem('orrery.stars'); } catch (e) {}

  function openScope(dome) {
    const seen = new Set();
    const ox = 480, oy = 290, R = 250;          // the field of view, in scope-svg units
    const AIM_R = 26, AIM = 14, SNAP = 30;       // aiming circle radius; how close a star must sit to count; release snap distance
    let px = S.view.x, py = S.view.y;            // where in the sky the reticle points (picks up where you left it)
    const el = document.createElement('div');
    el.id = 'scope';
    el.innerHTML = `<svg viewBox="0 0 960 600" preserveAspectRatio="xMidYMid meet">${DEFS}
      <clipPath id="fieldClip"><circle cx="${ox}" cy="${oy}" r="${R}"/></clipPath>
      <g id="skyWrap" clip-path="url(#fieldClip)">
        <rect x="${ox - R}" y="${oy - R}" width="${2 * R}" height="${2 * R}" fill="#000" stroke="none"/>
        <g id="sky" class="glide"><g id="skyStars"></g><g id="skyFeatures"></g><g id="skyNamed"></g></g>
      </g>
      <!-- the ring: fades to a new filter color -->
      <g id="ring">
        <circle cx="${ox}" cy="${oy}" r="${R}"/>
        <path d="M${ox - R} ${oy} H${ox - 34} M${ox + 34} ${oy} H${ox + R} M${ox} ${oy - R} V${oy - 34} M${ox} ${oy + 34} V${oy + R}" stroke-width=".6" opacity=".55"/>
        <circle id="reticle" cx="${ox}" cy="${oy}" r="${AIM_R}" stroke-width="1.2"/>
      </g>
      <!-- the panel outside the ring: cuts to a new filter color -->
      <g id="panel"></g>
    </svg>`;
    world.appendChild(el);
    store.set('scopeUsed', true);
    const q = sel => el.querySelector(sel), qa = sel => el.querySelectorAll(sel);
    titleEl.textContent = '── TELESCOPE ──';
    nameIt('INSTRUMENT', 'a composite: the filter wheel is a radio group, the focus knob is a slider', 6000);
    say('drag to look around · turn the knob or scroll to focus through 12 layers of depth · each layer hides one named star. put the center circle around its pulsing ring, with the filter its color asks for.', 6000);

    // ----- the field stars: built once, restyled as focus changes so their size eases -----
    q('#skyStars').innerHTML = SKY.map(st =>
      `<text class="fstar" data-t="${st.t}" data-l="${st.layer}" x="${st.x.toFixed(1)}" y="${st.y.toFixed(1)}" text-anchor="middle"></text>`
    ).join('');
    function drawStars() {
      qa('#skyStars .fstar').forEach(t => {
        const d = Math.abs(S.focus - +t.dataset.l);
        const k = Math.min(stageFor(d), TIER_CAP[+t.dataset.t]);
        t.textContent = STAGE_GLYPH[k];
        t.style.fontSize = STAGE_SIZE[k] + 'px';
        t.style.opacity = dimFor(d);
      });
    }

    // ----- the twelve named stars -----
    q('#skyNamed').innerHTML = NAMED.map((st, i) => `
      <g class="nstar" data-i="${i}">
        <circle class="nhit" cx="${st.x}" cy="${st.y - 5}" r="20"/>
        <circle class="nring" cx="${st.x}" cy="${st.y - 5}" r="13" style="stroke:${FILTERS[st.f].color}"/>
        <circle class="ndwell" cx="${st.x}" cy="${st.y - 5}" r="13" style="stroke:${FILTERS[st.f].color}"/>
        <text class="nglyph" x="${st.x}" y="${st.y}" text-anchor="middle"></text>
        <text class="nname tiny" x="${st.x}" y="${st.y + 20}" text-anchor="middle" style="fill:${FILTERS[st.f].color}"></text>
      </g>`).join('');
    function drawNamed() {
      qa('#skyNamed .nstar').forEach(g => {
        const st = NAMED[+g.dataset.i], d = offRange(st), got = S.stars.has(st.n);
        // collected stars stay visible at any focus; others surface one step away and sharpen on their layer
        g.classList.toggle('out', got || d <= 1);
        g.classList.toggle('ready', d === 0);
        g.classList.toggle('got', got);
        const k = got ? 4 : stageFor(d);
        const t = g.querySelector('.nglyph');
        t.textContent = STAGE_GLYPH[k]; t.style.fontSize = (STAGE_SIZE[k] + 1) + 'px';
        // once collected, the star keeps the color of the filter it needed
        t.style.fill = got ? FILTERS[st.f].color : '';
        g.querySelector('.nname').textContent = got ? st.n : '';
      });
    }
    // one rule: aim the center circle around a star's pulsing ring. it collects when the ring pulses
    // (you're on its layer), the seated filter matches the ring's color, and you hold it there a moment.
    const HOLD = 900;
    const tooSoft = new Set(), wrongFilter = new Set();
    let hold = null;
    const ringAt = st => [st.x, st.y - 5];
    const aimed = st => { const [x, y] = ringAt(st); return Math.hypot(x - px, y - py) <= AIM; };
    function canCollect(g) {
      const st = NAMED[+g.dataset.i];
      return g.classList.contains('ready') && S.filter === st.f && !S.stars.has(st.n) && aimed(st);
    }
    function collect(g) {
      const st = NAMED[+g.dataset.i];
      if (S.stars.has(st.n)) return;
      S.stars.add(st.n);
      drawNamed(); drawPanel();
      say(`${st.n.toLowerCase()} · collected. ${S.stars.size}/12 stars.` + (S.stars.size === 12 ? ' every named star in this sky.' : ''), 4000);
    }
    function setLock(on) { const r = q('#reticle'); if (r) r.classList.toggle('locked', on); }
    function cancelHold() {
      if (!hold) return;
      clearTimeout(hold.t); hold.g.classList.remove('holding'); hold = null; setLock(false);
    }
    function startHold(g) {
      if (hold && hold.g === g) return;
      cancelHold();
      g.classList.add('holding'); setLock(true);
      hold = { g, t: setTimeout(() => { const gg = hold.g; cancelHold(); if (canCollect(gg)) collect(gg); }, HOLD) };
    }
    // called whenever the view, focus or filter changes
    function checkAim() {
      const i = NAMED.findIndex(st => !S.stars.has(st.n) && offRange(st) <= 1 && aimed(st));
      if (i < 0) { cancelHold(); return; }
      const st = NAMED[i], g = q(`#skyNamed .nstar[data-i="${i}"]`);
      if (!g.classList.contains('ready')) {
        cancelHold();
        if (!tooSoft.has(st.n)) { tooSoft.add(st.n); say('something faint in the circle. too soft to name. focus a touch ' + (S.focus < st.lo ? 'further.' : 'closer.')); }
        return;
      }
      if (S.filter !== st.f) {
        cancelHold();
        const key = st.n + ':' + S.filter;
        if (!wrongFilter.has(key)) { wrongFilter.add(key); say(`its ring glows ${FILTERS[st.f].name === 'CLEAR' ? 'pale gold' : FILTERS[st.f].name.toLowerCase()}. this one only shows its name through the ${FILTERS[st.f].name} filter.`); }
        return;
      }
      startHold(g);
    }
    // releasing a drag with a visible star nearly inside the circle eases it the rest of the way
    function snap() {
      const st = NAMED.find(st => !S.stars.has(st.n) && offRange(st) <= 1 && (() => { const [x, y] = ringAt(st); return Math.hypot(x - px, y - py) <= SNAP; })());
      if (!st) return false;
      [px, py] = ringAt(st);
      place(true); drawPanel();
      after(checkAim, 460);
      return true;
    }

    function drawFeatures() {
      const f = S.filter, sharp = Math.abs(S.focus - 7) <= 1;
      let out = '';
      FEATURES.forEach(ft => {
        const lbl = (y, text) => `<text x="${ft.x}" y="${y}" text-anchor="middle" class="tiny" opacity=".7">${esc(text)}</text>`;
        if (ft.id === 'named') {
          // the constellation from the library poster, hung in the sky
          if (S.poster) {
            const P = S.poster.pts, cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
            const at = S.poster.sky || ft;
            const sp = P.map(([x, y]) => [at.x + (x - cx) * 0.8, at.y + (y - cy) * 0.8]);
            out += `<path d="${sp.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')} Z" opacity=".45" stroke-width="1"/>`;
            out += sp.map(([x, y]) => `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" style="font-size:15px">✦</text>`).join('');
            out += lbl(Math.max(...sp.map(p => p[1])) + 26, S.poster.name);
          }
          return;
        }
        const on = f === ft.filter;
        if (ft.id === 'nebula') {
          out += `<text x="${ft.x}" y="${ft.y + 4}" text-anchor="middle">*</text>`;
          if (on) out += `<g class="reveal"><circle cx="${ft.x}" cy="${ft.y}" r="26" stroke-dasharray="1.5 3.5" stroke-width="2"/><circle cx="${ft.x}" cy="${ft.y}" r="18" stroke-dasharray="1 5" opacity=".6"/>${lbl(ft.y + 46, ft.name)}</g>`;
        }
        if (ft.id === 'cloud' && on) {
          const r = rng(77); let blob = '';
          for (let i = 0; i < 90; i++) {
            const a = r() * Math.PI * 2, rr = Math.pow(r(), .7) * 120;
            blob += `<text x="${(ft.x + Math.cos(a) * rr * 1.3).toFixed(1)}" y="${(ft.y + Math.sin(a) * rr * .8).toFixed(1)}" text-anchor="middle" opacity="${(0.25 + 0.5 * (1 - rr / 120)).toFixed(2)}">${'░▒'[i % 2]}</text>`;
          }
          out += `<g class="reveal">${blob}${lbl(ft.y + 118, ft.name)}</g>`;
        }
        if (ft.id === 'mars') {
          if (on && sharp) out += `<g class="reveal"><circle cx="${ft.x}" cy="${ft.y}" r="16" fill="#fff" stroke="none"/>
            <path d="M${ft.x - 12} ${ft.y - 2} q6 -5 12 0 t12 0 l0 4 q-6 4 -12 0 t-12 0 z M${ft.x - 6} ${ft.y + 7} q4 -3 9 0 l0 3 q-5 2 -9 0 z" fill="#000" stroke="none"/>
            <circle cx="${ft.x}" cy="${ft.y - 13}" r="3" fill="#fff" stroke="#000" stroke-width="1"/>${lbl(ft.y + 34, ft.name)}</g>`;
          else out += `<circle cx="${ft.x}" cy="${ft.y}" r="${on ? 9 : 5}" fill="#fff" stroke="none" opacity=".85"/>`;
        }
      });
      q('#skyFeatures').innerHTML = out;
    }

    // ----- the panel outside the ring (cuts, no fade) -----
    // the controls are the same objects as in the dome: the filter wheel (radio group) and the focus knob (slider)
    const WX = 860, WY = 205, KX = 860, KY = 395;
    let pWheelAngle = -S.filter * 90, pKnobAngle = S.focus * 30, knobDrag = false;
    const shortest = (from, to) => { while (to - from > 180) to -= 360; while (to - from < -180) to += 360; return to; };
    function buildPanel() {
      const ticks = Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * Math.PI / 180;
        return `M${(KX + 36 * Math.cos(a)).toFixed(1)} ${(KY + 36 * Math.sin(a)).toFixed(1)} L${(KX + 43 * Math.cos(a)).toFixed(1)} ${(KY + 43 * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      q('#panel').innerHTML = `
        <text id="pStars" x="${ox}" y="24" text-anchor="middle" class="stars-count"></text>

        <text id="pRA" x="40" y="150" class="small"></text>
        <text id="pDEC" x="40" y="172" class="small"></text>
        <text x="40" y="194" class="small">FIELD 1.2°</text>
        <text x="40" y="236" class="tiny">DRAG / ARROWS TO SLEW</text>
        <text x="40" y="254" class="tiny">CIRCLE A PULSING STAR</text>

        <g id="stepBack" class="scope-btn" role="button">
          <rect class="hit" x="30" y="470" width="170" height="40"/>
          <text x="40" y="495" class="small">← STEP BACK  (ESC)</text>
        </g>

        <!-- filter wheel: a radio group -->
        <text x="${WX}" y="${WY - 58}" text-anchor="middle" class="small">v</text>
        <g id="pWheel" class="scope-obj">
          <g class="pw-rot" style="transform-origin:${WX}px ${WY}px">
            <circle cx="${WX}" cy="${WY}" r="48" fill="#000"/>
            <circle cx="${WX}" cy="${WY}" r="3" class="pfill" stroke="none"/>
            ${FILTERS.map((fl, i) => {
              const a = (i * 90 - 90) * Math.PI / 180, x = (WX + 30 * Math.cos(a)).toFixed(1), y = (WY + 30 * Math.sin(a)).toFixed(1);
              return `<g class="pl" data-i="${i}" role="radio">
                <circle cx="${x}" cy="${y}" r="14" fill="#000"/>
                <g class="pl-lbl" style="transform-origin:${x}px ${y}px"><text x="${x}" y="${(+y + 4).toFixed(1)}" text-anchor="middle" class="small">${fl.k}</text></g>
              </g>`;
            }).join('')}
          </g>
        </g>
        <text x="${WX}" y="${WY + 74}" text-anchor="middle" class="tiny">FILTER · RADIO GROUP</text>
        <text id="pFilter" x="${WX}" y="${WY + 92}" text-anchor="middle" class="small"></text>

        <!-- focus knob: a slider -->
        <g id="pKnob" class="scope-obj">
          <rect class="hit" x="${KX - 50}" y="${KY - 50}" width="100" height="100"/>
          <path d="${ticks}" stroke-width="1"/>
          <circle cx="${KX}" cy="${KY}" r="30" fill="#000"/>
          <path id="pPointer" d="M${KX} ${KY} V${KY - 24}" stroke-width="3" style="transform-origin:${KX}px ${KY}px"/>
          <circle cx="${KX}" cy="${KY}" r="4" class="pfill" stroke="none"/>
        </g>
        <text x="${KX}" y="${KY + 68}" text-anchor="middle" class="tiny">FOCUS · SLIDER</text>
        <text id="pFocus" x="${KX}" y="${KY + 86}" text-anchor="middle" class="small"></text>
        <text id="pLayer" x="${KX}" y="${KY + 104}" text-anchor="middle" class="tiny"></text>`;
      q('#stepBack').addEventListener('click', close);
      q('#pWheel').addEventListener('click', e => { const l = e.target.closest('.pl'); if (l) setFilter(+l.dataset.i); });
      q('#pKnob').addEventListener('pointerdown', e => { knobDrag = true; knobFrom(e); e.preventDefault(); e.stopPropagation(); });
    }
    function knobFrom(e) {
      const p = toSvg(e);
      let ang = Math.atan2(p.y - KY, p.x - KX) * 180 / Math.PI + 90;
      ang = ((ang % 360) + 360) % 360;
      setFocus(Math.round(ang / 30) % 12);
    }
    function drawPanel() {
      const ra = 20 * 60 + 41 + px / 12, dec = 45.2 - py / 40;
      q('#pRA').textContent = `RA  ${Math.floor(ra / 60)}h ${String(Math.floor(ra % 60)).padStart(2, '0')}m`;
      q('#pDEC').textContent = `DEC ${dec >= 0 ? '+' : '−'}${Math.floor(Math.abs(dec))}° ${String(Math.floor((Math.abs(dec) % 1) * 60)).padStart(2, '0')}'`;
      q('#pStars').textContent = `STARS ${String(S.stars.size).padStart(2, '0')}/12`;
      // the wheel turns the shortest way; letters stay upright; the seated lens gets the heavy stroke
      pWheelAngle = shortest(pWheelAngle, -S.filter * 90);
      q('#pWheel .pw-rot').style.transform = `rotate(${pWheelAngle}deg)`;
      qa('#pWheel .pl-lbl').forEach(l => { l.style.transform = `rotate(${-pWheelAngle}deg)`; });
      qa('#pWheel .pl').forEach((l, i) => { l.querySelector('circle').setAttribute('stroke-width', i === S.filter ? 3 : 1.5); l.setAttribute('aria-checked', i === S.filter); });
      q('#pFilter').textContent = FILTERS[S.filter].name;
      pKnobAngle = shortest(pKnobAngle, S.focus * 30);
      q('#pPointer').style.transform = `rotate(${pKnobAngle}deg)`;
      q('#pFocus').textContent = `FOCUS ${String(S.focus + 1).padStart(2, '0')}/12`;
      const sharpHere = NAMED.filter(st => offRange(st) === 0), left = sharpHere.filter(st => !S.stars.has(st.n)).length;
      q('#pLayer').textContent = `LAYER ${String(S.focus + 1).padStart(2, '0')} · ` + (!sharpHere.length ? 'NONE SHARP' : left ? `✦ ${left} TO FIND` : '✓ ALL FOUND');
    }

    // ----- moving the view -----
    function place(animate) {
      const sky = q('#sky');
      sky.classList.toggle('glide', !!animate);
      sky.style.transform = `translate(${(ox - px).toFixed(1)}px, ${(oy - py).toFixed(1)}px)`;
      S.view = { x: px, y: py };
    }
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    function look() {
      if (S.poster && S.poster.sky && !seen.has('mine:' + S.poster.name) && Math.hypot(S.poster.sky.x - px, S.poster.sky.y - py) < 110) {
        seen.add('mine:' + S.poster.name);
        say(`there: ${S.poster.name.toLowerCase()}, the constellation you drew, hanging in the real sky.`, 5000);
      }
      const ft = FEATURES.find(f => !f.always && Math.hypot(f.x - px, f.y - py) < 70);
      if (!ft) return;
      const on = S.filter === ft.filter && (ft.id !== 'mars' || Math.abs(S.focus - 7) <= 1);
      const key = ft.id + (on ? ':on' : ':off');
      if (seen.has(key)) return;
      seen.add(key);
      say(on ? ft.found : ft.hint, 6000);
      if (on && ft.id === 'nebula') S.nebulaSeen = true;
    }
    function setFilter(i) {
      if (i === S.filter) return;
      identify('radio');
      S.filter = i; setFilterColor();
      drawPanel(); drawFeatures(); dome.renderWheel(); dome.renderEye();
      checkAim();
      say('click. the ' + FILTERS[i].name.toLowerCase() + ' filter swings into the light path.');
      after(look, 400);
      if (i !== 0) recover('radio', null, null);
    }
    function setFocus(v) {
      v = Math.max(0, Math.min(11, v));
      if (v === S.focus) return;
      identify('slider');
      const prev = S.focus;
      S.focus = v;
      drawStars(); drawNamed(); drawFeatures(); drawPanel(); dome.renderKnob(); dome.renderEye();
      checkAim();
      const fresh = NAMED.filter(st => !S.stars.has(st.n) && offRange(st) === 0 && offRange(st, prev) > 0 && Math.hypot(st.x - px, st.y - py) < R);
      if (fresh.length) say(fresh.length > 1 ? `${fresh.length} named stars come into focus in the field.` : 'a named star comes into focus in the field.');
      if (v === 7) { recover('slider', null, null); after(look, 200); }
    }

    let drag = null;
    const svgEl = el.querySelector('svg');
    function toSvg(e) { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); }
    q('#skyWrap').addEventListener('pointerdown', e => {
      const p = toSvg(e); drag = { x: p.x, y: p.y, px, py };
      e.preventDefault();
    });
    el.addEventListener('pointermove', e => {
      if (knobDrag) { knobFrom(e); return; }
      if (!drag) return;
      const p = toSvg(e);
      px = clamp(drag.px - (p.x - drag.x), 1150); py = clamp(drag.py - (p.y - drag.y), 780);
      place(false); drawPanel(); checkAim();
    });
    el.addEventListener('pointerup', () => { knobDrag = false; if (drag) { drag = null; if (!snap()) checkAim(); look(); } });
    svgEl.addEventListener('wheel', e => { e.preventDefault(); setFocus(S.focus + (e.deltaY > 0 ? -1 : 1)); }, { passive: false });

    function close() {
      el.classList.add('closing');
      S.keyTrap = null;
      cancelHold();
      setTimeout(() => { el.remove(); titleEl.textContent = '── DOME ──'; }, 350);
      sayNow('you step back from the eyepiece.');
    }
    S.keyTrap = e => {
      const step = e.shiftKey ? 160 : 40;
      if (e.key === 'Escape') { close(); return true; }
      const m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (m) { e.preventDefault(); px = clamp(px + m[0], 1150); py = clamp(py + m[1], 780); place(true); drawPanel(); if (!snap()) checkAim(); after(look, 450); return true; }
      return false;
    };

    buildPanel();
    drawStars(); drawNamed(); drawFeatures(); drawPanel(); place(false); checkAim();
  }

  // =====================================================================
  //  ROOMS
  // =====================================================================
  const FILTERS = [
    // color: what the telescope's instrument chrome glows in with this filter seated
    { k: 'C', name: 'CLEAR', fill: 'none', color: '#ffe7a3' },
    { k: 'R', name: 'RED', fill: 'url(#dots)', color: '#ff3b30' },
    { k: 'O', name: 'OIII', fill: 'url(#hatch)', color: '#2fe0c5' },
    { k: 'H', name: 'H-ALPHA', fill: 'url(#cross)', color: '#ff2f7d' }
  ];
  const setFilterColor = () => world.style.setProperty('--filter', FILTERS[S.filter].color);
  // the ceiling chart: each star is a checkbox; pinned stars are joined in the order you pin them
  // laid out in two dimensions, roughly as the stars sit in the summer sky, so pins can make shapes
  // the card catalog picks which region of sky the chart shows: twelve stars each, in their rough real shapes
  const CHARTS = {
    SUMMER: [
      ['VEGA', 140, 80], ['ε LYRAE', 196, 54], ['SHELIAK', 128, 146], ['SULAFAT', 206, 170],
      ['FAWARIS', 330, 104], ['SUALOCIN', 404, 56], ['DENEB', 496, 68], ['SADR', 440, 130],
      ['GIENAH', 548, 160], ['ALBIREO', 330, 204], ['TARAZED', 520, 210], ['ALTAIR', 604, 196]],
    ORION: [
      ['PROCYON', 104, 104], ['BETELGEUSE', 212, 72], ['MEISSA', 312, 54], ['BELLATRIX', 424, 86],
      ['ALDEBARAN', 572, 66], ['ALNITAK', 262, 146], ['ALNILAM', 318, 134], ['MINTAKA', 374, 122],
      ['HATYSA', 322, 182], ['SIRIUS', 120, 204], ['SAIPH', 232, 212], ['RIGEL', 444, 206]],
    DIPPER: [
      ['ALKAID', 132, 140], ['MIZAR', 214, 104], ['ALCOR', 236, 62], ['ALIOTH', 300, 92],
      ['MEGREZ', 392, 98], ['DUBHE', 500, 72], ['MERAK', 500, 146], ['PHECDA', 398, 160],
      ['POLARIS', 600, 62], ['THUBAN', 570, 200], ['KOCHAB', 470, 212], ['COR CAROLI', 180, 204]],
    CASSIOPEIA: [
      ['MIRACH', 112, 74], ['ALMACH', 140, 136], ['SEGIN', 252, 92], ['RUCHBAH', 322, 132],
      ['NAVI', 382, 82], ['SCHEDAR', 444, 124], ['CAPH', 504, 70], ['ERRAI', 602, 108],
      ['ALDERAMIN', 560, 190], ['ALFIRK', 470, 210], ['MIRFAK', 190, 196], ['ALGOL', 300, 208]]
  };
  let CHART = CHARTS.SUMMER;
  const MAX_PINS = 6;
  function pickSkySpot() {
    const avoid = [[0, 0, 340], [640, -260, 230], [-780, -360, 260], [-120, 560, 200]];   // start view, nebula, cloud, mars
    for (let tries = 0; tries < 200; tries++) {
      const x = Math.round((Math.random() - .5) * 2000), y = Math.round((Math.random() - .5) * 1300);
      if (avoid.every(([ax, ay, r]) => Math.hypot(x - ax, y - ay) > r)) return { x, y };
    }
    return { x: 900, y: 500 };
  }
  // ---------- photographic plates ----------
  // things you do expose plates (the eclipse, a telescope view, a constellation); the darkroom develops them.
  S.exposed = {};    // kind → { kind, label, data }  (one waiting plate per kind; a newer exposure replaces it)
  S.dry = [];        // developed plates on the line: { id, kind, label, short, rows, data, t0 }
  const DRY_MS = 30000, LINE_MAX = 6;
  let plateSeq = 0;
  function expose(kind, label, data) { S.exposed[kind] = { kind, label, data }; }
  const PCOLS = 26, PROWS = 14;
  function plateRows(p) {
    const g = Array.from({ length: PROWS }, () => Array(PCOLS).fill(' '));
    const set = (c, r, ch) => { c = Math.round(c); r = Math.round(r); if (r >= 0 && r < PROWS && c >= 0 && c < PCOLS) g[r][c] = ch; };
    // discovered stars aren't characters in the grid: they're marks drawn over it, larger and in the color they were caught in
    const marks = [];
    const mark = (c, r, st) => { c = Math.round(c); r = Math.round(r); if (r >= 0 && r < PROWS && c >= 0 && c < PCOLS) { g[r][c] = ' '; marks.push({ c, r, color: FILTERS[st.f].color, n: st.n }); } };
    if (p.kind === 'eclipse') {
      // the moon's black disc, the corona burning around it, a few streamers
      const rr = rng(4242);
      for (let r = 0; r < PROWS; r++) for (let c = 0; c < PCOLS; c++) {
        const x = (c + .5) * 7.2 - PCOLS * 3.6, y = (r + .5) * 12.4 - PROWS * 6.2, d = Math.hypot(x, y), a = Math.atan2(y, x);
        const ray = Math.abs(Math.sin(a * 3 + 0.6)) > .82;
        if (d < 36) continue;
        if (d < 46) g[r][c] = rr() > .3 ? '*' : '+';
        else if (d < (ray ? 78 : 56)) g[r][c] = rr() > .55 ? '.' : (rr() > .7 ? '+' : ' ');
        else if (rr() > .97) g[r][c] = '·';
      }
    } else if (p.kind === 'sky') {
      // the roof's sky: every named star where it sits overhead, the caught ones burning, the rest faint
      const rr = rng(777);
      for (let k = 0; k < 40; k++) set(rr() * PCOLS, rr() * PROWS, rr() > .5 ? '·' : ' ');
      const pts = NAMED.map(roofAt), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1;
      NAMED.forEach((st, i) => {
        const [x, y] = pts[i];
        const c = 2 + (x - x0) / w * (PCOLS - 5), r = 1 + (y - y0) / h * (PROWS - 3);
        if (p.data.caught.includes(st.n)) mark(c, r, st); else set(c, r, '.');
      });
    } else if (p.kind === 'const') {
      // your constellation, lines traced in dots, the loop closed
      const P = p.data.pts, xs = P.map(q => q[0]), ys = P.map(q => q[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1;
      const to = ([x, y]) => [2 + (x - x0) / w * (PCOLS - 5), 1 + (y - y0) / h * (PROWS - 3)];
      P.forEach((q, i) => {
        const [a1, b1] = to(q), [a2, b2] = to(P[(i + 1) % P.length]);
        const n = Math.ceil(Math.hypot(a2 - a1, (b2 - b1) * 1.7));
        for (let t = 1; t < n; t++) set(a1 + (a2 - a1) * t / n, b1 + (b2 - b1) * t / n, '.');
      });
      P.forEach(q => { const [a, b] = to(q); set(a, b, '*'); });
    }
    return Object.assign(g.map(r => r.join('')), { marks });
  }

  let PLATE_ADV = 0;
  function plateAdvance() {
    if (PLATE_ADV) return PLATE_ADV;
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('class', 'small'); t.setAttribute('xml:space', 'preserve'); t.textContent = 'x'.repeat(PCOLS);
    svg.appendChild(t); PLATE_ADV = t.getComputedTextLength() / PCOLS || 7.2; t.remove();
    return PLATE_ADV;
  }
  function plateMarks(marks, x0, y0, row, size = 17) {
    const adv = plateAdvance();
    return marks.filter(m => row === undefined || m.r === row).map(m =>
      `<text x="${(x0 + (m.c + .5) * adv).toFixed(1)}" y="${(y0 + (m.r + 1) * 12.4 - 3.5 + size * .35).toFixed(1)}" text-anchor="middle" style="font-size:${size}px;fill:${m.color}">✦</text>`).join('');
  }

  // posters saved before this existed get a spot once
  if (S.poster && !S.poster.sky) { S.poster.sky = pickSkySpot(); store.set('poster', S.poster); }
  const CATALOGS = ['SUMMER', 'ORION', 'DIPPER', 'CASSIOPEIA'];

  const ROOMS = {
    // ------------------------------------------------ GENERATOR SHED
    shed: {
      title: 'GENERATOR SHED',
      arrive: () => S.power ? 'the generator hums. the start lever is locked while it runs.' : 'cold. the generator is off. nothing up the hill has power.',
      draw() {
        const on = S.power;
        return `
        <path d="M40 520 H920"/>
        <path d="M40 520 V140 L480 60 L920 140 V520" class="faint"/>
        <path d="M480 60 V150"/>
        <circle id="bulb" cx="480" cy="166" r="16" class="${on ? 'lit' : ''}"/>
        <g id="rays" class="rays ${on ? 'on' : ''}">${T(440, 172, '—')}${T(506, 172, '—')}${T(476, 210, '|')}${T(452, 150, '\\')}${T(500, 150, '/')}</g>
        <rect x="300" y="330" width="290" height="190"/>
        <rect x="300" y="315" width="290" height="15" fill="url(#hatch)"/>
        ${T(316, 352, 'MERIDIAN · 2.2kW', 'class="small"')}
        <g id="fly" class="${on ? 'spin' : ''}"><circle cx="390" cy="430" r="55"/><path d="M390 375 V485 M335 430 H445 M351 391 L429 469 M429 391 L351 469"/></g>
        <circle cx="390" cy="430" r="6" class="solid"/>
        <rect x="480" y="380" width="86" height="46"/>
        ${T(490, 408, on ? 'RUN  ●' : 'OFF  ○', 'id="gauge" class="small"')}
        <path d="M560 315 V232 H586"/>
        <g id="puffs" class="puffs ${on ? 'on' : ''}">${T(592, 226, '~')}${T(604, 202, '~ ~')}${T(622, 176, '~')}</g>
        <g id="leverG" class="hot obj lever ${on ? 'disabled' : ''}" data-label="generator start lever">
          ${hit(600, 320, 160, 200)}
          <rect x="640" y="430" width="30" height="90" fill="#000"/>
          <g id="arm" class="arm"><path d="M655 440 V350"/><circle cx="655" cy="340" r="10" class="solid"/></g>
          <circle cx="655" cy="440" r="4" class="solid"/>
          <g id="padlock" style="display:${on ? 'inline' : 'none'}"><path d="M651 478 V473 A4 4 0 0 1 659 473 V478" stroke-width="1.5"/><rect x="648" y="478" width="14" height="11" fill="#000" stroke-width="1.5"/><circle cx="655" cy="483.5" r="1.3" class="solid" stroke="none"/></g>
        </g>
        ${T(600, 545, on ? 'LOCKED · RUNNING' : 'PULL TO START', 'id="leverLbl" class="small"')}
        ${starsIn(60, 150, 200, 300, 6, 2, 'faint')}
        ${nav('dome', 'stairs up to the dome', `<path d="M760 520 H800 V480 H840 V440 H880 V400 H920"/>${T(790, 386, 'DOME ↑')}`, [750, 366, 170, 156])}`;
      },
      bind() {
        // a button: one press, one action. pressed state holds 340ms, then the lever springs back.
        // once the generator runs, an interlock padlocks the lever: that is its disabled state.
        let busy = false;
        $('#leverG').addEventListener('click', () => {
          identify('button', S.power ? 'disabled while the generator runs' : null);
          if (S.power) { say('the lever is padlocked while the generator runs.'); return; }
          if (busy) return;
          busy = true;
          $('#arm').classList.add('down');
          after(() => {
            $('#arm').classList.remove('down');
            S.power = true;
            $('#fly').classList.add('spin'); $('#puffs').classList.add('on'); $('#rays').classList.add('on');
            $('#bulb').classList.add('lit'); $('#gauge').textContent = 'RUN  ●';
            $('#leverG').classList.add('disabled');
            $('#padlock').style.display = 'inline';
            $('#leverLbl').textContent = 'LOCKED · RUNNING';
            say('the generator catches. lights come on up the hill.');
            recover('button', 655, 312);
          }, 340);
        });
      }
    },

    // ------------------------------------------------ DOME
    dome: {
      title: 'DOME',
      arrive: () => S.power ? 'the telescope waits under the dome.' : 'the dome is dark. the motors have no power.',
      draw() {
        return `
        <path d="M60 520 H900"/>
        <path d="M120 520 V300 A360 260 0 0 1 840 300 V520"/>
        <path d="M120 300 H840" class="faint"/>
        <clipPath id="slitClip"><rect x="452" y="44" width="56" height="230"/></clipPath>
        <g clip-path="url(#slitClip)">
          ${starsIn(452, 44, 56, 230, 16, 7, '', ['.', '*', '·', '+', '*', '.'])}
          <rect id="shutter" class="shutter ${S.shutter ? 'open' : ''}" x="452" y="40" width="56" height="236" fill="#000"/>
          <rect id="shutterHatch" class="shutter ${S.shutter ? 'open' : ''}" x="452" y="40" width="56" height="236" fill="url(#hatch)"/>
        </g>
        <path d="M452 276 V46 M508 276 V46"/>

        <!-- telescope: usable once the shutter is open -->
        <g id="scopeG" class="hot obj scope ${S.power && S.shutter ? '' : 'disabled'}" data-label="telescope">
          ${hit(440, 260, 90, 262)}
          <rect x="462" y="400" width="36" height="120" fill="#000"/>
          <path d="M440 520 L462 470 M520 520 L498 470"/>
          <g transform="rotate(-78 480 400)">
            <rect x="398" y="386" width="196" height="28" fill="#000"/>
            <rect x="594" y="381" width="14" height="38" fill="#000"/>
            <path d="M432 386 V414 M470 386 V414"/>
          </g>
        </g>

        <!-- eyepiece view: a preview; click it (or the telescope) to look through -->
        <g id="eyeG" class="hot obj scope ${S.power && S.shutter ? '' : 'disabled'}" data-label="eyepiece">
          ${hit(26, 31, 148, 180)}
          <!-- the ring shows which filter the radio group has seated -->
          <circle id="eyeRing" cx="100" cy="105" r="72" fill="#000" stroke-width="2" style="stroke: var(--filter)"/>
          <clipPath id="eyeClip"><circle cx="100" cy="105" r="70"/></clipPath>
          <g clip-path="url(#eyeClip)">
            <g id="eyeStars"></g>
          </g>
          ${T(64, 200, 'EYEPIECE', 'class="small"')}
        </g>
        <path d="M168 132 Q 300 170 462 300" class="faint dash"/>
        ${T(760, 70, '', 'id="pwr" class="small"')}

        <!-- shutter switch (toggle) -->
        <g id="sw" class="hot obj ${S.power ? '' : 'disabled'}" data-label="dome shutter switch${S.power ? '' : ' · no power'}">
          ${hit(228, 346, 64, 120)}
          <rect x="245" y="360" width="30" height="62" fill="#000"/>
          <rect id="swKnob" x="250" y="397" width="20" height="20" class="solid" style="transform: translateY(${S.shutter ? -32 : 0}px)"/>
          ${T(232, 444, 'SHUTTER', 'class="small"')}
          ${T(282, 372, 'O', 'class="tiny"')}${T(282, 418, 'C', 'class="tiny"')}
        </g>

        <!-- filter wheel (radio) -->
        <g id="wheel" class="obj ${S.power ? '' : 'disabled'}" data-label="filter wheel"></g>
        ${T(352, 386, 'v', 'class="small"')}
        ${T(315, 515, '', 'id="filterLbl" class="small"')}

        <!-- focus knob (slider) -->
        <g id="knob" class="hot obj" data-label="focus knob · drag or scroll to turn">
          ${hit(575, 405, 100, 100)}
          <circle cx="625" cy="455" r="30" fill="#000"/>
          ${Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 - 90) * Math.PI / 180;
            return `<path d="M${(625 + 36 * Math.cos(a)).toFixed(1)} ${(455 + 36 * Math.sin(a)).toFixed(1)} L${(625 + 42 * Math.cos(a)).toFixed(1)} ${(455 + 42 * Math.sin(a)).toFixed(1)}"/>`;
          }).join('')}
          <path id="pointer" d="M625 455 V430" stroke-width="3"/>
          <circle cx="625" cy="455" r="4" class="solid"/>
        </g>
        ${T(585, 515, '', 'id="focusLbl" class="small"')}

        <!-- ways out -->
        ${nav('library', 'door to the library', `<rect x="135" y="420" width="55" height="100"/><circle cx="180" cy="472" r="3" class="solid"/>${T(128, 410, '← LIBRARY', 'class="small"')}`, [128, 396, 70, 124])}
        ${nav('darkroom', 'door to the darkroom', `<rect x="770" y="420" width="55" height="100"/><circle cx="780" cy="472" r="3" class="solid"/>${T(752, 410, 'DARKROOM →', 'class="small"')}`, [748, 396, 86, 124])}
        ${nav('roof', 'ladder up to the roof', `<path d="M700 520 V300 M730 520 V300 ${[500, 475, 450, 425, 400, 375, 350, 325].map(y => `M700 ${y} H730`).join(' ')}"/>${T(694, 292, 'ROOF ↑', 'class="small"')}`, [690, 280, 50, 240])}
        ${nav('shed', 'trapdoor down to the generator shed', `<rect x="520" y="524" width="70" height="16" fill="url(#hatch)"/>${T(526, 560, 'SHED ↓', 'class="small"')}`, [515, 520, 80, 50])}`;
      },
      bind() {
        const pwr = $('#pwr');
        pwr.textContent = S.power ? 'PWR ●' : 'PWR ○  no power';

        // a live miniature of what the telescope is pointed at: same stars, same depth focus,
        // collected stars in their filter colors. with the shutter closed there's nothing to see.
        function renderEye() {
          const ex = 100, ey = 105, k = 70 / 250;
          let out = '';
          if (S.shutter) {
            SKY.forEach(st => {
              const dx = st.x - S.view.x, dy = st.y - S.view.y;
              if (dx * dx + dy * dy > 250 * 250) return;
              const d = Math.abs(S.focus - st.layer), g = Math.min(stageFor(d), TIER_CAP[st.t]);
              out += `<text x="${(ex + dx * k).toFixed(1)}" y="${(ey + dy * k).toFixed(1)}" text-anchor="middle" opacity="${dimFor(d)}" style="font-size:${(STAGE_SIZE[g] * .62 + 2).toFixed(1)}px">${STAGE_GLYPH[g]}</text>`;
            });
            NAMED.forEach(st => {
              const dx = st.x - S.view.x, dy = st.y - S.view.y;
              if (!S.stars.has(st.n) || dx * dx + dy * dy > 250 * 250) return;
              out += `<text x="${(ex + dx * k).toFixed(1)}" y="${(ey + dy * k).toFixed(1)}" text-anchor="middle" style="font-size:11px;fill:${FILTERS[st.f].color}">✦</text>`;
            });
          }
          $('#eyeStars').innerHTML = out;
        }

        const WCX = 360, WCY = 450;
        let wheelAngle = -S.filter * 90;
        function buildWheel() {
          let s = `${hit(WCX - 52, WCY - 52, 104, 104)}<g class="wheel-rot" style="transform-origin:${WCX}px ${WCY}px; transform: rotate(${wheelAngle}deg)">
            <circle cx="${WCX}" cy="${WCY}" r="48" fill="#000"/><circle cx="${WCX}" cy="${WCY}" r="3" class="solid"/>`;
          FILTERS.forEach((f, i) => {
            const a = (i * 90 - 90) * Math.PI / 180;
            const x = (WCX + 30 * Math.cos(a)).toFixed(1), y = (WCY + 30 * Math.sin(a)).toFixed(1);
            s += `<g class="hot lens" data-i="${i}" data-label="filter wheel · ${f.name.toLowerCase()} lens${S.power ? '' : ' · locked, no power'}">
              <circle cx="${x}" cy="${y}" r="14" fill="#000"/>
              <g class="wheel-lbl" style="transform-origin:${x}px ${y}px; transform: rotate(${-wheelAngle}deg)"><text x="${x}" y="${(+y + 4).toFixed(1)}" text-anchor="middle" class="small">${f.k}</text></g></g>`;
          });
          $('#wheel').innerHTML = s + '</g>';
        }
        function renderWheel() {
          // turn the shortest way to put the chosen lens at the top
          let target = -S.filter * 90;
          while (target - wheelAngle > 180) target -= 360;
          while (target - wheelAngle < -180) target += 360;
          wheelAngle = target;
          $('#wheel .wheel-rot').style.transform = `rotate(${wheelAngle}deg)`;
          $$('#wheel .wheel-lbl').forEach(l => { l.style.transform = `rotate(${-wheelAngle}deg)`; });
          $$('#wheel .lens circle').forEach((c, i) => c.setAttribute('stroke-width', i === S.filter ? 3 : 1.5));
          $('#filterLbl').textContent = 'FILTER  ' + FILTERS[S.filter].name;
        }
        buildWheel();

        // keep a running angle so the pointer never spins the long way round
        let knobAngle = S.focus * 30;
        function renderKnob() {
          let target = S.focus * 30;
          while (target - knobAngle > 180) target -= 360;
          while (target - knobAngle < -180) target += 360;
          knobAngle = target;
          $('#pointer').style.transform = `rotate(${knobAngle}deg)`;
          $('#focusLbl').textContent = 'FOCUS  ' + String(S.focus + 1).padStart(2, '0') + '/12';
        }

        renderEye(); renderWheel(); renderKnob(); setFilterColor();

        // ---- the telescope: a composite instrument (radio group + slider) ----
        function scopeState() {
          const ok = S.power && S.shutter;
          ['#scopeG', '#eyeG'].forEach(sel => {
            const g = $(sel);
            g.classList.toggle('disabled', !ok);
            g.dataset.label = (sel === '#scopeG' ? 'telescope' : 'eyepiece') + (ok ? ' · look through' : !S.power ? ' · no power' : ' · shutter closed');
          });
        }
        scopeState();
        ['#scopeG', '#eyeG'].forEach(sel => $(sel).addEventListener('click', () => {
          if (!S.power) { say('no power. the telescope drive is dead.'); return; }
          if (!S.shutter) { say('the shutter is closed. you would only see the inside of the dome.'); return; }
          openScope({ renderWheel, renderEye, renderKnob });
        }));

        // toggle — shutter
        $('#sw').addEventListener('click', () => {
          identify('toggle', S.power ? null : 'disabled: no power');
          if (!S.power) { say('the motor clicks, but nothing moves. no power.'); return; }
          S.shutter = !S.shutter;
          $('#swKnob').style.transform = `translateY(${S.shutter ? -32 : 0}px)`;
          $$('.shutter').forEach(el => el.classList.toggle('open', S.shutter));
          scopeState(); renderEye();
          say(S.shutter ? 'the shutter grinds open. a strip of sky. the telescope can see out now.' : 'the shutter rumbles shut.');
          if (S.shutter) after(() => recover('toggle', 260, 346), 1000);
        });

        // radio — filter wheel
        $('#wheel').addEventListener('click', e => {
          const lens = e.target.closest('.lens');
          if (!lens) return;
          identify('radio', S.power ? null : 'disabled: no power');
          if (!S.power) { say('the filter wheel is locked. no power.'); return; }
          const i = +lens.dataset.i;
          if (i === S.filter) { say(FILTERS[i].name.toLowerCase() + ' is already in place.'); return; }
          S.filter = i; renderWheel(); renderEye(); setFilterColor();
          say('click. the ' + FILTERS[i].name.toLowerCase() + ' lens seats in front of the eyepiece.');
          if (i !== 0) after(() => recover('radio', 360, 392), 700);
        });

        // slider — focus knob
        let dragging = false, sharpTimer = null;
        function setFromPoint(e) {
          const p = svgPoint(e);
          let ang = Math.atan2(p.y - 455, p.x - 625) * 180 / Math.PI + 90;
          ang = ((ang % 360) + 360) % 360;
          const v = Math.round(ang / 30) % 12;
          if (v === S.focus) return;
          S.focus = v; renderKnob(); renderEye();
          clearTimeout(sharpTimer);
          if (v === 7) sharpTimer = after(() => { say('the stars snap sharp.'); recover('slider', 625, 404); }, 500);
        }
        $('#knob').addEventListener('pointerdown', e => { identify('slider'); dragging = true; setFromPoint(e); e.preventDefault(); });
        listen(window, 'pointermove', e => { if (dragging) setFromPoint(e); });
        listen(window, 'pointerup', () => { dragging = false; });
        $('#knob').addEventListener('wheel', e => {
          identify('slider');
          e.preventDefault();
          S.focus = (S.focus + (e.deltaY > 0 ? 1 : 11)) % 12; renderKnob(); renderEye();
          clearTimeout(sharpTimer);
          if (S.focus === 7) sharpTimer = after(() => { say('the stars snap sharp.'); recover('slider', 625, 404); }, 500);
        }, { passive: false });
      }
    },

    // ------------------------------------------------ LIBRARY
    library: {
      title: 'LIBRARY',
      arrive: () => S.poster ? `paper and dust. your ${S.poster.name.toLowerCase()} hangs on the wall. the ceiling chart is ready for another.` : 'paper and dust. a star chart on the ceiling, a typewriter with no paper, a card catalog.',
      draw() {
        return `
        <path d="M40 520 H920"/>
        <rect x="60" y="24" width="600" height="212"/>
        ${T(70, 40, 'CEILING CHART · ' + S.catalog, 'id="chartName" class="tiny"')}
        ${starsIn(60, 24, 600, 212, 70, 3, 'faint')}
        <g id="chartBody">
          <path id="chartLines" stroke-width="1.2"/>
          ${CHART.map((_, i) => `<g class="hot obj pin" data-i="${i}"></g>`).join('')}
        </g>
        ${T(650, 40, '', 'id="pinCount" class="tiny" text-anchor="end"')}

        <!-- the poster: your constellation, kept -->
        <g id="poster"></g>

        <!-- card catalog (select) -->
        <rect x="70" y="290" width="160" height="230"/>
        ${[0, 1, 2, 3].map(r => [0, 1].map(c => (r === 1 && c === 0) ? '' :
          `<rect x="${78 + c * 74}" y="${300 + r * 55}" width="70" height="48"/><rect x="${106 + c * 74}" y="${330 + r * 55}" width="14" height="5"/>`).join('')).join('')}
        <g id="drawer" class="hot obj" data-label="card catalog drawer"></g>

        <!-- desk -->
        <path d="M290 400 H700 M310 400 V520 M680 400 V520"/>

        <!-- the star log: scenery now; the pins are the checkboxes -->
        <rect x="300" y="290" width="110" height="106" fill="#000"/>
        <rect x="410" y="290" width="110" height="106" fill="#000"/>
        ${T(312, 304, 'STAR LOG', 'class="tiny"')}
        <path d="M312 322 H398 M312 340 H390 M312 358 H396 M312 376 H380 M422 322 H506 M422 340 H498 M422 358 H504" class="faint"/>

        <!-- typewriter (text input) -->
        <g id="typer" class="hot obj" data-label="typewriter">
          ${hit(540, 240, 130, 160)}
          <g id="paperG" class="paper-slot">
            <rect id="paper" x="565" y="252" width="80" height="88" fill="#000"/>
            ${T(571, 270, 'NAME IT:', 'class="tiny"')}
            <text id="twText" x="571" y="300" class="small"></text>
            <text id="twCaret" x="571" y="300" class="small caret">*</text>
          </g>
          <rect x="550" y="336" width="110" height="12" fill="#000"/>
          <rect x="545" y="348" width="120" height="50" fill="#000"/>
          ${[0, 1, 2].map(r => Array.from({ length: 8 }, (_, k) => `<circle cx="${557 + k * 13 + r * 3}" cy="${360 + r * 12}" r="3"/>`).join('')).join('')}
        </g>

        ${nav('dome', 'door to the dome', `<rect x="845" y="420" width="55" height="100"/><circle cx="855" cy="472" r="3" class="solid"/>${T(836, 410, 'DOME →', 'class="small"')}`, [830, 396, 80, 124])}
        <g id="cards"></g>`;
      },
      bind() {
        // checkbox — every star on the ceiling chart is a checkbox: push a pin in, pull it out.
        // pins are joined by lines in the order you place them, drawing a constellation (six pins at most).
        // the nebula only takes a pin half-way (indeterminate) until it has been seen through the telescope.
        function renderChart() {
          CHART = CHARTS[S.catalog];
          $('#chartName').textContent = 'CEILING CHART · ' + S.catalog;
          $$('.pin').forEach(g => {
            const i = +g.dataset.i, [name, x, y] = CHART[i];
            g.dataset.label = 'pin · ' + name.toLowerCase();
            const order = S.path.indexOf(i), on = order >= 0;
            const head = on ? `<circle cx="${x}" cy="${y}" r="6" class="solid"/>` : `<circle cx="${x}" cy="${y}" r="6" fill="#000"/>`;
            g.innerHTML = `${hit(x - 26, y - 20, 52, 40)}${head}
              ${on ? `<text x="${x + 10}" y="${y - 7}" class="tiny star-lit">${order + 1}</text>` : ''}
              <text x="${x}" y="${y + 20}" text-anchor="middle" class="tiny star-lit">${on ? name : ''}</text>`;
          });
          // pins join in order; the sixth closes the loop back to the first
          $('#chartLines').setAttribute('d', S.path.map((i, k) => (k ? 'L' : 'M') + CHART[i][1] + ' ' + CHART[i][2]).join(' ') + (S.path.length === MAX_PINS ? ' Z' : ''));
          $('#pinCount').textContent = `PINS ${S.path.length}/${MAX_PINS}`;
        }
        function renderTyper() {
          $('#typer').classList.toggle('disabled', !S.paper);
          $('#typer').dataset.label = S.paper ? 'typewriter · name your constellation' : 'typewriter · no paper';
          $('#paperG').classList.toggle('fed', S.paper);
        }
        function renderPoster() {
          const P = S.poster;
          if (!P) {
            $('#poster').innerHTML = `<rect x="690" y="40" width="190" height="140" fill="#000" class="faint"/>${T(785, 114, 'EMPTY FRAME', 'class="tiny faint" text-anchor="middle"')}`;
            return;
          }
          // fit the constellation into the frame
          const xs = P.pts.map(p => p[0]), ys = P.pts.map(p => p[1]);
          const w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1;
          const k = Math.min(150 / w, 80 / h), ox2 = 785 - (Math.min(...xs) + w / 2) * k, oy2 = 98 - (Math.min(...ys) + h / 2) * k;
          const pp = P.pts.map(([x, y]) => [x * k + ox2, y * k + oy2]);
          $('#poster').innerHTML = `
            <rect x="690" y="40" width="190" height="140" fill="#000" stroke-width="2"/>
            <rect x="697" y="47" width="176" height="104"/>
            <path d="${pp.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')} Z" stroke-width="1"/>
            ${pp.map(([x, y]) => `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" style="font-size:12px">✦</text>`).join('')}
            ${T(785, 170, P.name, 'class="small" text-anchor="middle"')}`;
        }
        renderChart(); renderTyper(); renderPoster();

        $$('.pin').forEach(g => g.addEventListener('click', () => {
          const i = +g.dataset.i, name = CHART[i][0].toLowerCase();
          const at = S.path.indexOf(i);
          if (at >= 0) {
            identify('checkbox');
            S.path.splice(at, 1);
            say(`you pull the pin out of ${name}. the line closes up around it.`);
          } else if (S.path.length >= MAX_PINS) {
            identify('checkbox', `${MAX_PINS} pins at most`);
            say('the chart takes six pins at most. pull one to move it.');
            return;
          } else {
            identify('checkbox');
            S.path.push(i);
            say(S.path.length === 1 ? `pinned: ${name}. pin another and a line will run between them.` : `pinned: ${name}. the line runs on to it. ${S.path.length}/${MAX_PINS}.`);
          }
          const wasFed = S.paper;
          S.paper = S.path.length === MAX_PINS;
          renderChart(); renderTyper();
          if (S.paper && !wasFed) {
            say('six pins. the line closes back to the first: a constellation. paper feeds into the typewriter, so name what you drew.', 5000);
            recover('checkbox', null, null);
          } else if (!S.paper && wasFed) {
            tw.blur(); tw.value = ''; renderType();
            say('the paper slides back out. the constellation is unfinished.');
          }
        }));

        // select — card catalog drawer
        let open = false;
        function renderDrawer() {
          const x = open ? 70 : 78, y = open ? 349 : 355, w = open ? 86 : 70, h = open ? 56 : 48;
          $('#drawer').innerHTML = `${hit(76, 353, 74, 52)}
            <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" stroke-width="${open ? 2.5 : 1.5}"/>
            <text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" class="tiny">${S.catalog}</text>
            <text x="${x + w / 2}" y="${y + 38}" text-anchor="middle" class="small">${open ? '▴' : '▾'}</text>`;
          $('#cards').innerHTML = !open ? '' : CATALOGS.map((c, i) => `
            <g class="hot obj card" data-c="${c}" data-label="index card · ${c.toLowerCase()}">
              <rect x="${240 + i * 10}" y="${292 + i * 30}" width="128" height="26" fill="#000" stroke-width="${c === S.catalog ? 2.5 : 1.5}"/>
              <text x="${250 + i * 10}" y="${309 + i * 30}" class="small">${c === S.catalog ? '› ' : '  '}${c}</text></g>`).join('');
        }
        renderDrawer();
        $('#drawer').addEventListener('click', () => {
          identify('select');
          open = !open; renderDrawer();
          say(open ? 'the drawer slides out. index cards fan up.' : 'you push the drawer shut.');
        });
        $('#cards').addEventListener('click', e => {
          const card = e.target.closest('.card'); if (!card) return;
          const changed = card.dataset.c !== S.catalog;
          S.catalog = card.dataset.c; open = false; renderDrawer();
          if (changed) {
            // the chart rolls over to a new region: pins in progress (and any fed paper) are cleared
            const body = $('#chartBody');
            body.classList.add('swapping');
            after(() => {
              const hadPaper = S.paper;
              S.path = []; S.paper = false;
              if (hadPaper) { tw.blur(); tw.value = ''; renderType(); }
              renderChart(); renderTyper();
              body.classList.remove('swapping');
            }, 350);
            say(`you file under ${S.catalog.toLowerCase()}. the ceiling chart rolls over to a new stretch of sky.`);
          } else {
            say('you file under ' + S.catalog.toLowerCase() + '. the drawer slides shut.');
          }
          after(() => recover('select', 150, 268), 600);
        });

        // text input — typewriter
        const paper = $('#paperG'), text = $('#twText'), caret = $('#twCaret');
        function renderType() {
          text.textContent = tw.value;
          caret.setAttribute('x', 571 + tw.value.length * 7.3);
        }
        tw.value = '';
        renderType();
        $('#typer').addEventListener('click', () => {
          if (!S.paper) { identify('input', 'disabled: no paper'); say('no paper. finish a constellation on the ceiling chart first: six pins.'); return; }
          identify('input');
          tw.focus();
          $('#paper').setAttribute('stroke-width', 2.5);
          say('type a name for your constellation. return to hang it on the wall.', 5000);
        });
        listen(tw, 'input', () => {
          tw.value = tw.value.toUpperCase().replace(/[^A-Z0-9 \-]/g, '');
          if (tw.value.length > 10) {
            tw.value = tw.value.slice(0, 10);
            paper.classList.remove('jam'); void paper.getBBox(); paper.classList.add('jam');
            say('the ribbon jams. ten letters at most.');
          }
          renderType();
        });
        listen(tw, 'keydown', e => {
          if (e.key !== 'Enter') return;
          const v = tw.value.trim();
          if (!S.paper) return;
          if (!v) { say('the page is blank.'); return; }
          S.poster = { name: v, pts: S.path.map(i => [CHART[i][1], CHART[i][2]]), sky: pickSkySpot() };
          store.set('poster', S.poster);
          expose('const', v, { pts: S.poster.pts });
          paper.classList.add('filed');
          tw.blur();
          after(() => {
            paper.classList.remove('filed'); tw.value = ''; renderType();
            S.path = []; S.paper = false;
            renderChart(); renderTyper(); renderPoster();
            say(`${v.toLowerCase()} hangs on the wall now. the chart is clear for another. somewhere in the telescope's sky, it's up there too.`, 5000);
            recover('input', null, null);
          }, 900);
        });
        listen(tw, 'blur', () => { const p = $('#paper'); if (p) p.setAttribute('stroke-width', 1.5); });
      }
    },

    // ------------------------------------------------ DARKROOM
    darkroom: {
      title: 'DARKROOM',
      arrive: () => S.dry.some(d => Date.now() - d.t0 < DRY_MS)
        ? 'a single safelight. plates are still drying on the line.'
        : Object.keys(S.exposed).length
        ? 'a single safelight. ' + (Object.keys(S.exposed).length === 1 ? 'one exposed plate waits' : Object.keys(S.exposed).length + ' exposed plates wait') + ' in the rack.'
        : 'a single safelight. the plate rack is empty: nothing has been exposed yet.',
      draw() {
        return `
        <path d="M40 520 H920"/>
        <path d="M480 0 V40"/>
        <path d="M455 40 H505 L494 70 H466 Z" class="solid"/>
        <circle cx="480" cy="92" r="70" fill="url(#dots2)" class="glow" stroke="none"/>
        <path d="M120 380 H840 M140 380 V520 M820 380 V520"/>
        <!-- the drying line -->
        <path d="M596 110 H940" stroke-width="1"/>
        ${T(598, 102, 'DRYING LINE', 'class="tiny"')}
        <g id="line"></g>
        <!-- the rack: one slot per exposed plate -->
        <path d="M160 300 V376 M280 300 V376" class="faint"/>
        ${T(164, 296, 'EXPOSED PLATES', 'class="tiny"')}
        <g id="rack"></g>
        <rect id="moving" class="moving" x="170" y="300" width="100" height="16" fill="#000" opacity="0" pointer-events="none"/>
        <rect x="390" y="355" width="180" height="25" fill="#000"/>
        ${T(398, 398, 'DEVELOPER', 'class="tiny"')}
        <text id="swirl" x="480" y="372" text-anchor="middle" class="small"></text>
        <path d="M400 355 L380 320 M560 355 L580 320" class="faint dash"/>
        <rect x="370" y="130" width="220" height="190" fill="#000"/>
        <text id="plateName" x="372" y="124" class="tiny">PLATE</text>
        <g id="rows"></g>
        ${['DEV', 'FIX', 'STOP'].map((b, i) => `<rect x="${672 + i * 46}" y="322" width="28" height="56"/><rect x="${680 + i * 46}" y="308" width="12" height="14"/>${T(672 + i * 46, 396, b, 'class="tiny"')}`).join('')}
        ${nav('dome', 'door to the dome', `<rect x="50" y="420" width="55" height="100"/><circle cx="95" cy="472" r="3" class="solid"/>${T(46, 410, '← DOME', 'class="small"')}`, [40, 396, 80, 124])}
        <g id="lb"></g>`;
      },
      bind() {
        let busy = false;
        const GLYPH = { eclipse: '●', const: '⋆', sky: '✧' };
        function renderRack() {
          const plates = Object.values(S.exposed);
          if (!plates.length) {
            $('#rack').innerHTML = `<g class="hot obj disabled" id="rackEmpty" data-label="plate rack · empty">${hit(160, 300, 120, 80)}
              ${T(220, 342, 'NO EXPOSED PLATES', 'class="tiny" text-anchor="middle"')}</g>`;
            $('#rackEmpty').addEventListener('click', () => {
              identify('progress', 'disabled: nothing to develop');
              say('no exposed plates. expose something first: the sky, an eclipse, a constellation.');
            });
            return;
          }
          $('#rack').innerHTML = plates.map((p, i) => `
            <g class="hot obj slide" data-k="${p.kind}" data-label="exposed plate · ${esc(p.label.toLowerCase())} · develop it">
              ${hit(166, 300 + i * 19, 108, 18)}
              <rect x="170" y="${301 + i * 19}" width="100" height="16" fill="#000"/>
              ${T(176, 313 + i * 19, p.label.slice(0, 15), 'class="tiny"')}
            </g>`).join('');
          $$('.slide').forEach(g => g.addEventListener('click', () => develop(g.dataset.k, +[...$$('.slide')].indexOf(g))));
        }
        // the drying line: a developed plate hangs wet (dithered, dripping) and clears over DRY_MS, even while you're away.
        // dry plates can be taken down and read on the light box; wet ones can't be touched yet.
        const wetness = d => Math.max(0, 1 - (Date.now() - d.t0) / DRY_MS);
        function renderLine() {
          $('#line').innerHTML = S.dry.map((d, i) => {
            const x = 604 + i * 56, w = wetness(d);
            return `<g class="hot obj hang ${w > 0 ? 'disabled' : ''}" data-id="${d.id}" data-label="${esc(d.label.toLowerCase())} plate · ${w > 0 ? 'still wet' : 'dry · take it down'}">
              ${hit(x - 4, 104, 52, 92)}
              <path d="M${x + 22} 110 V120" stroke-width="1"/><rect x="${x + 18}" y="106" width="8" height="7" class="solid"/>
              <rect x="${x}" y="120" width="44" height="38" fill="#000"/>
              <rect class="wet" x="${x}" y="120" width="44" height="38" fill="url(#dots2)" stroke="none" opacity="${w.toFixed(2)}" style="transition:opacity 1s linear"/>
              <path class="drip" d="M${x + 12} 160 V166 M${x + 30} 160 V170" stroke-width="1" opacity="${w > 0 ? 1 : 0}" style="transition:opacity .6s"/>
              <rect x="${x}" y="120" width="44" height="38" fill="none"/>
              ${T(x + 22, 145, GLYPH[d.kind], 'text-anchor="middle"')}
              ${T(x + 22, 184, d.short, 'class="tiny" text-anchor="middle"')}
            </g>`;
          }).join('');
          $$('.hang').forEach(g => g.addEventListener('click', () => takeDown(+g.dataset.id)));
        }
        // tick: let the line dry in place without redrawing it
        const dryTick = setInterval(() => {
          if (!$('#line')) return clearInterval(dryTick);
          $$('.hang').forEach(g => {
            const d = S.dry.find(q => q.id === +g.dataset.id); if (!d) return;
            const w = wetness(d), wasWet = g.classList.contains('disabled');
            g.querySelector('.wet').setAttribute('opacity', w.toFixed(2));
            if (wasWet && w === 0) {
              g.classList.remove('disabled');
              g.querySelector('.drip').setAttribute('opacity', 0);
              g.dataset.label = `${d.label.toLowerCase()} plate · dry · take it down`;
              say(`the ${d.label.toLowerCase()} plate is dry. take it down to look.`);
            }
          });
        }, 1000);
        cleanups.push(() => clearInterval(dryTick));

        function takeDown(id) {
          const d = S.dry.find(q => q.id === id); if (!d) return;
          const w = wetness(d);
          if (w > 0) {
            identify('progress', 'disabled: still drying');
            say(`still wet. about ${Math.ceil(w * DRY_MS / 1000)} more seconds.`);
            return;
          }
          identify('progress', 'complete: the result can be looked at again');
          let side;
          if (d.kind === 'sky') {
            const got = d.data.caught;
            side = [{ t: `CAUGHT ${String(got.length).padStart(2, '0')}/12`, c: 'tiny' },
              ...NAMED.map(st => got.includes(st.n) ? { t: '✦ ' + st.n, c: 'small', color: FILTERS[st.f].color } : { t: '· ———', c: 'small', dim: true })];
          } else if (d.kind === 'eclipse') side = [{ t: 'TOTALITY', c: 'tiny' }, { t: 'exposed from the roof', c: 'small' }, { t: 'by the plate camera.', c: 'small' }];
          else side = [{ t: 'CONSTELLATION', c: 'tiny' }, { t: '6 stars, loop closed.', c: 'small' }, { t: 'named by you.', c: 'small' }];
          $('#lb').innerHTML = `<g id="lbox" style="cursor:pointer">
            <rect x="0" y="0" width="960" height="600" fill="#000" opacity=".86" stroke="none"/>
            <rect x="150" y="56" width="660" height="410" fill="#000"/>
            <text x="172" y="86" class="tt-title">${esc(d.label)}</text>
            <rect x="166" y="100" width="316" height="300" fill="none" class="faint"/>
            <g transform="translate(174 106) scale(1.6)">${d.rows.map((r, k) => `<text x="0" y="${(k + 1) * 12.4}" class="small" xml:space="preserve" style="white-space:pre">${esc(r)}</text>`).join('')}${plateMarks(d.marks || [], 0, 0, undefined, 12)}</g>
            ${side.map((l, k) => `<text x="514" y="${116 + k * 22}" class="${l.c}" ${l.dim ? 'opacity=".45"' : ''} ${l.color ? `style="fill:${l.color}"` : ''}>${esc(l.t)}</text>`).join('')}
            ${T(480, 446, 'CLICK OR ESC TO HANG IT BACK', 'class="tiny" text-anchor="middle"')}
          </g>`;
          say(d.kind === 'sky' ? `the sky as it was: ${d.data.caught.length} of 12 named.` : `you hold the ${d.label.toLowerCase()} plate up to the light.`);
          const close = () => { $('#lb').innerHTML = ''; S.keyTrap = null; S.trap = null; };
          $('#lbox').addEventListener('click', close);
          S.trap = 'lightbox';
          S.keyTrap = e => { if (e.key === 'Escape') { close(); return true; } return false; };
        }
        renderRack(); renderLine();

        function develop(kind, slot) {
          identify('progress');
          if (busy) { say('one plate at a time.'); return; }
          const p = S.exposed[kind]; if (!p) return;
          busy = true;
          delete S.exposed[kind];
          renderRack();
          $('#rows').innerHTML = '';
          $('#plateName').textContent = 'PLATE · ' + p.label;
          const mv = $('#moving');
          mv.setAttribute('y', 301 + slot * 19);
          mv.setAttribute('opacity', 1);
          requestAnimationFrame(() => { mv.style.transform = `translate(240px, ${55 - slot * 19}px)`; });
          say(`you slide the ${p.label.toLowerCase()} plate into the developer.`);
          // indeterminate: the developer swirls while the image hasn't started to show
          const sw = ['~ ≈ ~ ≈ ~', '≈ ~ ≈ ~ ≈', '· ~ ≈ ~ ·', '~ · ~ · ~'];
          let k = 0;
          const swirl = setInterval(() => { const el = $('#swirl'); if (!el) return clearInterval(swirl); el.textContent = sw[k++ % sw.length]; }, 160);
          cleanups.push(() => clearInterval(swirl));
          const rows = plateRows(p);
          after(() => {
            clearInterval(swirl); $('#swirl').textContent = '';
            mv.setAttribute('opacity', 0); mv.style.transform = '';
            // determinate: the image comes up one row at a time
            let row = 0;
            (function next() {
              $('#rows').insertAdjacentHTML('beforeend', `<text x="382" y="${152 + row * 12.4}" class="small" xml:space="preserve" style="white-space:pre">${esc(rows[row])}</text>${plateMarks(rows.marks, 382, 140, row)}`);
              row++;
              if (row < PROWS) after(next, 280);
              else {
                busy = false;
                const short = p.kind === 'sky' ? p.data.caught.length + '/12' : p.kind === 'eclipse' ? 'ECLIPSE' : p.label.slice(0, 7);
                // sky plates accumulate so you can compare them; the others replace their own kind
                S.dry = S.dry.filter(d => d.kind === 'sky' || d.kind !== p.kind)
                  .concat({ id: ++plateSeq, kind: p.kind, label: p.label, short, rows, marks: rows.marks, data: p.data, t0: Date.now() }).slice(-LINE_MAX);
                renderLine();
                say(`the plate clears: ${p.kind === 'eclipse' ? 'the black disc and its corona' : p.kind === 'sky' ? `the sky over the dome, ${p.data.caught.length} of 12 named` : 'your constellation, ' + p.label.toLowerCase()}. it goes up on the line, dripping. it needs half a minute to dry.`);
                after(() => recover('progress', null, null), 500);
              }
            })();
          }, 1300);
        }
      }
    },

    // ------------------------------------------------ ROOF
    roof: {
      title: 'ROOF · WEATHER MAST',
      arrive: () => S.stars.size
        ? `wind. ${S.stars.size === 1 ? 'one star you caught burns' : S.stars.size + ' stars you caught burn'} overhead. linger on one.`
        : 'wind. the whole sky, but none of it named yet. what you catch in the telescope shows up here.',
      draw() {
        return `
        ${starsIn(0, 0, 960, 450, 150, 11, 'faint')}
        ${NAMED.map((st, i) => {
          const [x, y] = roofAt(st), got = S.stars.has(st.n);
          return got
            ? `<text class="rstar got" data-i="${i}" x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle" style="font-size:18px;fill:${FILTERS[st.f].color}">✦</text>`
            : `<text class="rstar" data-i="${i}" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" opacity=".5">·</text>`;
        }).join('')}
        <g id="rtip"></g>

        <g id="moon" class="hot obj" data-label="the moon">
          ${hit(130, 70, 80, 80)}
          <circle cx="170" cy="110" r="34" fill="#000"/>
          <circle cx="160" cy="100" r="6"/><circle cx="182" cy="120" r="4"/><circle cx="176" cy="96" r="2.5"/>
        </g>

        <g id="mast" class="hot obj" data-label="weather mast">
          ${hit(810, 160, 100, 320)}
          <path d="M860 470 V210 M840 300 H880 M846 300 L860 270 L874 300"/>
          <g class="spin2"><path d="M830 200 H890 M860 170 V230"/><circle cx="830" cy="200" r="5"/><circle cx="890" cy="200" r="5"/><circle cx="860" cy="170" r="5"/><circle cx="860" cy="230" r="5"/></g>
          <path d="M840 248 H880 M880 242 L890 248 L880 254"/>
        </g>
        <g id="cam" class="hot obj" data-label="plate camera · expose the sky">
          ${hit(606, 360, 70, 112)}
          <path d="M641 420 L618 470 M641 420 L664 470 M641 420 V470"/>
          <rect x="622" y="396" width="38" height="24" fill="#000"/>
          <path d="M632 396 L636 378 H646 L650 396" fill="#000"/>
          <rect id="camFlash" x="636" y="372" width="10" height="5" class="solid" opacity="0" style="transition:opacity .5s"/>
        </g>
        <text id="camLbl" x="616" y="490" class="tiny">PLATE CAMERA</text>
        ${T(780, 500, 'WIND 12kn  NNE', 'class="tiny"')}
        ${T(780, 514, 'BARO 1013  ↘', 'class="tiny"')}

        <path d="M0 470 H960"/>
        ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 60 + 10}" y="452" width="30" height="18"/>`).join('')}
        ${nav('dome', 'ladder down to the dome', `<path d="M80 480 V600 M110 480 V600 M80 505 H110 M80 530 H110 M80 555 H110 M80 580 H110"/>${T(122, 540, 'DOME ↓', 'class="small"')}`, [70, 476, 110, 124])}`;
      },
      bind() {
        // tooltip — linger on a star in the roof's sky and a card opens with what's known about it.
        // caught stars tell you everything; uncaught ones are too faint to name from up here.
        let active = null, linger = null, told = false;
        function wrap(text, n) {
          const words = text.split(' '), lines = [''];
          words.forEach(w => { if ((lines[lines.length - 1] + ' ' + w).trim().length > n) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim(); });
          return lines;
        }
        function show(i) {
          identify('tooltip');
          const st = NAMED[i], got = S.stars.has(st.n), [x, y] = roofAt(st);
          const f = STAR_FACTS[st.n];
          const lines = got
            ? [{ t: st.n, c: 'tt-title' }, { t: `${f[0]} · ABOUT ${f[1]} LIGHT-YEARS`, c: 'tiny' },
               ...wrap(f[2], 38).map(t => ({ t, c: 'small' })), { t: 'CAUGHT THROUGH ' + FILTERS[st.f].name, c: 'tiny', color: FILTERS[st.f].color }]
            : [{ t: 'UNNAMED', c: 'tt-title' }, { t: 'too faint to name from up here.', c: 'small' }, { t: 'the telescope could resolve it.', c: 'small' }];
          const W = 300, H = 18 + lines.length * 17;
          const bx = x + 20 + W > 940 ? x - 20 - W : x + 20, by = Math.min(Math.max(y - H / 2, 10), 440 - H);
          $('#rtip').innerHTML = `<g class="tipcard">
            <rect x="${bx}" y="${by}" width="${W}" height="${H}" fill="#000"/>
            <path d="M${bx > x ? bx : bx + W} ${(by + H / 2).toFixed(1)} L${(bx > x ? x + 8 : x - 8).toFixed(1)} ${y.toFixed(1)}" stroke-width="1"/>
            ${lines.map((l, k) => `<text x="${bx + 12}" y="${by + 22 + k * 17}" class="${l.c}" ${l.color ? `style="fill:${l.color}"` : ''}>${esc(l.t)}</text>`).join('')}
          </g>`;
          if (!told) { told = true; after(() => recover('tooltip', null, null), 600); }
        }
        function hide() { $('#rtip').innerHTML = ''; }
        // plate camera: photographs the sky overhead as it stands, so the darkroom can show your progress
        $('#cam').addEventListener('click', e => {
          e.stopPropagation();
          identify('progress', 'source: exposes a plate to develop');
          const caught = NAMED.filter(st => S.stars.has(st.n)).map(st => st.n);
          const n = String(caught.length).padStart(2, '0');
          expose('sky', `SKY ${n}/12`, { caught });
          const f = $('#camFlash'); f.setAttribute('opacity', 1); after(() => f.setAttribute('opacity', 0), 250);
          say(caught.length
            ? `the shutter clicks. a plate of the sky, ${caught.length} of 12 named, waits in the darkroom.`
            : 'the shutter clicks. nothing named yet, but the plate will remember that too.');
        });
        listen(svg, 'pointermove', e => {
          if (modalOpen) return;
          const p = svgPoint(e);
          let best = null, bd = 26;
          NAMED.forEach((st, i) => { const [x, y] = roofAt(st), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
          if (best === active) return;
          clearTimeout(linger);
          if (active !== null) hide();
          active = best;
          if (best !== null) linger = after(() => show(best), 400);
        });

        $('#mast').addEventListener('click', () => say('the anemometer spins. barometer falling. weather, for another night.'));

        // modal — the eclipse
        let modalOpen = false;
        $('#moon').addEventListener('click', () => {
          if (!modalOpen) identify('modal');
          if (modalOpen) return;
          modalOpen = true;
          if (active !== null) { hide(); active = null; }
          // the modal's camera stands in for the roof's while the eclipse is on
          ['#cam', '#camLbl'].forEach(q => { const el = $(q); if (el) el.style.visibility = 'hidden'; });
          const showCam = () => ['#cam', '#camLbl'].forEach(q => { const el = $(q); if (el) el.style.visibility = ''; });
          svg.insertAdjacentHTML('beforeend', `
            <g id="modal">
              <rect id="ovl" x="0" y="0" width="960" height="600" fill="#000" opacity=".86" stroke="none"/>
              <rect x="0" y="0" width="960" height="600" fill="url(#dots)" opacity=".12" stroke="none" pointer-events="none"/>
              <circle cx="480" cy="230" r="100" stroke-dasharray="2 7" stroke-width="2"/>
              <circle cx="480" cy="230" r="80" fill="#000"/>
              <circle cx="470" cy="215" r="10"/><circle cx="500" cy="250" r="7"/>
              <circle id="shadow" class="slide" cx="300" cy="230" r="82" fill="#000"/>
              <text id="totText" x="480" y="360" text-anchor="middle" class="small" style="transition:opacity .4s">TOTALITY. NOTHING ELSE MOVES.</text>
              <g class="hot obj choice sel" data-c="observe" data-label="plate camera · expose the eclipse">
                ${hit(300, 384, 150, 96)}
                <g id="glass" class="slide">
                  <rect x="350" y="426" width="50" height="32" fill="#000"/>
                  <path d="M362 426 L367 404 H383 L388 426" fill="#000"/>
                  <rect id="eclFlash" x="368" y="398" width="14" height="5" class="solid" opacity="0" style="transition:opacity .5s"/>
                </g>
                <text x="375" y="494" text-anchor="middle" class="tiny">PLATE CAMERA</text>
              </g>
              <g class="hot obj choice" data-c="away" data-label="close your eyes · look away (esc)">
                ${hit(520, 384, 150, 96)}
                <text id="eye" x="595" y="432" text-anchor="middle" style="font-size:32px">(◉)</text>
                <text x="595" y="494" text-anchor="middle" class="tiny">CLOSE YOUR EYES</text>
              </g>
            </g>`);
          requestAnimationFrame(() => requestAnimationFrame(() => { const sh = $('#shadow'); if (sh) sh.style.transform = 'translateX(180px)'; }));
          say('the earth’s shadow slides across the moon.');
          $('#ovl').addEventListener('click', () => say('nothing else moves during totality. choose.'));
          let sel = 0;
          const choices = () => [...$$('.choice')];
          function focusChoice(i) { sel = i; choices().forEach((c, k) => c.classList.toggle('sel', k === i)); }
          // you answer by acting: raise the plate camera to the moon, or close your eyes
          let deciding = false;
          function close(kind) {
            if (deciding) return;
            deciding = true;
            if (kind === 'observe') {
              $('#totText').style.opacity = 0;
              $('#glass').style.transform = 'translate(105px, -80px)';
              after(() => { const f = $('#eclFlash'); if (f) { f.setAttribute('opacity', 1); after(() => f.setAttribute('opacity', 0), 300); } }, 1700);
              expose('eclipse', 'ECLIPSE');
              say('you raise the plate camera to the black disc. the shutter clicks on the corona: a plate waits in the darkroom.');
              after(() => {
                const m = $('#modal'); if (m) m.remove(); showCam();
                modalOpen = false; S.keyTrap = null;
                say('the light comes back. the eclipse is on a plate now.');
                recover('modal', 170, 172);
              }, 2600);
            } else {
              // cancel: everything fades to black while it passes, then the rooftop fades back in
              $('#eye').textContent = '(—)';
              svg.insertAdjacentHTML('beforeend', '<rect id="blackout" x="-200" y="-200" width="1360" height="1000" fill="#000" stroke="none" opacity="0" style="transition:opacity 1.2s ease"/>');
              const bo = $('#blackout');
              requestAnimationFrame(() => requestAnimationFrame(() => bo.setAttribute('opacity', 1)));
              say('you close your eyes. it passes without you, and nothing is kept.');
              after(() => {
                const m = $('#modal'); if (m) m.remove(); showCam();
                bo.setAttribute('opacity', 0);
                after(() => {
                  bo.remove();
                  modalOpen = false; S.keyTrap = null;
                  say('you open your eyes. the moon is ordinary again.');
                  recover('modal', 170, 172);
                }, 1300);
              }, 2600);
            }
          }
          choices().forEach((c, k) => {
            c.addEventListener('click', e => { e.stopPropagation(); close(c.dataset.c); });
            c.addEventListener('pointerenter', () => focusChoice(k));
          });
          S.keyTrap = e => {
            if (e.key === 'Escape') { close('away'); return true; }
            if (e.key === 'Tab' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); focusChoice(sel ? 0 : 1); return true; }
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(sel ? 'away' : 'observe'); return true; }
            e.preventDefault(); return true;
          };
        });
      }
    }
  };

  // =====================================================================
  //  ENGINE
  // =====================================================================
  function go(name) {
    clearRoom();
    S.room = name;
    const R = ROOMS[name];
    svg.innerHTML = DEFS + R.draw();
    titleEl.textContent = '── ' + R.title + ' ──';
    $$('[data-go]').forEach(g => g.addEventListener('click', () => go(g.dataset.go)));
    R.bind();
    hoverLabel = '';
    sayNow(R.arrive(), 4200);
  }

  let isOpen = false;
  function enter(id, x, y, room) {
    world.style.setProperty('--x', x + 'px');
    world.style.setProperty('--y', y + 'px');
    S.found = store.get('found', {});
    S.lastUsed = null;
    updateCount();
    go(room || byId[id].room);
    world.setAttribute('aria-hidden', 'false');
    document.body.classList.add('in-world');
    requestAnimationFrame(() => requestAnimationFrame(() => world.classList.add('open')));
    isOpen = true;
  }

  function exit(id, x, y) {
    if (!isOpen) return;
    isOpen = false;
    clearRoom();
    world.style.setProperty('--x', x + 'px');
    world.style.setProperty('--y', y + 'px');
    document.body.classList.remove('in-world');
    if (ORRERY.onReturn) ORRERY.onReturn(id);
    requestAnimationFrame(() => world.classList.remove('open'));
    world.setAttribute('aria-hidden', 'true');
    setTimeout(() => { if (!isOpen) svg.innerHTML = ''; }, 800);
  }

  document.getElementById('daylight').addEventListener('click', e => {
    if (S.trap === 'lightbox') S.keyTrap({ key: 'Escape' });
    else if (S.keyTrap) { say('nothing else moves during totality. choose.'); return; }
    exit(S.lastUsed, e.clientX, e.clientY);
  });
  window.addEventListener('keydown', e => {
    if (!isOpen) return;
    if (S.keyTrap && S.keyTrap(e)) return;
    if (e.key === 'Escape') exit(S.lastUsed, innerWidth - 60, innerHeight - 24);
  });

  ORRERY.enter = enter;
  ORRERY.enterRoom = (room, x, y) => enter(null, x, y, room);
  ORRERY.exit = exit;
  ORRERY.go = go; // handy for debugging: ORRERY.go('roof')
  updateCount();
})();
