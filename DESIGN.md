# ORRERY/UI — Design Concept

A design-system website that is secretly two worlds.

- **The Docs** (daytime): a plain, white-paper, monospace design-system site. Specs, states, tokens. Almost boring, on purpose.
- **The Observatory** (night): a black-and-white, vector + ASCII point-and-click adventure. Every component in the docs exists here as a physical object.

Clicking a live example in the docs drops you into the room where that component's object lives. **The object is the component**: it has the component's job and its states. Using it recovers that component's footnote on the spot. You leave by daylight (button or Esc) whenever you like, and land on the docs page of the last thing you used, where the recovered note types itself in.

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

**Crossing over:** going into the world inverts the page: white paper turns to night sky, opening out from where you clicked. **Coming back:** the daylight exit is always available. It closes the night around you and lands you on the last component you used.

**The signal color:** one color, orange-red `#ff4a1c`. Usable objects (and doors, ladders) rest in white like the scenery and **turn orange when you hover them**, in the world and in the docs. A disabled object (no power, padlocked) never lights up.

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
- **Interaction:** pull the lever. It holds down for 340ms (pressed), springs back, and the generator starts. Power resets each visit.
- **States:** default, orange · hover, the lever trembles · active, held down 340ms · disabled, while the generator runs an interlock padlocks the lever and it turns white and dashed.
- **Docs footnote:** *"Press duration matched to the generator's catch: 340ms."*

### 2. Toggle → Dome shutter
*Dome*
- **Interaction:** throw the switch and the shutter slides open, showing a strip of star field. Throw it again and it closes. The state stays put, which is the whole point of a toggle.
- **States:** on = sky visible · off = ceiling panels · disabled = no power, the motor hums but won't move.
- **Docs footnote:** *"Track width taken from the shutter slit, 1:4."*

### 3. Checkbox → Star pins in the ceiling chart
*Library*
- **Interaction:** the ceiling chart is a wide, two-dimensional field of twelve stars laid out roughly as in the summer sky (Lyra, Cygnus, Aquila), so pins can make real shapes. Every star on it is a checkbox: push a pin in, pull it out, each on its own. Pins are **joined by lines in the order you place them**, so checking stars draws a constellation. **Six pins at most**; a seventh is refused.
- **States:** unchecked = empty hole · checked = a filled pin (no stem), numbered in order, with the line running to it.
- **Completes:** the sixth pin closes the loop back to the first, finishing the constellation as a closed shape, and feeds paper into the typewriter. The poster and the telescope copy are closed shapes too.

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

### 6. Text input → Typewriter (naming your constellation)
*Library*
- **Interaction:** the typewriter has **no paper (disabled)** until the ceiling chart holds a finished six-pin constellation. Then paper rises in: type a name (10 letters max) and press Return. The constellation and its name are **framed as a poster on the library wall** (saved across reloads), and the chart clears for another; a new poster replaces the old one. Your constellation also appears in the telescope's sky, at a **random spot chosen when you name it** (saved with the poster; never in the opening view or on top of Mars, the nebula or the hydrogen cloud). The telescope tells you when you've found it.
- **States:** disabled = no paper · placeholder · focus = typing, a blinking star for a caret · error = the ribbon jams past 10 letters.

### 7. Select → Card catalog drawer
*Library*
- **Interaction:** a closed drawer shows only its label (the current value). Pull it open and four cards fan out; pick one and the drawer slides shut with your choice. **The selection decides what the ceiling chart shows**: each card is a region of sky with its own twelve stars, in their rough real shapes. A select changing another component's options:

  | Card | Chart |
  |---|---|
  | SUMMER | Vega, Deneb, Altair, Albireo… (Lyra, Cygnus, Aquila) |
  | ORION | Betelgeuse, Rigel, the belt, Sirius, Procyon, Aldebaran |
  | DIPPER | the Big Dipper's seven, Polaris, Thuban, Kochab, Cor Caroli |
  | CASSIOPEIA | the W, with Cepheus, Perseus and Andromeda neighbors |

  Switching regions fades the chart over and clears pins in progress (and any fed paper).
- **States:** closed = label · open = cards fanned · hover = card lifts.

### 8. Tooltip → Stars over the roof
*Roof*
- **Interaction:** the roof's sky shows the twelve named telescope stars, mapped from where they sit in the telescope's sky. **Stars you've collected burn in the color of the filter that caught them**; the rest are faint dots. Linger near one (400ms) and a card opens beside it, then closes when you move away:
  - *Caught:* name · constellation · distance in light-years · one real fact · "caught through" its filter.
  - *Uncaught:* "unnamed. too faint to name from up here. the telescope could resolve it."
  This gives the telescope hunt a second layer: what you catch, you can then learn about.
- **States:** resting · shown (a card) · dismiss on leave.

### 9. Modal → Eclipse
*Roof (seen from the dome too, if the shutter is open)*
- **Interaction:** click the moon. The earth's shadow slides across it and everything else goes dark; nothing else can be touched. You answer by acting, and the two answers are **confirm and cancel**:
  - **Confirm: raise the plate camera.** The shutter clicks on the corona: **a plate of the eclipse is exposed** and waits in the darkroom.
  - **Cancel: close your eyes** (or Esc). Everything fades to black while it passes, then the rooftop fades back in. Nothing is kept.
- **States:** overlay = totality · focus trap = you can't leave the corona · confirm keeps a record · cancel dismisses.
- **Docs footnote:** *"Overlay opacity 0.86: totality."*

### 10. Progress bar → Developing photographic plates
*Darkroom*
- **Interaction:** what you do around the observatory **exposes plates**: confirming the eclipse, using the roof's plate camera (a record of the sky and the stars you've found so far), naming a constellation. They wait in the darkroom's rack, labeled (ECLIPSE, SKY 05/12, your constellation's name). Slide one into the developer:
  - **Indeterminate:** the developer swirls while nothing has shown yet.
  - **Determinate:** the actual image comes up one row at a time in ASCII: the eclipse's black disc and corona, the sky over the dome with every star you'd found marked ✦ in the color of its filter, or your constellation's closed shape.
  - **Complete:** the plate goes up on the drying line, wet. It dries over 30 seconds, even while you're in other rooms; the dither fades and the drips stop. A wet plate can't be touched ("still wet. about N more seconds"). A dry one can be taken down and read on the **light box**: the full image, plus what it records. Click or Esc hangs it back.
- **Roof plate camera:** photographs the sky over the dome as it stands. Caught stars are marked ✦, uncaught ones faint, and the plate is labeled with your count (SKY 05/12). On the light box, a sky plate lists the names you'd found when you took it. Sky plates accumulate on the line (up to six, oldest down first), so you can line up your progress through the telescope game; other kinds replace their own.
- **States:** disabled = the rack is empty, or a plate is still wet ("no exposed plates. expose something first") · indeterminate · determinate · complete.
- **Docs footnote:** *"Progress fills by row, the way the plates developed."*

---

### The telescope (a composite instrument)
*In the docs it's entry **11 · Instrument**, a composite of the radio group and slider. In daylight it's deliberately withheld: a shuttered, blank eyepiece; "specimen not shown in daylight"; a field note that stays redacted until you've looked through the telescope. Clicking it drops you into the dome. Nothing in the docs names the telescope or the star hunt.*

*The dome's small eyepiece is a live miniature of wherever the telescope is pointed (same stars, same depth focus, collected stars in their colors), and dark while the shutter is closed. There's no filter texture over it: instead, **its outer ring is the color of the filter the radio group has seated**.*

*Dome. Needs power and the shutter open.*

The centerpiece isn't one of the ten components. It's built from two of them: the **filter wheel (radio group)** and the **focus knob (slider)**. That's a lesson in composition: real interfaces are made of components working together.

- **In the dome:** with the shutter closed it stays white and inert. Once the shutter is open, hovering the telescope or the eyepiece inset lights it in the **seated filter's color**: Clear `#ffe7a3` (starlight), Red `#ff3b30`, OIII `#2fe0c5`, H-alpha `#ff2f7d`.
- **Looking through:** a full-screen eyepiece. The **sky stays white on black**; the instrument is drawn in the filter's color, in two layers. The **ring** (circle, crosshair, center circle) *fades* to a new filter color; the **panel** outside it *cuts* instantly. The panel's controls are **the same objects as in the dome**: the filter wheel (click a lens to rotate it into place) and the focus knob (drag it, or scroll anywhere), captioned FILTER · RADIO GROUP and FOCUS · SLIDER and kept in sync with the dome. Drag or use the arrow keys to look around, scroll or use −/+ to focus, and Esc to step back.
- **Depth:** the sky has **12 layers**, one per focus setting, like real stars at different distances. A star is sharpest when the focus matches its layer and softens the further away you turn, through the same stages as the dome eyepiece (`·` → `∙` → `+` → `*` → `✦`). Far-off layers dim. Blur is shown only by smaller, dimmer glyphs, never by circles. Turning the knob sweeps a plane of sharpness through the sky.
- **Twelve named stars, each centered on a layer but sharp across a range of focus:** five stay collectable across 3 focus settings (their layer ±1), four across 2, and three only on their own layer. The panel's layer line counts how many uncollected stars are sharp at the current focus (`✦ 2 TO FIND`, `✓ ALL FOUND`, `NONE SHARP`).
- **Named stars, one per layer (original note):** each surfaces faintly one step before its layer (no ring) and is **collectable only on its own layer**, the only time it gets a pulsing ring. **To collect: aim.** Pan the sky until the star's pulsing ring sits inside the large **aiming circle** at the center, with the star on the current layer and the filter matching the ring's color, then hold it there about a second. The aiming circle thickens while it's locked on, and a line traces around the star's ring; drifting off cancels. Releasing a drag with a star nearly inside the circle eases it the rest of the way. The cursor never collects anything: hover it and it takes the filter's color, shows its name, and **STARS 0/12** at the top counts up. Each star also needs a **specific filter**: its pulsing ring glows in that filter's color (three stars per filter), so the ring tells you both *now* and *how*. With the wrong filter seated, hovering says which filter it needs. **A collected star keeps the color of the filter that caught it**, so the finished sky is a color-coded record of how you found everything.

  | Filter | Stars |
  |---|---|
  | Clear (pale gold) | Vega, Deneb, Altair |
  | Red | Albireo, Sheliak, Gienah |
  | OIII (teal) | ε Lyrae, Sadr, Alshain |
  | H-alpha (rose) | Fawaris, Sulafat, Tarazed |

  The panel shows `LAYER n · ✦ UNFOUND / ✓ NAME`. **Collected stars always show**, full size `✦` with their name in their filter's color, at every focus and under every filter. They last for the page load only: a reload resets the sky to 0/12 (handy for testing). Vega sits in the opening view on the starting layer.
- **Filters reveal things** under the crosshair:
  - Red: Mars's markings and polar cap (needs sharp focus)
  - OIII: the ring of the planetary nebula NGC 6826
  - H-alpha: the IC 1396 hydrogen cloud

  The star you named on the typewriter is up there too.
- **Shared state:** filter and focus inside the telescope are the same as on the wheel and knob in the dome.

## 6. Moving between the worlds

1. **Docs → World:** clicking any live example inverts the page and drops you into the room that holds that component's object, looking straight at it.
2. **Exploring:** move room to room by clicking doorways, ladders and stairs. Objects respond to hover the way their components do.
3. **Recovering:** using an object recovers its footnote on the spot. The status line names it and the counter ticks up. You can recover several per visit.
4. **World → Docs:** daylight (button or Esc) is always available and returns you to the docs entry of the *last component you used*, with its footnote typing in.
4. **Memory:** recovered notes last one visit: a reload resets the count to 0/10 (as it does caught stars and plates). Only your named constellation poster is kept between visits.

So you might enter through the Select, wander to the darkroom, develop a plate, and come back out on the Progress bar page. That's the "two worlds in one" loop.

---

## 7. Visual language

- **Colors:** `#000` and `#fff`, plus one signal color, `#ff4a1c`, which appears only when you hover something you can use. Gray only ever comes from **dithering** (dot and hatch patterns), never from a gray hex.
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
