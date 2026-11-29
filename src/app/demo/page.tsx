import type { Metadata } from "next";
import Link from "next/link";
import { existsSync } from "node:fs";
import path from "node:path";
import { auditPages, overflowPercent } from "@/lib/budget";
import { captured, defaultTemplates } from "@/lib/seed-data";

export const metadata: Metadata = {
  title: "Captured run — Paginate Studio",
  description:
    "The recorded before/after PDFs and audit, kept as a static fallback when the renderer or database is unavailable.",
};

export default function DemoPage() {
  const { broken, paginated } = defaultTemplates();
  const assetsReady = existsSync(path.join(process.cwd(), "public", captured.beforePdf.replace(/^\//, "")))
    && existsSync(path.join(process.cwd(), "public", captured.afterPdf.replace(/^\//, "")));
  const before = auditPages({
    lineCount: 12,
    lineItems: broken.lineItems,
    page: broken.page,
    kind: broken.kind,
    variant: "before",
    templatePageCount: 1,
  });
  const after = auditPages({
    lineCount: 12,
    lineItems: paginated.lineItems,
    page: paginated.page,
    kind: paginated.kind,
    variant: "after",
    templatePageCount: 2,
  });

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-vermilion">
          Step 3 · the fallback
        </p>
        <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
          Captured run
        </h1>
        <p className="rounded-sm border border-blueprint bg-blueprint-soft p-3 text-sm text-blueprint">
          Captured run — deterministic fixture, not a live measurement. Assets recorded{" "}
          {new Date(captured.capturedAt).toISOString().slice(0, 16).replace("T", " ")} UTC.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-md border border-rule bg-paper-raised p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Before · one page</h2>
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-vermilion">
              {before.verdict} · {overflowPercent(before)}%
            </span>
          </div>
          <p className="font-mono text-[0.78rem] text-ink-soft">
            {before.requiredHeightPt} pt required / {before.usableHeightPt} pt usable
          </p>
          <p className="text-sm text-ink-soft">
            12 rows at 84 pt on a single A4 page. The footer and the total fall past the safe area,
            so the export cuts them off without an error.
          </p>
          {assetsReady ? (
            <a
              className="min-h-11 rounded-sm border border-ink px-3 py-2 text-center text-sm hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href={captured.beforePdf}
              download
            >
              Download before.pdf
            </a>
          ) : (
            <p className="rounded-sm border border-dashed border-rule p-2 text-[0.75rem] text-ink-faint">
              Captured asset not bundled — render it live in the studio.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-rule bg-paper-raised p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">After · PageBreak</h2>
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-press-green">
              {after.verdict} · {after.pages.length} pages
            </span>
          </div>
          <p className="font-mono text-[0.78rem] text-ink-soft">
            {after.requiredHeightPt} pt tallest / {after.usableHeightPt} pt usable
          </p>
          <p className="text-sm text-ink-soft">
            The same 12 rows split at {after.pages[0]?.rows ?? 8} +{" "}
            {after.pages[1]?.rows ?? 4} with a real <code className="font-mono text-[0.9em]">PageBreak</code>{" "}
            and a repeated footer, so the total lands on page 2.
          </p>
          {assetsReady ? (
            <a
              className="min-h-11 rounded-sm border border-ink bg-ink px-3 py-2 text-center text-sm text-paper hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href={captured.afterPdf}
              download
            >
              Download after.pdf
            </a>
          ) : (
            <p className="rounded-sm border border-dashed border-rule p-2 text-[0.75rem] text-ink-faint">
              Captured asset not bundled — apply pagination in the studio to generate it.
            </p>
          )}
        </div>
      </div>

      <section className="rounded-md border border-rule bg-paper-raised p-4">
        <h2 className="font-display text-lg font-semibold">Audit arithmetic</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left font-mono text-[0.78rem]">
            <thead>
              <tr className="text-ink-faint">
                <th className="border-b border-rule py-1 pr-3 font-normal uppercase tracking-[0.12em]">
                  variant
                </th>
                <th className="border-b border-rule py-1 pr-3 font-normal uppercase tracking-[0.12em]">
                  pages
                </th>
                <th className="border-b border-rule py-1 pr-3 font-normal uppercase tracking-[0.12em]">
                  required
                </th>
                <th className="border-b border-rule py-1 font-normal uppercase tracking-[0.12em]">
                  verdict
                </th>
              </tr>
            </thead>
            <tbody>
              {[before, after].map((result) => (
                <tr key={result.variant}>
                  <td className="border-b border-rule/60 py-1 pr-3">{result.variant}</td>
                  <td className="border-b border-rule/60 py-1 pr-3 tabular-nums">
                    {result.pages.map((page) => `${page.rows}`).join(" + ")}
                  </td>
                  <td className="border-b border-rule/60 py-1 pr-3 tabular-nums">
                    {result.requiredHeightPt} pt
                  </td>
                  <td
                    className={`border-b border-rule/60 py-1 ${
                      result.verdict === "FIT" ? "text-press-green" : "text-vermilion"
                    }`}
                  >
                    {result.verdict}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[0.78rem] text-ink-faint">
          Budget arithmetic on declared geometry. Hyper Elements does not measure text, so no
          renderer-measured boxes are claimed anywhere in this app.
        </p>
      </section>

      <p className="text-sm text-ink-soft">
        Want the live version?{" "}
        <Link href="/studio" className="underline">
          Open the studio
        </Link>
        .
      </p>
    </div>
  );
}
