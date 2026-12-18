# ORRERY/UI

A plain ASCII design system with a hidden point-and-click world behind it.

Open `index.html` in Chrome. Interact with any live component to cross over into Meridian Observatory. Finish an object's interaction in the world and it folds back into the plain component; click that to return.

- `index.html`: the docs (day) and the world container (night)
- `css/style.css`: tokens, docs styles, world styles
- `js/data.js`: the 10 components, specs, footnotes
- `js/docs.js`: docs layer and return logic
- `js/world.js`: room engine and the five rooms
- `DESIGN.md`: the concept

Debug: in the console, `ORRERY.go('roof')` jumps to a room once you're inside. Reloading the page resets notes, stars and plates; `localStorage.clear()` also clears the saved constellation poster.

When you change CSS or JS, bump the `?v=` number on its link in `index.html`. Otherwise browsers may keep using the cached old file.
