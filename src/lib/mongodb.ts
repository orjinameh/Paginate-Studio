import "server-only";

import {
  MongoClient,
  ObjectId,
  type Collection,
  type Db,
} from "mongodb";
import type {
  ArtifactRecord,
  BudgetAuditRecord,
  RenderRunRecord,
  SubmissionRecord,
  TemplateRecord,
} from "./mongo-records";

interface MongoGlobalCache {
  clientPromise?: Promise<MongoClient>;
}

const globalForMongo = globalThis as unknown as MongoGlobalCache;

export class MongoUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MongoUnavailableError";
  }
}

export function mongoUri(): string | undefined {
  return process.env.MONGODB_URI?.trim() || undefined;
}

export function mongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || "hyper_template";
}

export function isMongoConfigured(): boolean {
  return Boolean(mongoUri());
}

function clientPromise(): Promise<MongoClient> {
  const uri = mongoUri();
  if (!uri) {
    throw new MongoUnavailableError(
      "MONGODB_URI is not set. Reads use bundled seed data; writes are unavailable.",
    );
  }

  if (!globalForMongo.clientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 4000,
      maxPoolSize: 10,
    });
    // Cache the promise so dev hot reload never opens a second connection pool.
    globalForMongo.clientPromise = client.connect().catch((error: unknown) => {
      globalForMongo.clientPromise = undefined;
      throw new MongoUnavailableError(
        `MongoDB is unreachable: ${error instanceof Error ? error.message : "unknown connection error"}`,
      );
    });
  }

  return globalForMongo.clientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await clientPromise();
  return client.db(mongoDbName());
}

export async function mongoPing(): Promise<boolean> {
  if (!isMongoConfigured()) return false;
  try {
    const client = await clientPromise();
    await client.db(mongoDbName()).command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

/** Typed collection helpers. Never imported by client components. */
export async function templatesCollection(): Promise<Collection<TemplateRecord>> {
  return (await getDb()).collection<TemplateRecord>("templates");
}

export async function auditsCollection(): Promise<Collection<BudgetAuditRecord>> {
  return (await getDb()).collection<BudgetAuditRecord>("budgetAudits");
}

export async function runsCollection(): Promise<Collection<RenderRunRecord>> {
  return (await getDb()).collection<RenderRunRecord>("renderRuns");
}

export async function artifactsCollection(): Promise<Collection<ArtifactRecord>> {
  return (await getDb()).collection<ArtifactRecord>("artifacts");
}

export async function submissionsCollection(): Promise<Collection<SubmissionRecord>> {
  return (await getDb()).collection<SubmissionRecord>("submissions");
}

export { ObjectId };
