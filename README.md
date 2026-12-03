<p align="center">
  <img src="assets/banner.png" alt="ascii lotus" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/made%20of-characters-ff4fa0?style=for-the-badge&labelColor=0b0716" alt="made of characters">
  <img src="https://img.shields.io/badge/dependencies-zero-ffd75f?style=for-the-badge&labelColor=0b0716" alt="zero dependencies">
  <img src="https://img.shields.io/badge/canvas-2d-5fd7ff?style=for-the-badge&labelColor=0b0716" alt="canvas 2d">
  <img src="https://img.shields.io/badge/mobile-ready-5fff87?style=for-the-badge&labelColor=0b0716" alt="mobile ready">
  <img src="https://img.shields.io/badge/license-MIT-c77dff?style=for-the-badge&labelColor=0b0716" alt="MIT license">
</p>

<p align="center">
  <a href="https://milkylena.github.io/ascii-lotus/"><b>✦ live demo ✦</b></a>
</p>

<p align="center">
  <b>a 3D lotus that grows, blooms and turns into <code>I LOVE YOU</code>, drawn entirely with ASCII characters.</b><br>
  <sub>open it, wait twenty seconds, send it to someone you love.</sub>
</p>

<br>

<p align="center">
  <img src="assets/demo.gif" alt="demo" width="720">
</p>

```
                    .                     *              .
         +                  .  ,x,  .                          .
                .         ,x%@@@@@%x,         +
     .                 x%@@@%x;:;x%@@@%x            .
               .   ,x%@@%x;  .:.  ;x%@@%x,                *
         *        %@@@x;  .x%@@@%x.  ;x@@@%       .
                 .x@@%; ;%@@@@@@@@@%; ;%@@x.
          .   ,x%@@@x  x@@@@#***#@@@@x  x@@@%x,        .
            x%@@%x;  ;%@@#*  @@@  *#@@%;  ;x%@@%x
    .    .x@@@%x;:  :x@@@*   @@@   *@@@x:  :;x%@@@x.      +
           `"x%@@@%x;:;x%@@@@@@@@@%x;:;x%@@@%x"`
     ~  ~     ~~ `"x%@@@@@@@@@@@@@@@@@%x"` ~~    ~   ~
        ~~~   ~      ~  `"x%@@@%x"`  ~     ~~~      ~~
```

## ✦ what happens

| | stage | |
|:-:|---|---|
| `*` | **sparks** | a swarm of embers spirals in and collapses into a glowing seed |
| `o` | **ripples** | rings spread across the water as the seed sinks |
| `x` | **bud** | a pink bud rises on a green stem, lily pads unfold around it |
| `@` | **bloom** | three layers of pointed petals open, the camera rises above the flower |
| `♡` | **I LOVE YOU** | every glyph of the flower flies off and lands in place to spell the words, which then beat like a heart |
| `·` | **again** | tap anywhere: the words burst into dust and the lotus grows again |

<table>
  <tr>
    <td><img src="assets/01-ripples.png" alt="ripples"></td>
    <td><img src="assets/02-bud.png" alt="bud"></td>
  </tr>
  <tr>
    <td><img src="assets/03-bloom.png" alt="bloom"></td>
    <td><img src="assets/04-i-love-you.png" alt="I LOVE YOU"></td>
  </tr>
</table>

## ✦ on a phone

The portrait layout is its own composition rather than a squeezed desktop. The camera drops lower so the lotus stands on the water, its reflection ripples underneath, and fireflies drift up through the empty sky. On Android the phone gives a soft double buzz when the words appear.

<p align="center">
  <img src="assets/phone-bloom.png" alt="phone bloom" width="240">
  &nbsp;&nbsp;
  <img src="assets/phone.gif" alt="phone demo" width="240">
  &nbsp;&nbsp;
  <img src="assets/phone-i-love-you.png" alt="phone I LOVE YOU" width="240">
</p>

## ✦ run it

No build step and nothing to install. It is two files.

```bash
git clone https://github.com/milkylena/ascii-lotus.git
cd ascii-lotus
python3 -m http.server 8000
```

Open `http://localhost:8000`. Opening `index.html` straight from disk works too.

### put your own copy online with GitHub Pages

1. push the repo to GitHub
2. **Settings → Pages → Deploy from a branch → `main` / root**
3. after a minute it's live at `https://<your-username>.github.io/ascii-lotus/`

## ✦ make it yours

Everything you'd want to change sits at the top of the script in `index.html`:

```js
const TEXT = ["I LOVE", "YOU"];
const T_MORPH = 19;
const MORPH_DUR = 3.2;
```

| what | where | |
|---|---|---|
| the words | `TEXT` | two lines on phones, one line on wide screens. try `["MARRY", "ME?"]` |
| when the flower turns into text | `T_MORPH` | seconds from the start |
| how long the flight takes | `MORPH_DUR` | seconds |
| petal colors | `lotus.js` → `petal()` | body, tip and edge are plain RGB values |
| number of lily pads | `lotus.js` → `PADS` | default 8 |

## ✦ how it works

```
  ┌──────────────────────────────┐
  │  lotus.js                    │   pure scene, no DOM
  │  ──────────                  │
  │  petals  = parametric curved │   u: base → tip   v: edge → edge
  │            surfaces          │   width = sin(π·u^0.62)^1.25
  │  sample → rotate → project   │   perspective camera, orbiting
  │  z-buffer per character cell │   nearest point wins the cell
  │  light · n  →  " .,:;-=+*x%#@"
  └──────────────┬───────────────┘
                 │ chars + colors grid
  ┌──────────────▼───────────────┐
  │  index.html                  │
  │  ──────────                  │
  │  fillText per cell           │
  │  half-res blurred copy       │   cheap glow (screen blend)
  │  text → offscreen mask       │   one pixel = one cell
  │  flower cells ⇄ text cells   │   matched by angle, eased arcs
  │  fireflies · heartbeat       │
  └──────────────────────────────┘
```

* **3D without WebGL.** Every petal, the stem, the seed pod and the lily pads are sampled as point clouds. Each point is projected into a character grid, and a z-buffer keeps the closest one per cell.
* **Shading picks the glyph.** Lambert lighting gives each cell a brightness. Brightness picks a character from `" .,:;-=+*x%#@"` and also tints the color, so the flower has volume while staying plain text.
* **The bloom is one number.** `open` goes from 0 to 1. It drives petal tilt, tip curl, width and how far the petals sit from the center, so the closed bud and the open flower are the same geometry.
* **The morph is honest.** The text is never just faded in. The last flower frame is captured, the words are rasterized into a mask at one pixel per cell, and each flower glyph is paired with a text cell by angle around the center. It then flies there on its own curved, eased path.
* **Fast on phones.** One frame takes a few milliseconds of math. It runs at around 56 fps in mobile Chrome.

## ✦ files

```
ascii-lotus/
├── index.html      page, render loop, morph, fireflies, input
├── lotus.js        3D scene: sparks, ripples, pads, stem, petals, reflection
├── assets/         screenshots and gifs for this readme
└── LICENSE         MIT
```

## ✦ license

[MIT](LICENSE). Take it, change the words, send it to someone.

<br>

<p align="center">
  <sub><code>· + * made with characters and a little bit of love * + ·</code></sub>
</p>
