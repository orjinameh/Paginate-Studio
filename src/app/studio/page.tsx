import type { Metadata } from "next";
import StudioClient from "@/components/StudioClient";
import { defaultTemplates } from "@/lib/seed-data";

export const metadata: Metadata = {
  title: "Studio — Paginate Studio",
  description:
    "Audit an invoice's declared row heights against the A4 safe area, then apply Hyper Elements pagination.",
};

export default function StudioPage() {
  const { broken, paginated } = defaultTemplates();

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-vermilion">
          Step 2 · prove it
        </p>
        <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
          Audit, then paginate.
        </h1>
        <p className="max-w-2xl text-ink-soft">
          The sheet on the left is drawn from the fixture&apos;s own declared geometry. Run the
          preflight to compare declared row heights with the A4 safe area, then apply pagination to
          render the same invoice as a real two-page Hyper Elements <code className="font-mono text-[0.9em]">&lt;Document&gt;</code>.
        </p>
      </header>

      <StudioClient broken={broken} paginated={paginated} />
    </div>
  );
}
