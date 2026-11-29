"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "animejs";
import PaperPreview from "./PaperPreview";
import type { BudgetAuditView, Diagnostic, TemplateView, Verdict } from "@/lib/types";

type Fixture = "broken" | "paginated";
type Busy = null | "preflight" | "as-is" | "paginate";

interface PreflightResponse {
  audit: BudgetAuditView;
  hyper: { valid: boolean; diagnostics: Diagnostic[] };
  ratio: number;
  notice: string;
}

interface RenderResponse {
  run: {
    artifactId: string;
    pageCount: number | null;
    durationMs: number;
    status: "ok" | "budget_fail" | "unknown";
    verified: { pageCount: "PASS" | "UNKNOWN"; footerInTree: "PASS" | "UNKNOWN"; label: string };
    persisted: boolean;
  };
  downloadUrl: string;
  pdfBase64?: string;
}

const LINE_COUNTS = [8, 12, 14] as const;

/** A Blob URL downloads reliably; a 20k-character data: URL does not in every browser. */
function pdfBase64ToBlobUrl(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
}

const verdictStyles: Record<Verdict, string> = {
  FIT: "border-press-green text-press-green bg-press-green-soft",
  OVERFLOW: "border-vermilion text-vermilion bg-vermilion-soft",
  UNKNOWN: "border-ink-faint text-ink-soft bg-paper",
};

function VerdictStamp({ verdict }: { verdict: Verdict }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = animate(element, {
      rotate: [-8, 0],
      scale: [1.25, 1],
      opacity: [0.2, 1],
      duration: 420,
      ease: "outBack",
    });
    return () => {
      animation.revert();
    };
  }, [verdict]);

  return (
    <span
      ref={ref}
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-sm border-2 px-3 py-1 font-mono text-sm font-semibold uppercase tracking-[0.2em] ${verdictStyles[verdict]}`}
    >
      {verdict}
    </span>
  );
}

export default function StudioClient({
  broken,
  paginated,
}: {
  broken: TemplateView;
  paginated: TemplateView;
}) {
  const [storage, setStorage] = useState<"mongo" | "seed">("seed");
  const [fixture, setFixture] = useState<Fixture>("broken");
  const [lineCount, setLineCount] = useState<number>(12);
  const [busy, setBusy] = useState<Busy>(null);
  const [audit, setAudit] = useState<BudgetAuditView | null>(null);
  const [hyper, setHyper] = useState<{ valid: boolean; diagnostics: Diagnostic[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<{
    url: string;
    fileName: string;
    pageCount: number | null;
    label: string;
    ms: number;
  } | null>(null);
  const pdfUrlRef = useRef<string | null>(null);

  const template = fixture === "broken" ? broken : paginated;

  useEffect(() => {
    return () => {
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((response) => response.json())
      .then((payload: { mode?: string }) => {
        if (!cancelled && payload.mode === "mongo") setStorage("mongo");
      })
      .catch(() => {
        /* health is advisory; the seed fixtures still work */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runPreflight() {
    setBusy("preflight");
    setError(null);
    try {
      const response = await fetch("/api/preflight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: template.id, lineCount }),
      });
      const payload = (await response.json()) as PreflightResponse & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Preflight failed.");
      setAudit(payload.audit);
      setHyper(payload.hyper);
    } catch (cause) {
      setAudit(null);
      setHyper(null);
      setError(
        `Preflight unavailable — the audit did not run. ${
          cause instanceof Error ? cause.message : "Retry."
        }`,
      );
    } finally {
      setBusy(null);
    }
  }

  async function render(variant: "before" | "after", nextFixture: Fixture) {
    setBusy(variant === "after" ? "paginate" : "as-is");
    setError(null);
    try {
      const target = nextFixture === "broken" ? broken : paginated;
      const response = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: target.id, lineCount, variant }),
      });
      const payload = (await response.json()) as RenderResponse & { error?: string; hint?: string };
      if (!response.ok) {
        throw new Error([payload.error, payload.hint].filter(Boolean).join(" "));
      }

      const base64 =
        payload.pdfBase64 ??
        (payload.downloadUrl.startsWith("data:") ? payload.downloadUrl.split(",")[1] : null);
      if (!base64) throw new Error("Renderer returned no PDF bytes.");

      const url = pdfBase64ToBlobUrl(base64);
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
      pdfUrlRef.current = url;

      setFixture(nextFixture);
      setPdf({
        url,
        fileName: `invoice-${variant}-${lineCount}.pdf`,
        pageCount: payload.run.pageCount,
        label: payload.run.verified.label,
        ms: payload.run.durationMs,
      });
      await runPreflightFor(target.id);
    } catch (cause) {
      setPdf(null);
      setError(
        `Render failed: ${cause instanceof Error ? cause.message : "unknown error"} — the captured run at /demo stays available.`,
      );
    } finally {
      setBusy(null);
    }
  }

  async function runPreflightFor(templateId: string) {
    try {
      const response = await fetch("/api/preflight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId, lineCount }),
      });
      if (!response.ok) return;
      const payload = (await response.json()) as PreflightResponse;
      setAudit(payload.audit);
      setHyper(payload.hyper);
    } catch {
      // The PDF is already rendered. An advisory audit must not erase it or
      // masquerade as a render failure ("Render failed: Load failed").
    }
  }

  const disabled = busy !== null;
  const verdict: Verdict = audit?.verdict ?? "UNKNOWN";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <span className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-ink-faint">
            Fixture
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Fixture">
            {(
              [
                ["broken", "Broken · one page"],
                ["paginated", "Paginated · PageBreak"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setFixture(value);
                  setAudit(null);
                }}
                aria-pressed={fixture === value}
                className={`min-h-11 rounded-sm border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  fixture === value
                    ? "border-ink bg-ink text-paper"
                    : "border-rule bg-paper-raised text-ink-soft hover:border-ink hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <span className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-ink-faint">
            Line items
          </span>
          <div className="flex gap-2" role="group" aria-label="Line item count">
            {LINE_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => {
                  setLineCount(count);
                  setAudit(null);
                }}
                aria-pressed={lineCount === count}
                className={`min-h-11 min-w-14 rounded-full border px-4 font-mono text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  lineCount === count
                    ? "border-vermilion bg-vermilion text-paper-raised"
                    : "border-rule bg-paper-raised text-ink-soft hover:border-vermilion hover:text-vermilion"
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <PaperPreview
            template={template}
            lineCount={lineCount}
            label={`${template.slug} · ${lineCount} rows · declared geometry`}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={runPreflight}
              disabled={disabled}
              className="min-h-11 rounded-sm border-2 border-ink bg-paper-raised px-4 text-sm font-medium text-ink transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:translate-y-0 disabled:cursor-not-allowed disabled:border-rule disabled:text-ink-faint"
            >
              {busy === "preflight" ? "Running preflight…" : "Run preflight"}
            </button>
            <button
              type="button"
              onClick={() => render("before", "broken")}
              disabled={disabled}
              className="min-h-11 rounded-sm border border-rule px-4 text-sm text-ink-soft transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:text-ink-faint"
            >
              {busy === "as-is" ? "Rendering…" : "Render this page"}
            </button>
            <button
              type="button"
              onClick={() => render("after", "paginated")}
              disabled={disabled}
              className="min-h-11 rounded-sm border-2 border-vermilion bg-vermilion px-4 text-sm font-semibold text-paper-raised transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:translate-y-0 disabled:cursor-not-allowed disabled:border-rule disabled:bg-rule disabled:text-ink-faint"
            >
              {busy === "paginate" ? "Applying…" : "Apply pagination"}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <section
            aria-label="Preflight audit"
            className="rounded-md border border-rule bg-paper-raised p-5 shadow-[var(--shadow-level-1)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">Declared-geometry audit</h2>
              <VerdictStamp verdict={verdict} />
            </div>

            <dl className="mt-4 flex flex-col gap-1 font-mono text-[0.8rem] text-ink-soft">
              {audit ? (
                <>
                  <div className="flex justify-between gap-3">
                    <dt>rows</dt>
                    <dd className="tabular-nums text-ink">
                      {audit.pages.reduce((n, page) => n + page.rows, 0)} × {audit.assumedRowHeightPt} pt
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>required</dt>
                    <dd className="tabular-nums text-ink">{audit.requiredHeightPt} pt</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>usable (A4 less margins)</dt>
                    <dd className="tabular-nums text-ink">{audit.usableHeightPt} pt</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>pages planned</dt>
                    <dd className="tabular-nums text-ink">{audit.pages.length}</dd>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <dt>no audit yet</dt>
                  <dd className="text-ink-faint">run preflight</dd>
                </div>
              )}
            </dl>

            {audit ? (
              <ol className="mt-4 flex flex-col gap-2 text-[0.82rem] leading-snug">
                {audit.diagnostics.map((diagnostic) => (
                  <li
                    key={`${diagnostic.code}-${diagnostic.path ?? ""}-${diagnostic.message}`}
                    className={
                      diagnostic.severity === "error"
                        ? "text-vermilion"
                        : diagnostic.severity === "warning"
                          ? "text-ink"
                          : "text-ink-soft"
                    }
                  >
                    <span className="font-mono text-[0.68rem] uppercase tracking-[0.12em]">
                      {diagnostic.code}
                    </span>{" "}
                    — {diagnostic.message}
                  </li>
                ))}
              </ol>
            ) : null}

            {hyper && hyper.diagnostics.length > 0 ? (
              <details className="mt-4 border-t border-rule pt-3">
                <summary className="cursor-pointer font-mono text-[0.68rem] uppercase tracking-[0.16em] text-ink-faint">
                  Hyper Elements diagnostics (estimate, {hyper.diagnostics.length})
                </summary>
                <ul className="mt-2 flex flex-col gap-1 text-[0.78rem] text-ink-soft">
                  {hyper.diagnostics.slice(0, 4).map((diagnostic) => (
                    <li key={`${diagnostic.code}-${diagnostic.message.slice(0, 24)}`}>
                      <span className="font-mono text-[0.66rem] text-ink-faint">{diagnostic.code}</span>{" "}
                      {diagnostic.message}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}

            <p className="mt-4 border-t border-rule pt-3 text-[0.72rem] leading-snug text-ink-faint">
              Arithmetic on declared row heights only. Hyper Elements does not measure text, so
              its <span className="font-mono">document/overflow</span> is quoted as an estimate —
              never a PASS on anything unverifiable.
            </p>
          </section>

          {error ? (
            <p
              role="alert"
              className="rounded-sm border border-vermilion bg-vermilion-soft p-3 text-sm text-vermilion"
            >
              {error}{" "}
              <a href="/demo" className="underline">
                Open captured run
              </a>
            </p>
          ) : null}

          <section aria-label="Rendered PDF" className="rounded-md border border-rule bg-paper-raised p-5">
            {pdf ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold">Rendered PDF</h2>
                  <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-ink-faint">
                    {pdf.pageCount === null ? "pages unknown" : `${pdf.pageCount} page(s)`} ·{" "}
                    {pdf.ms} ms
                  </span>
                </div>
                <iframe
                  title="Rendered invoice PDF"
                  src={pdf.url}
                  className="mt-3 h-[420px] w-full rounded-sm border border-rule bg-white"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.78rem] text-ink-soft">{pdf.label}</p>
                  <a
                    href={pdf.url}
                    download={pdf.fileName}
                    className="min-h-11 rounded-sm border border-ink px-3 py-2 text-sm text-ink hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Download PDF
                  </a>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink-soft">
                No PDF yet — run <strong>Apply pagination</strong> to produce the two-page document,
                or open the{" "}
                <a href="/demo" className="underline">
                  captured run
                </a>
                .
              </p>
            )}
          </section>

          <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-ink-faint">
            storage: {storage === "mongo" ? "mongodb (live)" : "bundled fixtures (writes report persisted:false)"}
          </p>
        </div>
      </div>
    </div>
  );
}
