import { NextResponse } from "next/server";
import { auditPages, overflowPercent } from "@/lib/budget";
import { buildInvoiceElement, inspectTemplate } from "@/lib/render-pdf";
import { preflightSchema, zodMessage } from "@/lib/schemas";
import { saveAudit } from "@/lib/stores";
import { getTemplate } from "@/lib/templates-repo";
import type { BudgetAuditView } from "@/lib/types";

// cacheComponents is on: route segment configs (runtime/dynamic) are not allowed,
// and POST handlers are dynamic by definition.

export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const parsed = preflightSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: zodMessage(parsed.error) }, { status: 400 });
  }

  const { templateId, lineCount } = parsed.data;
  const { template, live } = await getTemplate(templateId);
  if (!template) {
    return NextResponse.json({ error: "Fixture not found." }, { status: 404 });
  }

  const planned = auditPages({
    lineCount,
    lineItems: template.lineItems,
    page: template.page,
    kind: template.kind,
    variant: "before",
    templatePageCount: 1,
  });

  const hyper = inspectTemplate(buildInvoiceElement(template, lineCount, "before"));

  const audit: BudgetAuditView = {
    id: null,
    templateId,
    lineCount,
    variant: "before",
    assumedRowHeightPt: planned.assumedRowHeightPt,
    usableHeightPt: planned.usableHeightPt,
    requiredHeightPt: planned.requiredHeightPt,
    pages: planned.pages,
    verdict: planned.verdict,
    diagnostics: planned.diagnostics,
    createdAt: new Date().toISOString(),
    persisted: false,
    demo: !live,
  };

  const auditId = await saveAudit(audit);
  if (auditId) {
    audit.id = auditId;
    audit.persisted = true;
  }

  return NextResponse.json({
    audit,
    hyper,
    ratio: overflowPercent(planned),
    notice:
      "Budget arithmetic on declared row heights. Hyper Elements does not measure text; its document/overflow diagnostic is an estimate.",
  });
}
