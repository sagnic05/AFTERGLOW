# Testing report (26 December 2026)

**Environment:** headless Chromium driven by Playwright, page opened from `file://`.

## Passed
- 188 feature checks: intro, skip, replay; generation, locking, editing, reordering, copying; all stage modes and fullscreen; harmony handles and locks; presets, filtering, favorites; timeline keyframes, scrubbing, easing, looping; lighting; image extraction including invalid files and drag and drop; comparison; PNG/SVG dimensions and all downloads; backup, import without duplicates, undo, reset; shortcuts and command palette; storage-full and damaged-data handling; no page overflow at 375, 768, 1024, 1440 and 1920 px
- 13 follow-up checks: rename and search, V1 import, shortcuts, contrast suggestion, exported animation CSS running in the browser, no network requests
- Large-image preview and top-bar layout at the five widths above
- No JavaScript errors or console warnings

## Found and fixed during testing
- Importing your own backup duplicated gradients that had an added stop
- A large uploaded image covered the extraction results
- The help button wrapped onto its own line on phones
- A scrubbed timeline kept overriding the stage after edits
- Swatch contents could scroll sideways on focus
- A collapsed sidebar animated on every page load

## Not tested
- Firefox, Safari and Edge
- Real phones, tablets or touch input
- Frame rate, memory use or battery on real hardware
- Screen readers, or a formal accessibility audit
