import type { Diagnostic } from "@hyper-elements/react";
import { PAGE_MODEL, auditPages, chunk, rowsPerPage, toPx } from "./budget";
import type { Variant } from "./types";
import type { TemplateView } from "./types";

/**
 * Thin adapter: fixture → the shapes the routes need, plus the honesty labels
 * that keep every claim tied to declared geometry.
 */

export function planFromTemplate(template: TemplateView, lineCount: number, variant: Variant) {
  return auditPages({
    lineCount,
    lineItems: template.lineItems,
    page: template.page,
    kind: template.kind,
    variant,
    templatePageCount: variant === "after" ? 2 : 1,
  });
}

export function pageSplit(template: TemplateView, lineCount: number): number[] {
  const rows = template.lineItems.slice(0, lineCount);
  const rowHeightPt = rows[0]?.rowHeightPt ?? 84;
  return chunk(rows, rowsPerPage(template.page, rowHeightPt)).map((group) => group.length);
}

export { PAGE_MODEL, toPx };

export const HONESTY_LABEL =
  "Declared geometry only. Hyper Elements does not measure text; document/overflow is an estimate.";

export function severityRank(diagnostic: Diagnostic): number {
  return diagnostic.severity === "error" ? 0 : diagnostic.severity === "warning" ? 1 : 2;
}
