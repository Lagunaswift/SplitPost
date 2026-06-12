import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: "Invalid image id" }, { status: 400 });
  }

  // id format: batchId-slideIndex (e.g. "abc123-0")
  const dashIdx = id.lastIndexOf("-");
  if (dashIdx === -1) {
    return NextResponse.json({ error: "Invalid image id" }, { status: 400 });
  }
  const batchId = id.slice(0, dashIdx);
  const filename = `${id}.png`;
  const filePath = join(tmpdir(), "carousel", batchId, filename);

  try {
    const buffer = await readFile(filePath);
    return new Response(buffer.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
