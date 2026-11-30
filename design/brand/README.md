# The reward-lens logo

The mark is an aperture bracket with two rays leaving one point. The blue ray is the objective as written, the red ray is the objective as realized, and the gap between them is what reward-lens measures. The header draws it inline in `src/components/nav-shell.astro`; every file here is built from that same geometry by `build.py`.

The logo has no background. The sage field on the avatar, the app icons and the social cards is the homepage hero's ground (`--lab-ground`, `#c9dcd9`), used where a platform needs a filled square.

## Files

All served from `https://reward-lens.github.io/brand/`.

| File | Use |
| --- | --- |
| `logo-light.svg`, `logo-light.png` | Mark and wordmark, for light backgrounds |
| `logo-dark.svg`, `logo-dark.png` | Mark and wordmark, for dark backgrounds |
| `logo.svg` | Follows the reader's colour scheme (`prefers-color-scheme`) |
| `logo-mono.svg` | One colour, `currentColor` when inlined, black as an image |
| `mark-light.svg`, `mark-dark.svg`, `mark.svg`, `mark-mono.svg` | The mark alone, same four variants |
| `avatar.png` (`avatar.svg`) | 1024 px square on sage: GitHub organization and profile pictures |
| `avatar-dark.png` | The same on the dark ground |
| `social-preview.png` | 1280x640 repository card for `reward-lens` and `reward-lens.github.io` |
| `social-preview-grpo-reward-trace.png` | 1280x640 repository card for `grpo-reward-trace` |
| `brand.json` | Colours and geometry, for anything that draws the mark itself |

Site icons, in `public/`: `favicon.svg` (follows the colour scheme), `favicon.ico`, `favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png` (180 px, sage), `favicon-512.png` (512 px, sage, inside the maskable safe zone). The preview cards in `public/og/` draw the mark from the tokens in `scripts/og_render.mjs`.

## Construction

In a 32-unit box, stroke 2.4 with round caps and joins:

- aperture: `M7 8.5 L4 8.5 L4 23.5 L7 23.5`
- written ray: `M8.8 16 L27 10.5`
- realized ray: `M8.8 16 L27 21.5`
- origin: a filled disc of radius 2.1 at (8.8, 16)

The wordmark is "reward-lens" in IBM Plex Mono Medium, outlined so no file needs the font. The lockup is the header's layout: a 24 px mark box, a 12 px gap, 15 px type with -0.004em tracking, both centred on one line. Scale it as a unit.

The tab icon is a small-size master. At 16 px the bracket is snapped to whole pixels (2 px strokes) and the rays open to 9.6 and 22.4 so blue and red stay apart. Use it only for icons under 48 px.

## Colours

| Role | Light background | Dark background |
| --- | --- | --- |
| Ink (bracket, origin, wordmark) | `#1a201d` | `#e2e7e5` |
| Written ray | `#006c98` | `#7cc1e9` |
| Realized ray | `#bf3d27` | `#ed7761` |

These are `--ink`, `--written` and `--realized` in `src/styles/tokens.css`. Keep blue above red: the order carries the meaning.

## Rebuilding

```bash
python3 design/brand/build.py
node scripts/og_render.mjs
```

`build.py` needs fontTools with brotli, Pillow and `rsvg-convert`. It reads the self-hosted faces in `public/fonts/`.
