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
 * the audit does arithmetic on — it is not a second renderer. Each band (masthead,
 * rows, footer) is clipped to its declared height; type scales with the sheet so
 * nothing overlaps at narrow widths.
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
  const rowsHeight = footerTop - contentTop;
  const rowPct = (pt: number) => `${(pt / rowsHeight) * 100}%`;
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
          className="absolute left-0 right-0 flex flex-col justify-between overflow-hidden"
          style={{
            top: pct(page.marginPt),
            height: pct(PAGE_MODEL.headerPt),
            paddingInline: pct(page.marginPt),
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate text-[2.5cqw] font-semibold leading-none tracking-[0.18em] text-vermilion">
              {template.header.brand}
            </span>
            <span className="shrink-0 font-mono text-[2.3cqw] leading-none tracking-[0.12em] text-ink-faint">
              ISSUED 20 NOV 2026
            </span>
          </div>
          <div>
            <p className="font-display text-[4cqw] leading-none text-ink">
              Invoice {template.header.invoiceNo}
            </p>
            <div className="mt-px border-t-2 border-ink" />
            <div className="mt-px flex justify-between font-mono text-[2cqw] uppercase leading-none tracking-[0.16em] text-ink-faint">
              <span className="w-[62%]">Description</span>
              <span className="w-[14%]">Qty</span>
              <span className="w-[24%] text-right">Amount</span>
            </div>
          </div>
        </div>

        <div
          className="absolute left-0 right-0 overflow-hidden"
          style={{ top: pct(contentTop), height: pct(footerTop - contentTop) }}
        >
          {rows.map((row, index) => (
            <div
              key={`${row.sku}-${index}`}
              className="absolute left-0 right-0 flex items-center border-b border-rule/70"
              style={{
                top: rowPct(index * rowHeightPt),
                height: rowPct(rowHeightPt),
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
          ))}
        </div>

        <div
          className="absolute left-0 right-0 flex flex-col justify-between overflow-hidden"
          style={{
            top: pct(footerTop),
            height: pct(PAGE_MODEL.footerPt),
            paddingInline: pct(page.marginPt),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[2.1cqw] font-semibold leading-none tracking-[0.14em] text-press-green">
              TOTAL {money(subtotal)}
            </span>
            <span className="shrink-0 font-mono text-[2.1cqw] leading-none tracking-[0.1em] text-ink-faint">
              PAGE 1 OF 1
            </span>
          </div>
          <p className="truncate text-[1.7cqw] leading-none text-ink-faint">{template.footer.text}</p>
        </div>

        {showCutLine ? (
          <div
            className="absolute left-0 right-0 border-t border-dashed border-vermilion/70"
            style={{ top: pct(usableBottom) }}
          >
            <span className="absolute right-1 top-1 bg-paper-raised px-1 font-mono text-[2.4cqw] uppercase leading-none tracking-[0.16em] text-vermilion">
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
