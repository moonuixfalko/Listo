import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/db";
import { contentTypeForName, resolveUploadName } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
) {
  const { name } = await context.params;
  const safeName = resolveUploadName(name);

  if (!safeName) {
    return new Response("Foto tidak ditemukan.", { status: 404 });
  }

  try {
    const bytes = await fs.readFile(path.join(UPLOAD_DIR, safeName));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentTypeForName(safeName),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Foto tidak ditemukan.", { status: 404 });
  }
}
