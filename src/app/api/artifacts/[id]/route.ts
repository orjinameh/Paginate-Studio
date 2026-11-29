import { NextResponse } from "next/server";
import { artifactIdSchema } from "@/lib/schemas";
import { readArtifact } from "@/lib/stores";

// cacheComponents is on: no route segment configs.

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = artifactIdSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported artifact id." }, { status: 400 });
  }

  const artifact = await readArtifact(parsed.data);
  if (!artifact) {
    return NextResponse.json(
      {
        error: "Artifact not found or storage is unavailable.",
        hint: "POST /api/render again, or open /demo for the captured PDFs.",
      },
      { status: 404 },
    );
  }

  return new Response(artifact.bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${artifact.filename}"`,
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}
