import type { ObjectId } from "mongodb";

export type TemplateKind = "invoice_broken" | "invoice_paginated";
export type Verdict = "FIT" | "OVERFLOW" | "UNKNOWN";
export type Variant = "before" | "after";

export interface PageSpec {
  format: "A4";
  widthPt: number;
  heightPt: number;
  marginPt: number;
  safeBottomPt: number;
}

export interface LineItem {
  sku: string;
  label: string;
  qty: number;
  amountCents: number;
  rowHeightPt: number;
}

export interface Diagnostic {
  code: string;
  severity: "error" | "warning" | "note";
  message: string;
  path?: string;
}

/** The persisted document shape. */
export interface TemplateRecord {
  _id: ObjectId;
  slug: string;
  kind: TemplateKind;
  page: PageSpec;
  lineItems: LineItem[];
  header: { brand: string; invoiceNo: string };
  footer: { text: string };
  breaks: { afterLine: number }[];
  fontStack: string[];
  createdAt: Date;
  updatedAt: Date;
}

/** Serializable view sent to client components and API responses. */
export interface TemplateView {
  id: string;
  slug: string;
  kind: TemplateKind;
  page: PageSpec;
  lineItems: LineItem[];
  header: { brand: string; invoiceNo: string };
  footer: { text: string };
  breaks: { afterLine: number }[];
  fontStack: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BudgetAuditView {
  id: string | null;
  templateId: string;
  lineCount: number;
  variant: Variant;
  assumedRowHeightPt: number;
  usableHeightPt: number;
  requiredHeightPt: number;
  pages: { page: number; rows: number; requiredHeightPt: number }[];
  verdict: Verdict;
  diagnostics: Diagnostic[];
  createdAt: string;
  persisted: boolean;
  demo: boolean;
}

export interface RenderRunView {
  id: string | null;
  templateId: string;
  variant: Variant;
  lineCount: number;
  inputHash: string;
  pageCount: number | null;
  status: "ok" | "budget_fail" | "unknown";
  durationMs: number;
  createdAt: string;
  persisted: boolean;
  demo: boolean;
}

export interface RenderResult extends RenderRunView {
  artifactId: string;
  /** Base64 PDF bytes, only present when the run could not be persisted. */
  inlinePdfBase64?: string;
  downloadUrl: string;
  verified: {
    pageCount: "PASS" | "UNKNOWN";
    footerInTree: "PASS" | "UNKNOWN";
    auditVerdict: Verdict;
    label: string;
  };
}

export interface CapturedFixtures {
  beforePdf: string;
  afterPdf: string;
  beforePng?: string;
  afterPng?: string;
  capturedAt: string;
}
