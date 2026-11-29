import { MongoClient } from "mongodb";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set — indexes are only needed with a database.");
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB ?? "hyper_template");

  await db.collection("templates").createIndex({ slug: 1 }, { unique: true });
  await db.collection("templates").createIndex({ kind: 1, updatedAt: -1 });
  await db.collection("budgetAudits").createIndex({ templateId: 1, createdAt: -1 });
  await db.collection("budgetAudits").createIndex({ createdAt: 1 }, { expireAfterSeconds: 2_592_000 });
  await db.collection("renderRuns").createIndex({ templateId: 1, variant: 1, createdAt: -1 });
  await db.collection("renderRuns").createIndex({ createdAt: 1 }, { expireAfterSeconds: 2_592_000 });
  await db.collection("artifacts").createIndex({ runId: 1, type: 1 }, { unique: true });
  await db.collection("artifacts").createIndex({ createdAt: 1 }, { expireAfterSeconds: 604_800 });

  console.log("indexes ready");
  await client.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
