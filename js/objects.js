// ORRERY/UI — the objects. These ARE the design system's components.
// Each draws one object in one state as an SVG string, in ink on paper (docs side).
// Classes: .bgf = paper fill (occludes what's behind), .inkf = ink fill. Strokes use currentColor.
window.ORRERY = window.ORRERY || {};

(function () {
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const T = (x, y, s, a = '') => `<text x="${x}" y="${y}" ${a}>${esc(s)}</text>`;
  const svg = (inner, vb = '0 0 200 160') => `<svg class="obj-svg" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const DITHER = 'url(#d-dither)', HATCH = 'url(#d-hatch)';

  // deterministic star rows for the plate
  const PLATE = (() => {
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 8 }, () => Array.from({ length: 16 }, () => { const v = r(); return v > .93 ? '*' : v > .87 ? '+' : v > .74 ? '.' : ' '; }).join(''));
  })();

  const D = {
    // 01 BUTTON — the generator start lever
    button(state = 'idle') {
      const rot = state === 'pressed' ? 120 : state === 'hover' ? -18 : -30;
      const locked = state === 'locked';
      return svg(`
        <rect x="85" y="96" width="30" height="46" class="bgf"/>
        <g class="arm-d" data-m style="transform:rotate(${rot}deg)">
          <path d="M100 100 V34"/><circle cx="100" cy="26" r="8" class="inkf"/>
        </g>
        <circle cx="100" cy="100" r="3.5" class="inkf"/>
        ${locked ? `<path d="M96 122 V117 A4 4 0 0 1 104 117 V122"/><rect x="93" y="122" width="14" height="11" class="inkf"/><circle cx="100" cy="127.5" r="1.3" class="bgf" stroke="none"/>` : ''}
        ${T(100, 158, locked ? 'LOCKED · RUNNING' : 'PULL TO START', 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    },

    // 02 TOGGLE — the dome shutter switch
    toggle(state = 'off') {
      const on = state === 'on', dead = state === 'disabled';
      return svg(`
        <rect x="80" y="22" width="40" height="100" class="bgf"/>
        ${dead ? `<rect x="80" y="22" width="40" height="100" fill="${DITHER}" stroke="none"/>` : ''}
        <rect x="80" y="22" width="40" height="100"/>
        <rect x="87" y="90" width="26" height="26" class="inkf knob" data-m style="transform:translateY(${on ? -60 : 0}px)"/>
        ${T(130, 40, 'O', 'class="lbl"')}${T(130, 116, 'C', 'class="lbl"')}
        ${T(100, 150, dead ? 'SHUTTER · NO POWER' : on ? 'SHUTTER · OPEN' : 'SHUTTER · CLOSED', 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    },

    // 03 CHECKBOX — star pins in the ceiling chart; pins join in the order placed, six close the loop
    checkbox(state = 'empty') {
      const P = [[48, 46], [82, 30], [126, 40], [152, 74], [118, 102], [64, 92], [100, 66], [168, 34]];
      const order = state === 'pinned' ? [0, 1] : state === 'traced' ? [0, 1, 2, 3, 4, 5] : [];
      const d = order.map((i, k) => (k ? 'L' : 'M') + P[i][0] + ' ' + P[i][1]).join(' ') + (order.length === 6 ? ' Z' : '');
      return svg(`
        <rect x="20" y="14" width="160" height="108" class="bgf"/>
        <rect x="20" y="14" width="160" height="108"/>
        ${T(30, 112, '·', 'class="lbl"')}${T(170, 112, '+', 'class="lbl"')}${T(40, 70, '·', 'class="lbl"')}
        ${d ? `<path d="${d}" stroke-width="1.2"/>` : ''}
        ${P.map(([x, y], i) => order.includes(i)
          ? `<circle cx="${x}" cy="${y}" r="5" class="inkf"/>${T(x + 7, y - 5, String(order.indexOf(i) + 1), 'class="lbl"')}`
          : `<circle cx="${x}" cy="${y}" r="5" class="bgf"/>`).join('')}
        ${T(100, 150, state === 'traced' ? 'SIX PINS · LOOP CLOSED' : state === 'pinned' ? 'TWO PINS · ONE LINE' : 'CEILING CHART', 'class="lbl cap" text-anchor="middle"')}`);
    },

    // 04 RADIO — the filter wheel
    radio(state = 'clear') {
      const sel = { clear: 0, red: 1, oiii: 2, locked: 0 }[state] ?? 0;
      const L = ['C', 'R', 'O', 'H'], N = ['CLEAR', 'RED', 'OIII', 'H-ALPHA'];
      const cx = 100, cy = 78;
      const lenses = L.map((k, i) => {
        const a = ((i - sel) * 90 - 90) * Math.PI / 180, x = cx + 30 * Math.cos(a), y = cy + 30 * Math.sin(a);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" class="bgf" stroke-width="${i === sel ? 3 : 1.5}"/>${T(x.toFixed(1), (y + 4).toFixed(1), k, 'class="lbl" text-anchor="middle"')}`;
      }).join('');
      return svg(`
        ${T(100, 22, 'v', 'class="lbl" text-anchor="middle"')}
        <circle cx="${cx}" cy="${cy}" r="48" class="bgf"/>
        ${state === 'locked' ? `<circle cx="${cx}" cy="${cy}" r="48" fill="${DITHER}" stroke="none"/>` : ''}
        <circle cx="${cx}" cy="${cy}" r="48"/>
        <circle cx="${cx}" cy="${cy}" r="3" class="inkf"/>${lenses}
        ${T(100, 150, state === 'locked' ? 'FILTER · LOCKED' : 'FILTER · ' + N[sel], 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    },

    // 05 SLIDER — the focus knob
    slider(state = 'low') {
      const v = { low: 2, sharp: 7, high: 10 }[state] ?? 2;
      const cx = 100, cy = 74;
      const ticks = Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * Math.PI / 180;
        return `M${(cx + 38 * Math.cos(a)).toFixed(1)} ${(cy + 38 * Math.sin(a)).toFixed(1)} L${(cx + 46 * Math.cos(a)).toFixed(1)} ${(cy + 46 * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      const star = state === 'sharp' ? '✦' : state === 'low' ? '∙' : '·';
      return svg(`
        <path d="${ticks}"/>
        <circle cx="${cx}" cy="${cy}" r="32" class="bgf"/><circle cx="${cx}" cy="${cy}" r="32"/>
        <path d="M${cx} ${cy} V${cy - 26}" stroke-width="3" transform="rotate(${v * 30} ${cx} ${cy})"/>
        <circle cx="${cx}" cy="${cy}" r="4" class="inkf"/>
        ${T(160, 30, star, 'text-anchor="middle" style="font-size:' + (state === 'sharp' ? 20 : 14) + 'px"')}
        ${T(100, 150, 'FOCUS ' + String(v + 1).padStart(2, '0') + '/12', 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    },

    // 06 TEXT INPUT — the typewriter
    input(state = 'empty') {
      const text = state === 'typing' ? 'LYR' : state === 'jammed' ? 'ANDROMEDA!' : '';
      const jam = state === 'jammed', none = state === 'nopaper';
      return svg(`
        <g ${jam ? 'transform="translate(4 0)"' : ''} ${none ? 'display="none"' : ''}>
          <rect x="68" y="14" width="64" height="70" class="bgf"/><rect x="68" y="14" width="64" height="70"/>
          ${T(74, 28, 'NAME:', 'class="lbl"')}
          ${state === 'empty' ? T(74, 52, 'UNNAMED', 'class="lbl" opacity=".45"') : T(74, 52, text, 'class="lbl"')}
          ${state === 'typing' ? T(74 + text.length * 6.2, 52, '*', 'class="lbl caret"') : ''}
        </g>
        <rect x="50" y="82" width="100" height="10" class="bgf"/><rect x="50" y="82" width="100" height="10"/>
        <rect x="44" y="92" width="112" height="40" class="bgf"/><rect x="44" y="92" width="112" height="40"/>
        ${[0, 1].map(r => Array.from({ length: 7 }, (_, k) => `<circle cx="${58 + k * 14 + r * 4}" cy="${104 + r * 13}" r="3.2"/>`).join('')).join('')}
        ${none ? `<rect x="44" y="92" width="112" height="40" fill="${DITHER}" stroke="none"/>` : ''}
        ${T(100, 150, none ? 'NO PAPER · FINISH THE CHART' : jam ? 'RIBBON JAMMED · 10 MAX' : state === 'typing' ? 'NAMING THE CONSTELLATION' : 'TYPEWRITER', 'class="lbl cap" text-anchor="middle"')}`);
    },

    // 07 SELECT — the card catalog drawer
    select(state = 'closed') {
      const open = state === 'open';
      const C = ['SUMMER', 'ORION', 'DIPPER'];
      const cards = open ? C.map((c, i) => `<rect x="${58 + i * 6}" y="${8 + i * 18}" width="84" height="16" class="bgf" stroke-width="${i === 0 ? 2.5 : 1.5}"/>${T(64 + i * 6, 20 + i * 18, (i === 0 ? '› ' : '  ') + c, 'class="lbl" xml:space="preserve"')}`).join('') : '';
      return svg(`
        <rect x="52" y="64" width="96" height="76" class="bgf"/><rect x="52" y="64" width="96" height="76"/>
        <rect x="60" y="112" width="38" height="22"/><rect x="102" y="112" width="38" height="22"/>
        <rect x="${open ? 54 : 60}" y="${open ? 66 : 72}" width="${open ? 92 : 80}" height="${open ? 40 : 34}" class="bgf" stroke-width="${open ? 2.5 : 1.5}"/>
        ${T(100, open ? 84 : 88, 'SUMMER', 'class="lbl" text-anchor="middle"')}
        ${T(100, open ? 100 : 101, open ? '▴' : '▾', 'class="lbl" text-anchor="middle"')}
        ${cards}
        ${T(100, 156, open ? 'DRAWER · OPEN' : 'DRAWER · CLOSED', 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    },

    // 08 TOOLTIP — a star over the roof; linger and a card opens with what's known about it
    tooltip(state = 'resting') {
      const on = state === 'shown';
      // one star, no scattered background: the live area's dot grid already reads as sky
      return svg(`
        ${T(on ? 40 : 100, 84, '✦', 'text-anchor="middle" style="font-size:28px"')}
        ${on ? `<path d="M52 74 L62 68"/>
          <rect x="62" y="40" width="132" height="56" class="bgf"/><rect x="62" y="40" width="132" height="56"/>
          ${T(70, 57, 'VEGA', 'style="font-size:12px;font-weight:800"')}
          ${T(70, 72, 'LYRA · ABOUT 25 LY', 'class="lbl"')}
          ${T(70, 86, 'once the pole star…', 'class="lbl"')}` : ''}
        ${T(100, 150, on ? 'A CARD AFTER 400MS' : 'LINGER NEAR A STAR', 'class="lbl cap" text-anchor="middle"')}`);
    },

    // 09 MODAL — the eclipse
    modal(state = 'full') {
      const dark = state !== 'full';
      return svg(`
        ${dark ? `<rect x="0" y="0" width="200" height="132" fill="${DITHER}" stroke="none"/>` : ''}
        ${dark ? `<circle cx="100" cy="58" r="44" class="bgf" stroke-dasharray="2 5" stroke-width="2"/>` : ''}
        <circle cx="100" cy="58" r="34" class="bgf"/>
        ${dark ? `<circle cx="100" cy="58" r="35" class="inkf"/>` : `<circle cx="90" cy="48" r="5"/><circle cx="110" cy="68" r="3.5"/>`}
        ${state === 'observe' ? `<rect x="62" y="28" width="76" height="60" class="bgf"/><rect x="62" y="28" width="76" height="60" fill="${HATCH}" stroke="none"/><circle cx="100" cy="58" r="22" stroke-dasharray="2 4" stroke-width="2" class="bgf"/><circle cx="100" cy="58" r="16" class="inkf"/><rect x="62" y="28" width="76" height="60"/><path d="M100 88 V104"/>` : ''}
        ${dark && state !== 'observe' ? `<rect x="26" y="108" width="34" height="20" class="bgf"/><rect x="26" y="108" width="34" height="20" fill="${HATCH}"/>${T(160, 124, state === 'eyes' ? '(—)' : '(◉)', 'text-anchor="middle" style="font-size:16px"')}` : ''}
        ${T(100, 150, state === 'full' ? 'THE MOON · CLICK IT' : state === 'observe' ? 'GLASS RAISED · OBSERVE' : state === 'eyes' ? 'EYES CLOSED · ESC' : 'TOTALITY · CHOOSE', 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    },

    // 10 PROGRESS — a photographic plate developing row by row
    progress(state = 'half') {
      if (state === 'empty') return svg(`
        <rect x="40" y="14" width="120" height="96" class="bgf"/><rect x="40" y="14" width="120" height="96" fill="${DITHER}" stroke="none"/><rect x="40" y="14" width="120" height="96"/>
        <rect x="56" y="118" width="88" height="14" class="bgf"/><rect x="56" y="118" width="88" height="14"/>
        ${T(100, 152, 'NO EXPOSED PLATES', 'class="lbl cap" text-anchor="middle"')}`);
      const n = { swirl: 0, half: 4, done: 8 }[state] ?? 4;
      const rows = PLATE.slice(0, n).map((r, i) => `<text x="46" y="${30 + i * 10}" class="lbl" xml:space="preserve">${esc(r)}</text>`).join('');
      return svg(`
        <rect x="40" y="14" width="120" height="96" class="bgf"/><rect x="40" y="14" width="120" height="96"/>
        ${rows}
        <rect x="56" y="118" width="88" height="14" class="bgf"/><rect x="56" y="118" width="88" height="14"/>
        ${state === 'swirl' ? T(100, 129, '~ ≈ ~ ≈ ~', 'class="lbl" text-anchor="middle"') : ''}
        ${T(100, 152, state === 'swirl' ? 'DEVELOPING…' : `PLATE · ${n}/8 ROWS`, 'class=\"lbl cap\" text-anchor=\"middle\"')}`);
    }
  };

  // 11 INSTRUMENT — a composite. in daylight it shows only a shuttered, blank eyepiece.
  D.instrument = function (state = 'closed') {
    const dead = state === 'nopower', unknown = state === 'unknown';
    return svg(`
      <circle cx="100" cy="70" r="54" class="bgf"/>
      <circle cx="100" cy="70" r="54" fill="${DITHER}" stroke="none" opacity="${unknown ? 1 : .5}"/>
      <circle cx="100" cy="70" r="54"/>
      ${unknown ? T(100, 76, '?', 'text-anchor="middle" style="font-size:22px"') : `
      <rect x="62" y="34" width="76" height="72" class="bgf"/>
      <rect x="62" y="34" width="76" height="72" fill="${HATCH}" stroke="none"/>
      <rect x="62" y="34" width="76" height="72"/>
      ${dead ? `<rect x="62" y="34" width="76" height="72" fill="${DITHER}" stroke="none"/>` : ''}`}
      ${T(100, 150, unknown ? 'SPECIMEN · NOT SHOWN IN DAYLIGHT' : dead ? 'NO POWER' : 'SHUTTER CLOSED', 'class="lbl cap" text-anchor="middle"')}`);
  };

  ORRERY.draw = D;
})();
