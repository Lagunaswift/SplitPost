import { NextRequest, NextResponse } from "next/server";
import { readFile, readdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import JSZip from "jszip";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: batchId } = await params;

  if (!/^[a-zA-Z0-9_-]+$/.test(batchId)) {
    return NextResponse.json({ error: "Invalid batch id" }, { status: 400 });
  }

  const batchDir = join(tmpdir(), "carousel", batchId);

  try {
    const files = await readdir(batchDir);
    const pngFiles = files.filter((f) => f.endsWith(".png")).sort();

    if (pngFiles.length === 0) {
      return NextResponse.json({ error: "No images found" }, { status: 404 });
    }

    const zip = new JSZip();
    for (const file of pngFiles) {
      const buffer = await readFile(join(batchDir, file));
      // Name slides sequentially: slide-01.png, slide-02.png, etc.
      const idx = pngFiles.indexOf(file);
      zip.file(`slide-${String(idx + 1).padStart(2, "0")}.png`, buffer);
    }

    const zipBuffer = await zip.generateAsync({ type: "arraybuffer" });

    return new Response(zipBuffer, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="carousel-${batchId.slice(0, 8)}.zip"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Download not found" }, { status: 404 });
  }
}
