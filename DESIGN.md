# ORRERY/UI — Design Concept

A design-system website that is secretly two worlds.

- **The Docs** (daytime): a plain, white-paper, monospace design-system site. Specs, states, tokens. Almost boring, on purpose.
- **The Observatory** (night): a black-and-white, vector + ASCII point-and-click adventure. Every component in the docs exists here as a physical object.

Clicking a live example in the docs drops you into the room where that component's object lives. Using an object in the world sends you back to the docs page for that component, and the page has changed a little: a new footnote from the world.

---

## 1. Context: whose design system is this?

`ORRERY/UI v0.3` is the interface kit built by the last keeper of **Meridian Observatory**, a small mountaintop observatory that also runs a weather mast. The keeper worked alone, at night, in the dark, so the kit is minimal, monochrome and readable by red lamplight.

The docs never say this outright. They give hints:

- Token names are a little odd: `--sky`, `--chalk`, `--lamp`, `--plate`.
- Spec values are oddly exact, and later footnotes explain them (e.g. a 1.2s caret blink).
- "Last updated: 41 nights ago."
- A single small `*` in the page corner that never moves, until you've been inside.
- Footnotes pile up as you explore, and the plain kit slowly turns into a record of a place.

---

## 2. The two layers

| | The Docs | The Observatory |
|---|---|---|
| Time | Day | Night |
| Palette | Black ink on white | White lines on black (inverted) |
| Rendering | Monospace text, ASCII borders | Vector line-art + ASCII glyph detail |
| Navigation | Scroll, sidebar | Point-and-click, room to room |
| Voice | Spec sheet | Keeper's notes, silence, sounds |

**Crossing over:** going into the world inverts the page: white paper turns to night sky, and the ASCII border of the component box becomes the outline of the room. Coming back does the reverse. The object's line-art collapses back into the plain component (e.g. the generator lever folds into `[ START ]`).

---

## 3. Components (core 10)

| # | Component | Job |
|---|---|---|
| 1 | Button | Do one thing, right now |
| 2 | Toggle | Flip between two states that stay put |
| 3 | Checkbox | Mark any number of things, each on its own |
| 4 | Radio group | Pick exactly one from a visible set |
| 5 | Slider | Pick a value along a continuous range |
| 6 | Text input | Put your own words in |
| 7 | Select | Pick one from a set that's hidden until opened |
| 8 | Tooltip | Show information when you get close |
| 9 | Modal | Stop everything until you answer |
| 10 | Progress bar | Show how far along something is |

---

## 4. The Observatory: rooms

```
                 [ ROOF / WEATHER MAST ]
                           |
                        ladder
                           |
   [ LIBRARY ] ------- [ DOME ] ------- [ DARKROOM ]
                           |
                      stairs down
                           |
                  [ GENERATOR SHED ]
```

| Room | Holds | Feel |
|---|---|---|
| Generator shed | Button | Cold, mechanical, the place where everything starts |
| Dome | Toggle, Radio, Slider | The heart: the telescope, the sky, the slit in the roof |
| Library | Checkbox, Text input, Select | Paper, drawers, ledgers, a typewriter |
| Darkroom | Progress | Near-black, a single safelight, glass plates |
| Roof / weather mast | Tooltip, Modal | Open sky, wind, the edge of the world |

**Soft dependency (optional):** the generator powers the dome motors. Until you start it, the dome objects show their **disabled** state in-world (shutter jammed, wheel locked). This lets the world teach component states, not just components.

---

## 5. Component → object mappings

Each entry gives the object, how the interaction plays, how the component's **states** show up in the world, and the footnote that appears in the docs when you return.

### 1. Button → Generator start lever
*Generator shed*
- **Interaction:** pull the lever down. The generator coughs, ASCII exhaust puffs `~ ~ ~`, and bulbs flicker on room by room up the map.
- **States:** hover, the lever trembles · active, it's held down · disabled, a padlock is looped through it · focus, a chalk circle drawn around it.
- **Docs footnote:** *"Press duration matched to the generator's catch: 340ms."*

### 2. Toggle → Dome shutter
*Dome*
- **Interaction:** throw the switch and the shutter slides open, showing a strip of star field. Throw it again and it closes. The state stays put, which is the whole point of a toggle.
- **States:** on = sky visible · off = ceiling panels · disabled = no power, the motor hums but won't move.
- **Docs footnote:** *"Track width taken from the shutter slit, 1:4."*

### 3. Checkbox → Star log ledger
*Library*
- **Interaction:** a ledger of named stars. Tick one and it lights on the ceiling chart overhead. Tick any number, each on its own.
- **States:** checked = `[x]` + star lit · unchecked = `[ ]` · **indeterminate** = a nebula: a fuzzy patch, "partially observed."
- **Docs footnote:** *"Indeterminate glyph is a nebula. Some things are only half seen."*

### 4. Radio group → Telescope filter wheel
*Dome*
- **Interaction:** rotate the wheel. Only one lens can sit in front of the eyepiece at a time, so the exclusivity is physical. Each filter changes the view through a different **dither pattern** (dots, hatching, crosshatch), since there's no color.
- **States:** selected = lens seated with a click · unselected = in the wheel · disabled = wheel locked (no power).
- **Docs footnote:** *"Radios are round because the lenses were."*

### 5. Slider → Focus knob
*Dome (eyepiece view)*
- **Interaction:** turn the knob to move the star field from blur (`. : ·  ∙`) to sharp (`* + ✦`). There's a sweet spot, plus over-focus past it.
- **States:** track = knob scale · thumb = knob pointer · detents = ticks on the brass ring.
- **Docs footnote:** *"12 steps: one per full turn of the focus knob."*

### 6. Text input → Typewriter (naming a star)
*Library*
- **Interaction:** a typewriter beside an unnamed entry in the catalog. Type a name and the carriage moves. Return files the card, and the name appears on the ceiling chart beside a new star.
- **States:** empty = blank card + placeholder "UNNAMED" · focus = paper fed in · caret = a blinking star · error = the ribbon jams (e.g. name too long).
- **Docs footnote:** *"Caret blink: 1.2s, the period of a variable star the keeper tracked."*

### 7. Select → Card catalog drawer
*Library*
- **Interaction:** a closed drawer shows only its label (the current value). Pull it open and the cards fan up (the options). Pick one and the drawer slides shut showing your choice.
- **States:** closed = label · open = cards fanned · hover = card lifts · keyboard = flick through with arrows.
- **Docs footnote:** *"Max list height: one drawer."*

### 8. Tooltip → Constellation labels
*Roof*
- **Interaction:** sweep the cursor across the open sky. When you get close to a group of stars, faint lines join them and a name types itself in beside them. Move away and it fades.
- **States:** hidden · revealing (lines draw in) · shown · delay = how long you have to linger.
- **Docs footnote:** *"Hover delay 400ms: about how long it takes your eyes to adjust."*

### 9. Modal → Eclipse
*Roof (seen from the dome too, if the shutter is open)*
- **Interaction:** the moon slides across the sun's disk and everything outside the corona goes dark. Nothing else can be touched. You get one choice, written in the corona: `[ OBSERVE ]` or `[ LOOK AWAY ]`. Either one ends it. Esc = look away.
- **States:** overlay = totality · focus trap = you can't leave the corona · dismiss = the light returns.
- **Docs footnote:** *"Overlay opacity 0.86: totality."*

### 10. Progress bar → Developing a photographic plate
*Darkroom*
- **Interaction:** slide a glass plate into the developer tray. An image of the night sky appears row by row in ASCII, top to bottom, and fills in under the safelight.
- **States:** determinate = rows filled / total · indeterminate = the fixer swirling · complete = plate lifted, dripping, a finished star field.
- **Docs footnote:** *"Progress fills in rows, the way the plate developed."*

---

## 6. Moving between the worlds

1. **Docs → World:** clicking any live example inverts the page and drops you into the room that holds that component's object, looking straight at it.
2. **Exploring:** move room to room by clicking doorways, ladders and stairs. Objects respond to hover the way their components do.
3. **World → Docs:** fully completing any object's interaction collapses it back into the plain component and returns you to *that component's* docs entry, with its footnote revealed.
4. **Memory:** found footnotes persist between visits (local storage). The docs page can show a quiet count, e.g. `notes recovered: 3/10`.

So you might enter through the Select, wander to the darkroom, develop a plate, and come back out on the Progress bar page. That's the "two worlds in one" loop.

---

## 7. Visual language

- **Colors:** two only, `#000` and `#fff`. Gray only ever comes from **dithering** (dot and hatch patterns), never from a gray hex.
- **Type:** one monospace family for everything. Sizes snap to a character grid.
- **Lines:** 1px vector strokes for structure (rooms, objects). ASCII glyphs for texture and life (stars, steam, sparks, grain).
- **Motion:** stepped, not smooth. Things move in character-cell increments, like a terminal redrawing.
- **Sound (optional):** sparse: the lever clunk, the shutter motor, the typewriter, wind on the roof.

---

## 8. Open thread: weather

The observatory has a weather mast on the roof. Not designed yet, just a promising option:

- Weather as a **global state layer**: clouds drift across the dome view, rain streaks the library window, wind changes the roof.
- Weather as **alternate component skins**: a storm front as a second Modal, the barometer as a second Progress, the anemometer as a second Slider.
- Weather as **the reason things are disabled**: you can't open the shutter in a storm.

---

## 9. Build notes (first pass)

- Plain HTML / CSS / JS, no framework needed to start. SVG for room line-art, real text for ASCII so it stays crisp and selectable.
- Hosted on GitHub Pages from the repo.
- Suggested structure:
  ```
  /index.html        ← the Docs
  /world/            ← room scenes + object interactions
  /css/  /js/        ← shared tokens, transition, state
  DESIGN.md          ← this file
  ```
