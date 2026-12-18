// ORRERY/UI — component data shared by the docs and the world.
window.ORRERY = window.ORRERY || {};

ORRERY.components = [
  {
    id: 'button', n: '01', name: 'Button', job: 'Do one thing, right now.',
    room: 'shed', where: 'the generator shed', token: '[ START ]',
    states: [['[ START ]', 'default'], ['[>START<]', 'hover'], ['[█START█]', 'active'], ['[ ░░░░░ ]', 'disabled']],
    specs: [['height', '1 row + 1px border'], ['padding', '0 1ch'], ['press', '340ms'], ['label', 'uppercase, verb']],
    note: "Press duration matched to the generator's catch: 340ms."
  },
  {
    id: 'toggle', n: '02', name: 'Toggle', job: 'Flip between two states that stay put.',
    room: 'dome', where: 'the dome', token: '[····●] on',
    states: [['[○····] off', 'off'], ['[····●] on', 'on'], ['[░░░░░]', 'disabled']],
    specs: [['track', '6ch'], ['travel', '4ch'], ['ratio', '1:4'], ['transition', 'steps(4)']],
    note: 'Track width taken from the shutter slit, 1:4.'
  },
  {
    id: 'checkbox', n: '03', name: 'Checkbox', job: 'Mark any number of things, each on its own.',
    room: 'library', where: 'the library', token: '[x] Vega',
    states: [['[ ]', 'unchecked'], ['[x]', 'checked'], ['[~]', 'indeterminate'], ['[░]', 'disabled']],
    specs: [['box', '3ch'], ['gap', '1ch'], ['group', 'independent']],
    note: 'The indeterminate glyph is a nebula. Some things are only half seen.'
  },
  {
    id: 'radio', n: '04', name: 'Radio group', job: 'Pick exactly one from a visible set.',
    room: 'dome', where: 'the dome', token: '(•) Red',
    states: [['( )', 'unselected'], ['(•)', 'selected'], ['(░)', 'disabled']],
    specs: [['glyph', '3ch, round'], ['group', 'exactly one'], ['keys', '← → to move']],
    note: 'Radios are round because the lenses were.'
  },
  {
    id: 'slider', n: '05', name: 'Slider', job: 'Pick a value along a continuous range.',
    room: 'dome', where: 'the dome', token: '|──────●────|',
    states: [['|──●───────|', 'low'], ['|───────●──|', 'high'], ['|░░░░░░░░░░|', 'disabled']],
    specs: [['track', '24ch'], ['steps', '12'], ['thumb', '1ch']],
    note: '12 steps: one per full turn of the focus knob.'
  },
  {
    id: 'input', n: '06', name: 'Text input', job: 'Put your own words in.',
    room: 'library', where: 'the library', token: '> NAME_',
    states: [['> UNNAMED', 'placeholder'], ['> VEG█', 'focus'], ['> ????????!', 'error']],
    specs: [['caret blink', '1.2s'], ['max length', '10 chars'], ['case', 'upper']],
    note: 'Caret blink: 1.2s, the period of a variable star the keeper tracked.'
  },
  {
    id: 'select', n: '07', name: 'Select', job: "Pick one from a set that's hidden until opened.",
    room: 'library', where: 'the library', token: '[ MESSIER ▾ ]',
    states: [['[ MESSIER ▾ ]', 'closed'], ['[ MESSIER ▴ ]', 'open'], ['[ ░░░░░░░ ▾ ]', 'disabled']],
    specs: [['max height', '4 options'], ['open', 'click or ↓'], ['option', '1 row']],
    note: 'Max list height: one drawer.'
  },
  {
    id: 'tooltip', n: '08', name: 'Tooltip', job: 'Show a little information when you get close.',
    room: 'roof', where: 'the roof', token: '┌ Lyra ┐',
    states: [['Lyra', 'resting'], ['Lyra ┌ α Lyrae ┐', 'shown']],
    specs: [['delay', '400ms'], ['offset', '1 row'], ['dismiss', 'on leave']],
    note: 'Hover delay 400ms: about how long it takes your eyes to adjust to the dark.'
  },
  {
    id: 'modal', n: '09', name: 'Modal', job: 'Stop everything until you answer.',
    room: 'roof', where: 'the roof', token: '[ OBSERVE ]',
    states: [['░░[ ? ]░░', 'open'], ['[ ESC ]', 'dismiss']],
    specs: [['overlay', '0.86'], ['focus', 'trapped'], ['escape', 'Esc closes']],
    note: 'Overlay opacity 0.86: totality.'
  },
  {
    id: 'progress', n: '10', name: 'Progress bar', job: 'Show how far along something is.',
    room: 'darkroom', where: 'the darkroom', token: '[##########]',
    states: [['[####······]', 'determinate'], ['[·~≈~·~≈~··]', 'indeterminate'], ['[##########]', 'complete']],
    specs: [['cells', '20'], ['fill', 'by row'], ['label', 'percent, right']],
    note: 'Progress fills by row, the way the plates developed.'
  }
];

ORRERY.byId = Object.fromEntries(ORRERY.components.map(c => [c.id, c]));

ORRERY.store = {
  get(k, d) { try { const v = localStorage.getItem('orrery.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('orrery.' + k, JSON.stringify(v)); } catch (e) {} }
};
