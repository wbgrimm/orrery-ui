// ASTRAL/UI — component data shared by the docs and the world.
window.ORRERY = window.ORRERY || {};

ORRERY.components = [
  {
    id: 'button', n: '01', name: 'Button', object: 'Generator start lever', job: 'Do one thing, right now.',
    room: 'shed', where: 'the generator shed', rest: 'idle', act: 'pressed',
    states: [['idle', 'default'], ['hover', 'hover · leans in'], ['pressed', 'active · 340ms'], ['locked', 'disabled · padlocked']],
    specs: [['throw', '150°'], ['press', '340ms, then springs back'], ['action', 'starts the generator'], ['disabled', 'padlock while running']],
    note: "Press duration matched to the generator's catch: 340ms."
  },
  {
    id: 'toggle', n: '02', name: 'Toggle', object: 'Dome shutter switch', job: 'Flip between two states that stay put.',
    room: 'dome', where: 'the dome', rest: 'off', act: 'on',
    states: [['off', 'off · closed'], ['on', 'on · open'], ['disabled', 'disabled · no power']],
    specs: [['positions', '2 (O / C)'], ['holds', 'until flipped again'], ['travel', 'steps(4)'], ['needs', 'generator power']],
    note: 'Track width taken from the shutter slit, 1:4.'
  },
  {
    id: 'checkbox', n: '03', name: 'Checkbox', object: 'Star pins in the ceiling chart', job: 'Mark any number of things, each on its own.',
    room: 'library', where: 'the library', rest: 'empty', act: 'traced',
    states: [['empty', 'unchecked · empty holes'], ['pinned', 'checked · joined in order'], ['traced', 'six · the loop closes']],
    specs: [['group', 'independent pins'], ['maximum', '6 pins'], ['lines', 'trace in the order pinned'], ['sixth pin', 'closes the loop'], ['undo', 'pull the pin']],
    note: 'Six pins at most. The keeper never drew a sky with more.'
  },
  {
    id: 'radio', n: '04', name: 'Radio group', object: 'Telescope filter wheel', job: 'Pick exactly one from a visible set.',
    room: 'dome', where: 'the dome', rest: 'clear', act: 'red',
    states: [['clear', 'selected · clear'], ['red', 'selected · red'], ['locked', 'disabled · no power']],
    specs: [['lenses', '4'], ['seated', 'exactly one, at the top'], ['marker', 'v over the eyepiece'], ['needs', 'generator power']],
    note: 'Radios are round because the lenses were.'
  },
  {
    id: 'slider', n: '05', name: 'Slider', object: 'Focus knob', job: 'Pick a value along a continuous range.',
    room: 'dome', where: 'the dome', rest: 'low', act: 'sharp',
    states: [['low', '03 / 12 · near'], ['sharp', '08 / 12 · middle'], ['high', '11 / 12 · far']],
    specs: [['steps', '12'], ['input', 'drag or scroll'], ['each step', 'brings a different depth into focus'], ['readout', 'the eyepiece']],
    note: '12 steps: one per full turn of the focus knob.'
  },
  {
    id: 'input', n: '06', name: 'Text input', object: 'Typewriter', job: 'Put your own words in.',
    room: 'library', where: 'the library', rest: 'empty', act: 'typing',
    states: [['nopaper', 'disabled · no paper'], ['empty', 'placeholder'], ['typing', 'focus · typing'], ['jammed', 'error · ribbon jams']],
    specs: [['enabled', 'when the chart has 6 pins'], ['caret', 'a star, blinks 1.2s'], ['max length', '10'], ['submit', 'return hangs a poster']],
    note: 'Caret blink: 1.2s, the period of a variable star the keeper tracked.'
  },
  {
    id: 'select', n: '07', name: 'Select', object: 'Card catalog drawer', job: "Pick one from a set that's hidden until opened.",
    room: 'library', where: 'the library', rest: 'closed', act: 'open',
    states: [['closed', 'closed · shows value'], ['open', 'open · cards fan out']],
    specs: [['options', '4 cards: summer, orion, dipper, cassiopeia'], ['value', 'label on the drawer'], ['close', 'pick a card'], ['changes', 'what the ceiling chart shows']],
    note: 'Max list height: one drawer.'
  },
  {
    id: 'tooltip', n: '08', name: 'Tooltip', object: 'Stars over the roof', job: 'Show a little information when you get close.',
    room: 'roof', where: 'the roof', rest: 'resting', act: 'shown',
    states: [['resting', 'resting'], ['shown', 'shown · a card']],
    specs: [['delay', '400ms'], ['radius', '26px'], ['content', 'name, distance, one fact'], ['dismiss', 'move away']],
    note: 'Hover delay 400ms: about how long it takes your eyes to adjust to the dark.'
  },
  {
    id: 'modal', n: '09', name: 'Modal', object: 'Eclipse', job: 'Stop everything until you answer.',
    room: 'roof', where: 'the roof', rest: 'full', act: 'totality',
    states: [['full', 'closed'], ['totality', 'open · everything stops'], ['observe', 'confirm · something is kept'], ['eyes', 'cancel · fade out, nothing kept (esc)']],
    specs: [['overlay', '0.86'], ['focus', 'trapped'], ['confirm', 'raise the plate camera'], ['cancel', 'close your eyes · Esc'], ['result', 'confirm keeps a record']],
    note: 'Overlay opacity 0.86: totality.'
  },
  {
    id: 'progress', n: '10', name: 'Progress bar', object: 'Photographic plates', job: 'Show how far along something is.',
    room: 'darkroom', where: 'the darkroom', rest: 'half', act: 'swirl',
    states: [['empty', 'disabled · nothing to develop'], ['swirl', 'indeterminate · working'], ['half', 'determinate · 4/8'], ['done', 'complete · hung to dry']],
    specs: [['source', 'plates you exposed'], ['indeterminate', 'developer swirls'], ['determinate', 'one row at a time'], ['complete', 'hung on the line']],
    note: 'Progress fills by row, the way the plates developed.'
  }
];

// 11: a composite, documented in daylight only by what it's made of
ORRERY.instrument = {
  id: 'instrument', n: '11', name: 'Instrument', object: 'Composite · specimen not shown', job: 'Two components, working as one.',
  where: 'the dome', rest: 'closed',
  states: [['closed', 'shutter closed'], ['nopower', 'disabled · no power'], ['unknown', '— · not shown in daylight']],
  specs: [['built from', '04 radio group + 05 slider'], ['field', '1.2°'], ['requires', 'power, an open shutter'], ['specimen', 'not shown in daylight']],
  note: 'The eyepiece only ever shows what is above the dome.'
};

ORRERY.byId = Object.fromEntries(ORRERY.components.map(c => [c.id, c]));

ORRERY.store = {
  get(k, d) { try { const v = localStorage.getItem('orrery.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('orrery.' + k, JSON.stringify(v)); } catch (e) {} }
};
// recovered notes (and the instrument's unlock) last one visit: a reload starts the count at 0/10
try { ['found', 'scopeUsed'].forEach(k => localStorage.removeItem('orrery.' + k)); } catch (e) {}
