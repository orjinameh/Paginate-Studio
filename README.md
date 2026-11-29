# Paginate Studio

**Your invoice looks fine on screen. The PDF cuts off the total.**

Hyper Elements' own documentation says it outright: *"Content taller than its page is cut off."*
([PDF output docs](https://hyperelements.dev/docs/outputs/pdf)) An A4 invoice with twelve fixed-height
line items is 84 pt × 12 = 1008 pt of rows plus a 62 pt masthead and a 24 pt footer, but a page only
gives 761.89 pt once 40 pt margins are removed. The export clips the footer, the total, and the
payment terms — with no error, no warning, and a preview that looked perfect.

Paginate Studio is a print-shop proof desk for that exact failure: it audits the invoice's **declared
geometry**, shows the cut, then renders the same invoice as a genuinely paginated Hyper Elements
`<Document>`.

## What it does

1. **Audit** — `required = 62 pt masthead + rows × 84 pt + 24 pt footer` against
   `usable = 841.89 − 2 × 40 = 761.89 pt`. Verdict is `FIT`, `OVERFLOW`, or `UNKNOWN`.
   Hyper Elements' own `document/overflow` diagnostic is shown verbatim and labelled an *estimate*.
2. **Paginate** — one server action swaps the broken fixture for the paginated fixture and renders it:
   a real `<PageBreak>` after row 8, a `continued` running head, and a `<PageFooter>` with
   `<PageNumber>` / `<PageNumber total />` repeated on every page.
3. **Verify** — `renderPdf()` produces the file; the app reports the page count it parsed out of the
   PDF and prints `UNKNOWN` for anything it cannot verify. There is no unqualified PASS anywhere.

Try it: `/` (the proof sheet), `/studio` (live audit + render), `/demo` (captured run, works with no
database and no renderer).

## How Hyper Elements is used

The submitted artifact is `src/lib/hyper/templates.tsx` — one typed `<Document>` tree, not a wrapper
around the library:

| Hyper Elements feature | Where |
|---|---|
| `Document` + A4 size, margins, title, language | `InvoiceDocument` root |
| `Row` / `Column` with fixed `height` (112 px = 84 pt) | `LineRow`, `BrandBlock`, `Totals` |
| `PageBreak` | between row groups when `paginated` |
| `PageFooter`, `PageNumber`, `PageNumber total` | repeated footer on both pages |
| `Divider`, `Text`, `Span` | rules and typographic runs |
| `validate()` | `/api/preflight` — surfaced verbatim, never trusted as a measurement |
| `renderPdf()` (`@hyper-elements/react/pdf`) | `/api/render` — Node runtime, bundled font bytes |
| `hyper-elements check` | `npm run check:templates` |

`renderPdf()` receives the font it needs as bytes (`src/lib/fonts.ts`, generated from
`public/fonts/Geist-Regular.ttf`), because the PDF renderer loads no fonts itself.

## Stack

Next.js (App Router) · TypeScript (strict) · MongoDB · Tailwind CSS v4 · anime.js v4.

- **Routes**: `/api/preflight` (audit), `/api/render` (PDF), `/api/artifacts/[id]` (streams stored
  bytes), `/api/health` (Mongo probe).
- **MongoDB** collections: `templates`, `budgetAudits`, `renderRuns`, `artifacts`. Every write is
  best-effort and reports `persisted: false` when the database is not reachable — the app then reads
  the bundled fixtures in `data/seed.json` and says so in the UI.
- **No API keys.** Nothing external is called; rendering happens in-process.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

MongoDB is optional:

```bash
export MONGODB_URI="mongodb://127.0.0.1:27017"
export MONGODB_DB="hyper_template"
npm run seed           # writes the two fixtures
npm run setup-indexes  # unique slug + TTL indexes
```

Checks:

```bash
npm run typecheck
npm run build
npm run check:templates   # hyper-elements check on the submitted template
```

## Reproducing the proof

| Fixture | Rows | Declared need | Usable | Verdict |
|---|---|---|---|---|
| `invoice_broken` | 12 | 1094 pt | 761.89 pt | OVERFLOW (≈144 %) |
| `invoice_broken` | 8 | 758 pt | 761.89 pt | FIT |
| `invoice_paginated` | 12 | 758 pt (p1) / 480 pt (p2) | 761.89 pt | FIT, 2 pages |

The broken render is the clipped one on purpose: applying pagination is what produces the clean
two-page file whose footer carries the total.

## Honest limits

- **No measured renderer boxes.** Hyper Elements does not measure text; this app audits declared
  geometry only and never claims otherwise.
- **No glyph coverage.** Font coverage, tofu boxes and the 1 GB image-render cliff are a different
  problem and are out of scope (see `out/08_build_plan.md` cut list).
- **Bundled fixtures only.** Custom uploads, arbitrary page sizes and generic auto-splitting are not
  implemented; the split point comes from the same arithmetic the audit reports.

## Screenshot and recording

![Paginate Studio: the audit panel showing OVERFLOW at 1094 pt alongside the two-page rendered PDF](docs/screenshot.png)

The other half of the proof — the same 12 rows rendered **as authored**, before pagination — is in
[`docs/screenshot-overflow.png`](docs/screenshot-overflow.png): the declared-geometry audit reads
`1094 pt required / 761.89 pt usable → OVERFLOW` and the PDF visibly loses the footer and total.
[`docs/demo.mp4`](docs/demo.mp4) is a 27-second recording of the full sequence (preflight → clipped
render → paginated render).

Captured from `/studio` with the line count left at **12**. To reproduce: `npm run dev`, open
`/studio`, click **Run preflight**, then **Render this page** for the cut version or **Apply
pagination** for the two-page version. The PDF is rendered in-process by Hyper Elements; the
screenshots and video were captured from the real browser page, not composited.


Built for the Hyper Elements Template Challenge (#HyperElementsTemplate).
