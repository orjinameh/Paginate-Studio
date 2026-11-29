import "server-only";

import type { ObjectId } from "mongodb";
import { MongoUnavailableError, isMongoConfigured, templatesCollection } from "./mongodb";
import type { TemplateRecord } from "./mongo-records";
import { seedTemplateById, seedTemplates } from "./seed-data";
import type { TemplateView } from "./types";

function toView(record: TemplateRecord): TemplateView {
  const { _id, createdAt, updatedAt, ...rest } = record;
  return {
    id: String(_id),
    ...rest,
    createdAt: createdAt instanceof Date ? createdAt.toISOString() : String(createdAt),
    updatedAt: updatedAt instanceof Date ? updatedAt.toISOString() : String(updatedAt),
  };
}

/**
 * Reads fall back to the bundled seed fixtures whenever Mongo is not configured
 * or unreachable. The studio then still works and says so, instead of pretending.
 */
export async function listTemplates(): Promise<{ templates: TemplateView[]; live: boolean }> {
  if (!isMongoConfigured()) return { templates: seedTemplates, live: false };
  try {
    const collection = await templatesCollection();
    const records = await collection.find({}).sort({ slug: 1 }).toArray();
    if (records.length === 0) return { templates: seedTemplates, live: false };
    return { templates: records.map(toView), live: true };
  } catch (error) {
    if (error instanceof MongoUnavailableError || error instanceof Error) {
      return { templates: seedTemplates, live: false };
    }
    throw error;
  }
}

export async function getTemplate(id: string): Promise<{ template: TemplateView | null; live: boolean }> {
  const seeded = seedTemplateById(id);
  if (!isMongoConfigured()) return { template: seeded ?? null, live: false };

  try {
    const collection = await templatesCollection();
    const record = await collection.findOne({ _id: id as unknown as ObjectId });
    if (record) return { template: toView(record), live: true };
    return { template: seeded ?? null, live: false };
  } catch {
    return { template: seeded ?? null, live: false };
  }
}
