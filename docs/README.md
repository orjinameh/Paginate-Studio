# Docs

`README.md` links two assets from here. Neither can be generated without running the app,
so they are the last two things to add before submitting.

## `screenshot.png` (required by the challenge brief)

1. `cd project && npm run dev`
2. open `http://localhost:3000/studio`
3. leave the line-count chips on **12**
4. click **Run preflight** and wait for the vermilion `OVERFLOW` stamp
5. click **Apply pagination** and wait for the PDF to appear
6. screenshot the whole page, save it here as `screenshot.png`

The frame should show, in one image: the A4 paper preview with its dashed safe-area line, the audit
panel reading `1094 pt required / 761.89 pt usable → OVERFLOW`, and the rendered PDF.

## `demo.mp4` (optional, preferred by the brief)

Same steps, ~30 seconds, no narration needed:

| Time | On screen |
|---|---|
| 0:00–0:08 | the broken single-page PDF; point at the missing footer and total |
| 0:08–0:18 | the studio: 12 rows, the declared safe area, the cut line |
| 0:18–0:28 | **Run preflight** → OVERFLOW at 1094 pt / 761.89 pt |
| 0:28–0:35 | **Apply pagination** → two-page PDF, footer with the total on both pages |
| 0:35–0:40 | the honesty label: "verified for bundled fixtures only" |

## Why these are not committed

The challenge brief requires a rendered-template screenshot or video in the README. Generating one
needs the dev server running, which needs a terminal; this repo was built and verified without one.
`/demo` detects missing `public/fixtures/*.pdf` and labels them instead of linking to a 404, so the
app is presentable before these are added — but the README's screenshot will 404 until `screenshot.png`
exists.
