import type {
  Diagnostic,
  LineItem,
  PageSpec,
  TemplateKind,
  Variant,
  Verdict,
} from "./types";

/**
 * The declared-geometry model behind every verdict.
 *
 * These numbers are OUR budget, not a measurement by the renderer. Hyper Elements
 * says outright that it does not measure text and that `document/overflow` is an
 * estimate, so Paginate Studio only ever audits declared row heights against the
 * declared A4 safe area. Nothing here is inferred from rendered pixels.
 */
export const PAGE_MODEL = {
  /** Brand block that opens page 1, in pt. */
  headerPt: 62,
  /** Repeated footer strip drawn on every page, in pt. */
  footerPt: 24,
  /** "continued" line that opens every page after the first, in pt. */
  runningHeadPt: 36,
} as const;

/** 96 CSS px to the inch, 72 pt to the inch. */
export const PT_TO_PX = 96 / 72;

const round2 = (value: number) => Math.round(value * 100) / 100;

export function toPx(pt: number): number {
  return Math.round(pt * PT_TO_PX);
}

/** The room a page gives its content once margins are removed. */
export function usableHeightPt(page: PageSpec): number {
  return round2(page.heightPt - page.marginPt * 2);
}

/** How many fixed-height rows page 1 holds before it overflows. */
export function rowsPerPage(page: PageSpec, rowHeightPt: number): number {
  const room = usableHeightPt(page) - PAGE_MODEL.headerPt - PAGE_MODEL.footerPt;
  if (rowHeightPt <= 0) return 1;
  return Math.max(1, Math.floor(room / rowHeightPt));
}

export interface PagePlan {
  page: number;
  rows: number;
  requiredHeightPt: number;
}

export interface AuditInput {
  lineCount: number;
  lineItems: LineItem[];
  page: PageSpec;
  kind: TemplateKind;
  variant: Variant;
  /** How many pages the authored template was written to produce. */
  templatePageCount: number;
}

export interface AuditResult {
  variant: Variant;
  lineCount: number;
  assumedRowHeightPt: number;
  usableHeightPt: number;
  requiredHeightPt: number;
  pages: PagePlan[];
  verdict: Verdict;
  diagnostics: Diagnostic[];
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size <= 0) return [items.slice()];
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    groups.push(items.slice(index, index + size));
  }
  return groups.length > 0 ? groups : [[]];
}

/**
 * Plan the pages for a variant.
 *
 * `before` is the broken fixture: everything on one page, whatever the height.
 * `after` is the paginated fixture: split into as many pages as the declared
 * row budget needs, using the same chunk size the template's PageBreaks use.
 */
export function planPages(input: AuditInput): PagePlan[] {
  const rows = input.lineItems.slice(0, input.lineCount);
  const rowHeightPt = rows[0]?.rowHeightPt ?? 0;
  const perPage = rowsPerPage(input.page, rowHeightPt);

  if (input.variant === "before") {
    return [
      {
        page: 1,
        rows: rows.length,
        requiredHeightPt: round2(
          PAGE_MODEL.headerPt + rows.length * rowHeightPt + PAGE_MODEL.footerPt,
        ),
      },
    ];
  }

  return chunk(rows, perPage).map((group, index) => ({
    page: index + 1,
    rows: group.length,
    requiredHeightPt: round2(
      (index === 0 ? PAGE_MODEL.headerPt : PAGE_MODEL.runningHeadPt) +
        group.length * rowHeightPt +
        PAGE_MODEL.footerPt,
    ),
  }));
}

export function auditPages(input: AuditInput): AuditResult {
  const pages = planPages(input);
  const usable = usableHeightPt(input.page);
  const worst = pages.reduce(
    (max, page) => Math.max(max, page.requiredHeightPt),
    0,
  );
  const verdict: Verdict = worst <= usable ? "FIT" : "OVERFLOW";
  const rowHeightPt = input.lineItems[0]?.rowHeightPt ?? 0;

  const diagnostics: Diagnostic[] = pages.map((page) => ({
    code: "pagefit/budget",
    severity: verdict === "FIT" ? "note" : "warning",
    message:
      page.requiredHeightPt <= usable
        ? `Page ${page.page}: ${page.rows} row(s) need ${page.requiredHeightPt} pt of ${usable} pt of room.`
        : `Page ${page.page}: ${page.rows} row(s) need ${page.requiredHeightPt} pt but only ${usable} pt fit — the rest is cut off.`,
    path: `pages[${page.page - 1}]`,
  }));

  if (verdict === "OVERFLOW") {
    diagnostics.push({
      code: "pagefit/silent-cut",
      severity: "error",
      message:
        "Declared geometry overflows the A4 safe area. Export would clip content without an error.",
    });
  }

  return {
    variant: input.variant,
    lineCount: input.lineCount,
    assumedRowHeightPt: rowHeightPt,
    usableHeightPt: usable,
    requiredHeightPt: worst,
    pages,
    verdict,
    diagnostics,
  };
}

/** "about 144%" — how far past the safe area the tallest page runs. */
export function overflowPercent(result: Pick<AuditResult, "requiredHeightPt" | "usableHeightPt">): number {
  if (result.usableHeightPt <= 0) return 0;
  return Math.round((result.requiredHeightPt / result.usableHeightPt) * 100);
}
