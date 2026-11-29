import { PAGE_MODEL } from "@/lib/budget";
import type { TemplateView } from "@/lib/types";

const money = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface PaperPreviewProps {
  template: TemplateView;
  lineCount: number;
  /** true → draw the cut line where the safe area ends. */
  showCutLine?: boolean;
  label?: string;
}

/**
 * The sheet on screen. Every measurement is a percentage of the A4 page taken
 * from the fixture's own declared geometry, so what you see is the same budget
 * the audit does arithmetic on — it is not a second renderer. Type is sized in
 * container query units so the invoice stays legible when the sheet is narrow.
 */
export default function PaperPreview({
  template,
  lineCount,
  showCutLine = true,
  label,
}: PaperPreviewProps) {
  const { page } = template;
  const rows = template.lineItems.slice(0, lineCount);
  const rowHeightPt = rows[0]?.rowHeightPt ?? 84;
  const pct = (pt: number) => `${(pt / page.heightPt) * 100}%`;

  const contentTop = page.marginPt + PAGE_MODEL.headerPt;
  const usableBottom = page.heightPt - page.marginPt;
  const footerTop = usableBottom - PAGE_MODEL.footerPt;
  const subtotal = rows.reduce((sum, item) => sum + item.amountCents, 0);

  return (
    <figure className="flex flex-col gap-2">
      <div
        className="paper-sheet relative overflow-hidden rounded-sm border border-rule bg-paper-raised shadow-[var(--shadow-level-3)]"
        style={{ aspectRatio: `${page.widthPt} / ${page.heightPt}` }}
        aria-label={label ? `A4 page preview: ${label}` : "A4 page preview"}
        role="img"
      >
        <div
          className="absolute left-0 right-0 flex items-baseline justify-between gap-2"
          style={{ top: pct(page.marginPt), paddingInline: pct(page.marginPt) }}
        >
          <span className="text-[3.6cqw] font-semibold leading-tight tracking-[0.18em] text-vermilion">
            {template.header.brand}
          </span>
          <span className="font-mono text-[3.2cqw] leading-tight tracking-[0.12em] text-ink-faint">
            ISSUED 20 NOV 2026
          </span>
        </div>
        <div
          className="absolute left-0 right-0"
          style={{ top: pct(page.marginPt + 18), paddingInline: pct(page.marginPt) }}
        >
          <p className="font-display text-[5.4cqw] leading-none text-ink">
            Invoice {template.header.invoiceNo}
          </p>
          <div className="mt-1 border-t-2 border-ink" />
          <div className="mt-1 flex justify-between font-mono text-[3cqw] uppercase leading-tight tracking-[0.16em] text-ink-faint">
            <span className="w-[62%]">Description</span>
            <span className="w-[14%]">Qty</span>
            <span className="w-[24%] text-right">Amount</span>
          </div>
        </div>

        {rows.map((row, index) => {
          const top = contentTop + index * rowHeightPt;
          return (
            <div
              key={`${row.sku}-${index}`}
              className="absolute left-0 right-0 flex items-center border-b border-rule/70"
              style={{
                top: pct(top),
                height: pct(rowHeightPt),
                paddingInline: pct(page.marginPt),
              }}
            >
              <div className="w-[62%] min-w-0">
                <p className="truncate text-[3.4cqw] font-medium leading-tight text-ink">{row.label}</p>
                <p className="font-mono text-[2.9cqw] leading-tight tracking-[0.08em] text-ink-faint">
                  {row.sku}
                </p>
              </div>
              <p className="w-[14%] font-mono text-[3.1cqw] leading-tight text-ink-soft">{row.qty}</p>
              <p className="w-[24%] text-right font-mono text-[3.1cqw] leading-tight text-ink">
                {money(row.amountCents)}
              </p>
            </div>
          );
        })}

        <div
          className="absolute left-0 right-0"
          style={{ top: pct(footerTop), paddingInline: pct(page.marginPt) }}
        >
          <div className="flex items-center justify-between gap-2 border-t border-ink pt-1">
            <span className="truncate text-[3.2cqw] font-semibold tracking-[0.14em] text-press-green">
              TOTAL {money(subtotal)}
            </span>
            <span className="shrink-0 font-mono text-[2.9cqw] tracking-[0.1em] text-ink-faint">
              PAGE 1 OF 1
            </span>
          </div>
          <p className="mt-0.5 truncate text-[2.7cqw] text-ink-faint">{template.footer.text}</p>
        </div>

        {showCutLine ? (
          <div
            className="absolute left-0 right-0 border-t border-dashed border-vermilion/70"
            style={{ top: pct(page.heightPt - page.marginPt) }}
          >
            <span className="absolute right-1 -top-2 bg-paper-raised px-1 font-mono text-[2.8cqw] uppercase tracking-[0.16em] text-vermilion">
              safe area
            </span>
          </div>
        ) : null}
      </div>
      {label ? (
        <figcaption className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-ink-faint">
          {label}
        </figcaption>
      ) : null}
    </figure>
  );
}
