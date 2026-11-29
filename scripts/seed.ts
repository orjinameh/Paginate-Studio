import seed from "../data/seed.json";
import { MongoClient, ObjectId } from "mongodb";

interface SeedTemplate {
  _id: string;
  slug: string;
  kind: string;
  page: { format: string; widthPt: number; heightPt: number; marginPt: number; safeBottomPt: number };
  lineItems: { sku: string; label: string; qty: number; amountCents: number; rowHeightPt: number }[];
  header: { brand: string; invoiceNo: string };
  footer: { text: string };
  breaks: { afterLine: number }[];
  fontStack: string[];
  createdAt: string;
  updatedAt: string;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set — nothing to seed. The app falls back to data/seed.json.");
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const collection = client.db(process.env.MONGODB_DB ?? "hyper_template").collection("templates");

  const templates = (seed as unknown as { templates: SeedTemplate[] }).templates;
  for (const template of templates) {
    const { _id, createdAt, updatedAt, ...rest } = template;
    await collection.replaceOne(
      { slug: rest.slug },
      {
        _id: new ObjectId(_id),
        ...rest,
        createdAt: new Date(createdAt),
        updatedAt: new Date(updatedAt),
      },
      { upsert: true },
    );
    console.log(`seeded ${rest.slug}`);
  }

  await client.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
