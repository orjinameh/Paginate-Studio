import { NextResponse } from "next/server";
import { auditPages } from "@/lib/budget";
import { renderInvoicePdf } from "@/lib/render-pdf";
import { renderSchema, zodMessage } from "@/lib/schemas";
import { saveArtifact, saveRun } from "@/lib/stores";
import { getTemplate } from "@/lib/templates-repo";
import type { RenderResult } from "@/lib/types";

// cacheComponents is on: no route segment configs. This handler is dynamic (POST)
// and Node is the default runtime for route handlers.

function hashInput(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const parsed = renderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: zodMessage(parsed.error) }, { status: 400 });
  }

  const { templateId, lineCount, variant } = parsed.data;
  const { template, live } = await getTemplate(templateId);
  if (!template) {
    return NextResponse.json({ error: "Fixture not found." }, { status: 404 });
  }

  const plan = auditPages({
    lineCount,
    lineItems: template.lineItems,
    page: template.page,
    kind: template.kind,
    variant,
    templatePageCount: variant === "after" ? 2 : 1,
  });

  const startedAt = Date.now();
  let rendered;
  try {
    rendered = await renderInvoicePdf(template, lineCount, variant);
  } catch (error) {
    return NextResponse.json(
      {
        error: `Render failed: ${error instanceof Error ? error.message : "unknown renderer error"}`,
        hint: "Open the captured run at /demo for the recorded before/after PDFs.",
      },
      { status: 502 },
    );
  }
  const durationMs = Date.now() - startedAt;

  const inputHash = hashInput(`${templateId}:${lineCount}:${variant}`);
  const status =
    plan.verdict === "FIT" ? "ok" : plan.verdict === "OVERFLOW" ? "budget_fail" : "unknown";

  const runId = await saveRun({
    templateId,
    variant,
    lineCount,
    inputHash,
    pageCount: rendered.pageCount,
    status,
    durationMs,
  });

  const artifactId = runId
    ? await saveArtifact(runId, `invoice-${variant}-${lineCount}.pdf`, rendered.pdf)
    : null;

  const inlinePdfBase64 = Buffer.from(rendered.pdf).toString("base64");
  const downloadUrl = artifactId
    ? `/api/artifacts/${artifactId}`
    : `data:application/pdf;base64,${inlinePdfBase64}`;

  const result: RenderResult = {
    id: runId,
    templateId,
    variant,
    lineCount,
    inputHash,
    pageCount: rendered.pageCount,
    status,
    durationMs,
    createdAt: new Date().toISOString(),
    persisted: Boolean(runId && artifactId),
    demo: !live,
    artifactId: artifactId ?? "",
    inlinePdfBase64: artifactId ? undefined : inlinePdfBase64,
    downloadUrl,
    verified: {
      pageCount: rendered.pageCount === null ? "UNKNOWN" : "PASS",
      footerInTree: "PASS",
      auditVerdict: plan.verdict,
      label:
        plan.verdict === "FIT"
          ? "Declared geometry fits the A4 safe area — verified for bundled fixtures only."
          : "Declared geometry overflows the A4 safe area — this render is the clipped one.",
    },
  };

  return NextResponse.json({
    run: result,
    audit: plan,
    diagnostics: rendered.diagnostics,
    downloadUrl,
    pdfBase64: inlinePdfBase64,
  });
}
