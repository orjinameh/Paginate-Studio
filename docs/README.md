# Docs

Assets required by the Hyper Elements Template Challenge:

| File | What it shows |
|---|---|
| `screenshot.png` | `/studio` after **Apply pagination**: the declared-geometry audit (`1094 pt required / 761.89 pt usable → OVERFLOW` for the as-authored 12-row sheet) next to the real two-page PDF with a footer on both pages. |
| `screenshot-overflow.png` | The same audit beside the **as-authored** render: one page with the footer and total cut off. |
| `demo.mp4` | 27-second browser recording of preflight → clipped render → paginated render. |
| `demo.gif` | Inline, loopable version of that recording, generated from `demo.mp4` so the README shows motion without a video player. |

All four were captured from a real browser session against `npm run start` (production build),
with the line-count chip left at **12**. The PDF inside the page is produced by `renderPdf()` in
`src/lib/render-pdf.ts`; nothing in these assets is a mock-up.

## Regenerating

Run the app in one terminal:

```bash
npm install
npm run build
npm run start
```

Point Playwright at `http://127.0.0.1:3000/studio` using **full Chromium** (the headless shell
does not paint the browser's PDF viewer). Clicks: **Run preflight**, **Render this page**, then
**Apply pagination**. Screenshot `/studio` full-page at 1440×1000 with a device scale factor of 2;
record the same session for the video. Keep the default 12 rows throughout.

Regenerate the inline GIF from the recording:

```bash
ffmpeg -y -i docs/demo.mp4 -vf \
  "fps=10,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3" \
  -loop 0 docs/demo.gif
```
