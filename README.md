# AFTERGLOW

**Grade color like light on film.**

AFTERGLOW is a cinematic color design studio that runs entirely in the browser: build palettes, animate gradients, try lighting setups, pull colors from images and export the results.

**Live demo:** _to be added once the GitHub Pages repository name is confirmed_

![Studio](assets/screenshots/studio.jpg)

## Features
- **Cinematic stage:** seven treatments (Cinematic, Liquid, Aurora, Sunset, Studio, Minimal, Atmospheric) with light, grain, speed and direction controls, randomize, reset and fullscreen
- **Gradient timeline:** 2–12 keyframes, color and position editing, scrubbing, looping, five easing curves, animated CSS export
- **Palettes:** 3–10 colors; lock, edit, delete, drag to reorder; HEX, RGB, HSL and color information
- **Harmony instrument:** draggable handles for six harmony rules, HSL sliders, per-color locks
- **Lighting simulator:** ten setups with draggable key and fill lights
- **Image to palette:** local k-means extraction, 3–10 colors with percentages
- **Comparison:** two palettes side by side with contrast matrix, hue/lightness plot and six sample layouts
- **Preset library:** 30 presets in eight categories, with search, favorites and recents
- **Also:** live design previews, WCAG contrast checker, saved gradients and projects, command palette, dark and light themes, low-motion mode

## Technology
HTML5, CSS3, vanilla JavaScript, SVG and Canvas 2D. No dependencies, backend or build step.

## Screenshots
| Harmony | Presets |
| --- | --- |
| ![Harmony](assets/screenshots/harmony.jpg) | ![Presets](assets/screenshots/presets.jpg) |
| **Timeline** | **Lighting** |
| ![Timeline](assets/screenshots/timeline.jpg) | ![Lighting](assets/screenshots/lighting.jpg) |
| **Image to palette** | **Comparison** |
| ![Extract](assets/screenshots/extract.jpg) | ![Compare](assets/screenshots/compare.jpg) |
| **Live preview** | |
| ![Preview](assets/screenshots/preview.jpg) | |

## Run it locally
Unzip and open `index.html`, or open the folder in VS Code.

## Deploy to GitHub Pages
1. Push the contents of this folder to the root of a repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

## Keyboard shortcuts
| Key | Action |
| --- | --- |
| Ctrl/⌘ + K | Command palette |
| Space | Generate palette |
| 1–9, 0, C | Switch workspace |
| S | Save palette |
| P | Play or pause the stage |
| F | Fullscreen |
| T | Theme |
| ? | Shortcut help |
| Arrow keys | Move a focused stop, handle, keyframe, light or swatch grip |

## Export
- PNG and SVG at custom dimensions (up to 8000 px a side, 36 MP) of the gradient, palette swatches or lighting scene, with filename and preview
- Static or animated gradient CSS, CSS custom properties, HEX list, RGB values, palette JSON
- Full backup JSON of palettes, gradients, projects and favorites

## Privacy
There is no server, account or analytics. Images are processed on your device and are not stored. Everything else stays in this browser's LocalStorage until you reset or clear it.

## Browser compatibility
Tested in Chromium only. It is written for current Chrome, Edge, Firefox and Safari, but the last two are untested. Animated timeline CSS needs `@property` support.

## Project structure
```
index.html
css/     style.css  studio.css  animations.css  responsive.css
js/      colors.js  storage.js  gradients.js  export.js      core logic
         app.js                                             state and main workspaces
         stage.js  harmony.js  library.js  timeline.js      studio tools
         lighting.js  export-panel.js  extract.js
         compare.js  data.js  shell.js
assets/  logo.svg  screenshots/
CHANGELOG.md  TESTING.md  README.md
```

## Known limitations
- Image exports contain the gradient, swatches or lighting scene. Stage-mode effects and film grain are not included.
- The animated stage moves an oversized layer, so color stops sit slightly off their exact positions while playing.
- Projects and gradients are saved when you press Save. The working studio state saves automatically.
- Performance has not been measured on real hardware. Liquid and Aurora use blur and are the heaviest; use Minimal or Low motion on slow machines.
- Preset thumbnails are simplified versions of the stage treatments.

## Developer
**Sagnic Bhattacharyya**  
GitHub: https://github.com/sagnic05  
Portfolio: https://sagnic05.github.io/sagnic_portfolio2.0/
