# lucazanotto.github.io

Personal site of Luca Zanotto, biomedical engineer. Four static pages, no framework and no dependencies.

- `js/stage.js` draws the dotted scenes with WebGL: a walking person, a knowledge graph and a surface of heartbeats. It uses `body.js` (the body as slices of dots), `gait.js` (one stride from typical adult joint angles, not measurements) and `beats.js` (heartbeats from the public MIT-BIH collection).
- `js/site.js` is shared by every page. `home.js`, `university.js`, `work.js` and `personal.js` belong to one page each.
- `css/style.css` holds the whole design. Motion is switched off for people who ask their system for less of it.

The typeface is a subset of Mona Sans, renamed as its licence asks (`fonts/LICENSE-mona-sans.txt`).
