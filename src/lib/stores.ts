import "server-only";

import {
  MongoUnavailableError,
  artifactsCollection,
  auditsCollection,
  isMongoConfigured,
  runsCollection,
} from "./mongodb";
import type { Binary, ObjectId } from "mongodb";
import type { BudgetAuditView } from "./types";
import type { ArtifactRecord, BudgetAuditRecord, RenderRunRecord } from "./mongo-records";

/**
 * Every write is best-effort and reported honestly: `persisted: false` means
 * the run happened but nothing was stored, so the UI can say so.
 */
async function attempt<T>(work: () => Promise<T>): Promise<T | null> {
  if (!isMongoConfigured()) return null;
  try {
    return await work();
  } catch (error) {
    if (error instanceof MongoUnavailableError || error instanceof Error) return null;
    throw error;
  }
}

export async function saveAudit(audit: BudgetAuditView): Promise<string | null> {
  const inserted = await attempt(async () => {
    const collection = await auditsCollection();
    const record: Omit<BudgetAuditRecord, "_id"> = {
      templateId: audit.templateId,
      lineCount: audit.lineCount,
      variant: audit.variant,
      assumedRowHeightPt: audit.assumedRowHeightPt,
      usableHeightPt: audit.usableHeightPt,
      requiredHeightPt: audit.requiredHeightPt,
      pages: audit.pages,
      verdict: audit.verdict,
      diagnostics: audit.diagnostics,
      createdAt: new Date(),
    };
    const result = await collection.insertOne(record as BudgetAuditRecord);
    return String(result.insertedId);
  });
  return inserted ?? null;
}

export async function saveRun(
  run: Omit<RenderRunRecord, "_id" | "createdAt">,
): Promise<string | null> {
  const inserted = await attempt(async () => {
    const collection = await runsCollection();
    const result = await collection.insertOne({
      ...run,
      createdAt: new Date(),
    } as RenderRunRecord);
    return String(result.insertedId);
  });
  return inserted ?? null;
}

export async function saveArtifact(
  runId: string,
  filename: string,
  bytes: Uint8Array,
): Promise<string | null> {
  const inserted = await attempt(async () => {
    const collection = await artifactsCollection();
    const binary = bytes as unknown as Binary;
    const result = await collection.insertOne({
      runId,
      type: "pdf",
      filename,
      mime: "application/pdf",
      bytes: binary,
      createdAt: new Date(),
    } as unknown as ArtifactRecord);
    return String(result.insertedId);
  });
  return inserted ?? null;
}

export async function readArtifact(
  id: string,
): Promise<{ bytes: Uint8Array; filename: string } | null> {
  return attempt(async () => {
    const collection = await artifactsCollection();
    const record = await collection.findOne({ _id: id as unknown as ObjectId });
    if (!record) return null;

    // mongodb's Binary and Buffer both expose a Uint8Array view of the bytes.
    const stored: unknown = record.bytes;
    let bytes: Uint8Array | null = null;
    if (stored instanceof Uint8Array) {
      bytes = stored;
    } else if (typeof stored === "object" && stored !== null && "value" in stored) {
      const value = (stored as { value?: unknown }).value;
      if (value instanceof Uint8Array) bytes = value;
      else if (Buffer.isBuffer(value)) bytes = new Uint8Array(value);
    } else if (Buffer.isBuffer(stored)) {
      bytes = new Uint8Array(stored);
    }

    if (!bytes) return null;
    return { bytes, filename: record.filename };
  });
}
