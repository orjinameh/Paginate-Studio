import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Paginate Studio — prove the footer was clipped",
  description:
    "An A4 invoice template that audits its declared row heights and ships a paginated Hyper Elements PDF with the total on the page.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="grain flex min-h-full flex-col bg-paper text-ink">
        <header className="border-b border-rule bg-paper-raised/80">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-8">
            <Link href="/" className="group flex items-baseline gap-2 no-underline">
              <span className="font-display text-xl font-semibold tracking-tight">Paginate</span>
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-vermilion">Studio</span>
            </Link>
            <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-0.5 text-xs sm:gap-1 sm:text-sm">
              <Link href="/" className="rounded-sm px-2 py-2 text-ink-soft hover:bg-paper hover:text-ink sm:px-3">Proof</Link>
              <Link href="/studio" className="rounded-sm px-2 py-2 text-ink-soft hover:bg-paper hover:text-ink sm:px-3">Studio</Link>
              <Link href="/demo" className="rounded-sm px-2 py-2 text-ink-soft hover:bg-paper hover:text-ink sm:px-3">Captured run</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-14">{children}</main>
        <footer className="border-t border-rule px-5 py-6 sm:px-8">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 text-xs text-ink-soft">
            <p>Bundled fixtures only · no measured renderer boxes · Hyper Elements &lt;Document&gt;</p>
            <p className="font-mono uppercase tracking-wider">A4 · 595.28 × 841.89 pt</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
