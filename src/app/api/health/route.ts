import { NextResponse } from "next/server";
import { isMongoConfigured, mongoPing } from "@/lib/mongodb";

// cacheComponents is on: no route segment configs. A GET that reads live state
// stays dynamic because it reads the database at request time.
export async function GET() {
  const configured = isMongoConfigured();
  const reachable = configured ? await mongoPing() : false;
  return NextResponse.json(
    {
      ok: true,
      mongo: { configured, reachable },
      mode: reachable ? "mongo" : "seed",
      note: reachable
        ? "Live Mongo reads and writes."
        : "Bundled fixtures for reads; writes report persisted: false.",
    },
    { status: 200 },
  );
}
