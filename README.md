# Paginate Studio

**Your invoice looks fine on screen. The PDF cuts off the total.**

[Live demo](https://paginate-studio.vercel.app/) · [Source](https://github.com/orjinameh/Paginate-Studio) · [Full 27s recording](https://raw.githubusercontent.com/orjinameh/Paginate-Studio/main/docs/demo.mp4)

Hyper Elements' own documentation says it outright: *"Content taller than its page is cut off."*
([PDF output docs](https://hyperelements.dev/docs/outputs/pdf)) An A4 invoice with twelve fixed-height
line items needs 84 pt × 12 = 1008 pt of rows plus a 62 pt masthead and a 24 pt footer, but a page
offers only 761.89 pt once 40 pt margins are removed. The export clips the footer, the total and the
payment terms — with no error, no warning, and a preview that looked perfect.

Paginate Studio is a print-shop proof desk for that exact failure. It audits the invoice's **declared
geometry**, shows the cut, then renders the same invoice as a genuinely paginated Hyper Elements
`<Document>`.

## See it

![Paginate Studio: preflight finds OVERFLOW, the as-authored PDF clips the footer, then pagination produces two clean pages](https://raw.githubusercontent.com/orjinameh/Paginate-Studio/main/docs/demo.gif)

The loop above is generated from [`docs/demo.mp4`](https://raw.githubusercontent.com/orjinameh/Paginate-Studio/main/docs/demo.mp4), a 27-second browser recording of the real sequence. Still frames:

- [Audit + two-page PDF](https://raw.githubusercontent.com/orjinameh/Paginate-Studio/main/docs/screenshot.png) — `1094 pt required / 761.89 pt usable` beside the paginated render.
- [The clipped original](https://raw.githubusercontent.com/orjinameh/Paginate-Studio/main/docs/screenshot-overflow.png) — the same 12 rows before pagination, with the footer and total cut off.

All three assets come from `/studio` with the line count left at **12**. Nothing is composited: the
PDF in each frame is produced in-process by `renderPdf()`.

## What it does

1. **Audit** — `required = 62 pt masthead + rows × 84 pt + 24 pt footer` against
   `usable = 841.89 − 2 × 40 = 761.89 pt`. The verdict is `FIT`, `OVERFLOW` or `UNKNOWN`.
   Hyper Elements' own `document/overflow` diagnostic is shown verbatim and labelled an *estimate*.
2. **Paginate** — one render call swaps the broken fixture for the paginated fixture: a real
   `<PageBreak>` after row 8, a `CONTINUED` running head, and a `<PageFooter>` with
   `<PageNumber />` / `<PageNumber total />` repeated on every page.
3. **Verify** — `renderPdf()` produces the file; the app reports the page count it parsed out of the
   PDF and prints `UNKNOWN` for anything it cannot verify. There is no unqualified PASS anywhere.

Routes: `/` (proof sheet), `/studio` (live audit + render), `/demo` (captured run, works with no
database and no renderer). All three are live at [paginate-studio.vercel.app](https://paginate-studio.vercel.app/).

## How Hyper Elements is used

The submitted artifact is [`src/lib/hyper/templates.tsx`](src/lib/hyper/templates.tsx) — one typed
`<Document>` tree, not a wrapper around the library:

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

`renderPdf()` receives its font as bytes (`src/lib/fonts.ts`, generated from
`public/fonts/Geist-Regular.ttf`) because the PDF renderer loads no fonts itself.

## Stack

Next.js (App Router) · TypeScript (strict) · MongoDB · Tailwind CSS v4 · anime.js v4.

- **Routes**: `/api/preflight` (audit), `/api/render` (PDF), `/api/artifacts/[id]` (streams stored
  bytes), `/api/health` (Mongo probe).
- **MongoDB** collections: `templates`, `budgetAudits`, `renderRuns`, `artifacts`. Every write is
  best-effort and reports `persisted: false` when the database is unreachable — the app then reads
  the bundled fixtures in `data/seed.json` and says so in the UI.
- **No API keys.** Nothing external is called; rendering happens in-process.

## Run it locally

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

Checks — the same ones used before submission:

```bash
npm run verify         # typecheck + production build + hyper-elements check
npm test               # declared-geometry budget tests
```

`hyper-elements check src/lib/hyper/templates.tsx` reports 0 errors and 0 warnings.

## Reproducing the proof

| Fixture | Rows | Declared need | Usable | Verdict |
|---|---|---|---|---|
| `invoice_broken` | 12 | 1094 pt | 761.89 pt | OVERFLOW (≈144 %) |
| `invoice_broken` | 8 | 758 pt | 761.89 pt | FIT |
| `invoice_paginated` | 12 | 758 pt (p1) / 480 pt (p2) | 761.89 pt | FIT, 2 pages |

The broken render is clipped on purpose: applying pagination is what produces the clean two-page
file whose footer carries the total.

## Honest limits

- **No measured renderer boxes.** Hyper Elements does not measure text; this app audits declared
  geometry only and never claims otherwise.
- **No glyph coverage.** Font coverage, tofu boxes and the 1 GB image-render cliff are a different
  problem and are out of scope for this submission.
- **Bundled fixtures only.** Custom uploads, arbitrary page sizes and generic auto-splitting are not
  implemented; the split point comes from the same arithmetic the audit reports.

---

Built for the Hyper Elements Template Challenge · #HyperElementsTemplate
