import Link from "next/link";
import PaperPreview from "@/components/PaperPreview";
import Reveal from "@/components/Reveal";
import { auditPages, overflowPercent } from "@/lib/budget";
import { defaultTemplates } from "@/lib/seed-data";

export default function Home() {
  const { broken, paginated } = defaultTemplates();
  const audit = auditPages({
    lineCount: 12,
    lineItems: broken.lineItems,
    page: broken.page,
    kind: broken.kind,
    variant: "before",
    templatePageCount: 1,
  });

  return (
    <div className="flex flex-col gap-16">
      <Reveal className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="flex flex-col gap-6">
          <p data-rise className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-vermilion">
            Proof sheet · Hyper Elements &lt;Document&gt;
          </p>
          <h1 data-rise className="font-display text-4xl font-semibold leading-[1.05] sm:text-5xl">
            Your invoice looks fine on screen.
            <span className="block text-vermilion">The PDF cuts off the total.</span>
          </h1>
          <p data-rise className="max-w-xl text-lg text-ink-soft">
            Hyper Elements says it plainly: <em>“Content taller than its page is cut off.”</em> Paginate
            Studio audits an A4 invoice&apos;s declared row heights against the safe area, then renders
            the same invoice as a paginated document with a real{" "}
            <code className="font-mono text-[0.9em]">PageBreak</code> — footer and total on every page.
          </p>
          <div data-rise className="flex flex-wrap items-center gap-3">
            <Link
              href="/studio"
              className="min-h-11 rounded-sm border-2 border-ink bg-ink px-5 py-3 text-sm font-semibold text-paper transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Open the studio →
            </Link>
            <Link
              href="/demo"
              className="min-h-11 rounded-sm border border-rule px-5 py-3 text-sm text-ink-soft hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              See the captured run
            </Link>
          </div>
          <dl
            data-rise
            className="grid grid-cols-1 gap-3 border-t border-rule pt-4 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-faint sm:grid-cols-3"
          >
            <div>
              <dt>page</dt>
              <dd className="mt-1 text-[0.8rem] tracking-normal text-ink">A4 · 595.28 × 841.89 pt</dd>
            </div>
            <div>
              <dt>required</dt>
              <dd className="mt-1 text-[0.8rem] tracking-normal text-vermilion">
                {audit.requiredHeightPt} pt
              </dd>
            </div>
            <div>
              <dt>usable</dt>
              <dd className="mt-1 text-[0.8rem] tracking-normal text-ink">{audit.usableHeightPt} pt</dd>
            </div>
          </dl>
        </div>

        <div data-rise className="relative grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-4">
          <div className="rotate-[-0.75deg] sm:rotate-[-1.5deg]">
            <PaperPreview template={broken} lineCount={12} label="before · 12 rows, one page" />
          </div>
          <div className="rotate-[0.5deg] sm:mt-8 sm:rotate-[1deg]">
            <PaperPreview template={paginated} lineCount={8} label="after · split by PageBreak" />
          </div>
          <p className="mt-1 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-ink-faint sm:col-span-2">
            declared geometry · {overflowPercent(audit)}% of the safe area on the broken page
          </p>
        </div>
      </Reveal>

      <section className="grid gap-6 border-y border-rule py-10 sm:grid-cols-3" aria-label="How it works">
        {[
          {
            step: "01",
            title: "Audit",
            body: "Declared row heights × count against the A4 safe area: FIT, OVERFLOW, or UNKNOWN. Hyper Elements' own document/overflow is quoted as the estimate it is.",
          },
          {
            step: "02",
            title: "Paginate",
            body: "One server action swaps the broken fixture for the paginated one: a real PageBreak after row eight plus a repeated PageFooter with page numbers.",
          },
          {
            step: "03",
            title: "Verify",
            body: "renderPdf() produces the file; the app reports the parsed page count and says UNKNOWN whenever it cannot verify something.",
          },
        ].map((item) => (
          <article key={item.step} className="flex flex-col gap-2">
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-vermilion">
              {item.step}
            </span>
            <h2 className="font-display text-xl font-semibold">{item.title}</h2>
            <p className="text-sm leading-relaxed text-ink-soft">{item.body}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" aria-label="Honest limits">
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-semibold">What this proves</h2>
          <ul className="flex flex-col gap-2 text-sm text-ink-soft">
            <li>• A 12-row invoice needs {audit.requiredHeightPt} pt and only {audit.usableHeightPt} pt fit.</li>
            <li>• The paginated variant fits, and its footer repeats on both pages.</li>
            <li>• Every verdict traces to arithmetic you can re-run: 62 pt masthead, 84 pt rows, 24 pt footer.</li>
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-semibold">What it does not claim</h2>
          <ul className="flex flex-col gap-2 text-sm text-ink-soft">
            <li>• No measured renderer bounding boxes — Hyper Elements does not measure text.</li>
            <li>• No glyph or font-coverage verdict; that is a different problem, left out on purpose.</li>
            <li>• No PASS on anything unverifiable. Unverifiable states print UNKNOWN.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
