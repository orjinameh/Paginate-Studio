import "server-only";

import { createElement, type ReactElement } from "react";
import { validate } from "@hyper-elements/react";
import { renderPdf } from "@hyper-elements/react/pdf";
import { BUNDLED_FONT_BYTES, BUNDLED_FONT_FAMILY } from "./fonts";
import { InvoiceDocument } from "./hyper/templates";
import type { Diagnostic, TemplateView, Variant } from "./types";

export function buildInvoiceElement(
  template: TemplateView,
  lineCount: number,
  variant: Variant,
): ReactElement {
  return createElement(InvoiceDocument, {
    invoice: {
      header: template.header,
      footer: template.footer,
      page: template.page,
      lineItems: template.lineItems,
    },
    lineCount,
    paginated: variant === "after",
  });
}

function toDiagnostic(diagnostic: {
  code: string;
  severity: string;
  message: string;
  path?: string;
}): Diagnostic {
  const severity =
    diagnostic.severity === "error" || diagnostic.severity === "warning"
      ? diagnostic.severity
      : "note";
  return {
    code: diagnostic.code,
    severity,
    message: diagnostic.message,
    path: diagnostic.path,
  };
}

/** What Hyper Elements itself says about the template — never a measurement of it. */
export function inspectTemplate(element: ReactElement): {
  diagnostics: Diagnostic[];
  valid: boolean;
} {
  try {
    const result = validate(element);
    return { diagnostics: result.diagnostics.map(toDiagnostic), valid: result.valid };
  } catch (error) {
    return {
      valid: false,
      diagnostics: [
        {
          code: "elements/validate-threw",
          severity: "error",
          message: error instanceof Error ? error.message : "validate() failed",
        },
      ],
    };
  }
}

function countPdfPages(bytes: Uint8Array): number | null {
  const text = new TextDecoder("latin1").decode(bytes);
  const matches = text.match(/\/Type\s*\/Page[^s]/g);
  return matches && matches.length > 0 ? matches.length : null;
}

export interface RenderedPdf {
  pdf: Uint8Array;
  pageCount: number | null;
  diagnostics: Diagnostic[];
}

export async function renderInvoicePdf(
  template: TemplateView,
  lineCount: number,
  variant: Variant,
): Promise<RenderedPdf> {
  const element = buildInvoiceElement(template, lineCount, variant);
  const result = await renderPdf(element, {
    fonts: [{ family: BUNDLED_FONT_FAMILY, src: BUNDLED_FONT_BYTES }],
  });
  return {
    pdf: result.pdf,
    pageCount: countPdfPages(result.pdf),
    diagnostics: result.diagnostics.map(toDiagnostic),
  };
}
