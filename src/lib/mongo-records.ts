import type { Binary, ObjectId } from "mongodb";
import type {
  Diagnostic,
  TemplateKind,
  TemplateView,
  Verdict,
  Variant,
} from "./types";

export interface TemplateRecord extends Omit<TemplateView, "id" | "createdAt" | "updatedAt"> {
  _id: ObjectId;
  kind: TemplateKind;
  createdAt: Date;
  updatedAt: Date;
}

export interface BudgetAuditRecord {
  _id: ObjectId;
  templateId: string;
  lineCount: number;
  variant: Variant;
  assumedRowHeightPt: number;
  usableHeightPt: number;
  requiredHeightPt: number;
  pages: { page: number; rows: number; requiredHeightPt: number }[];
  verdict: Verdict;
  diagnostics: Diagnostic[];
  createdAt: Date;
}

export interface RenderRunRecord {
  _id: ObjectId;
  templateId: string;
  variant: Variant;
  lineCount: number;
  inputHash: string;
  pageCount: number | null;
  status: "ok" | "budget_fail" | "unknown";
  durationMs: number;
  createdAt: Date;
}

export interface ArtifactRecord {
  _id: ObjectId;
  runId: string;
  type: "pdf";
  filename: string;
  mime: "application/pdf";
  bytes: Binary;
  createdAt: Date;
}

export interface SubmissionRecord {
  _id: ObjectId;
  repoUrl: string;
  discussionUrl: string;
  status: "draft" | "submitted";
  createdAt: Date;
}
