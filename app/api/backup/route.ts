import { exportJsonBackup, exportZipBackup, restoreBackup } from "@/lib/backup";
import { todayISO } from "@/lib/money";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function filename(extension: string): string {
  return `listo-backup-${todayISO()}.${extension}`;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  const format = new URL(request.url).searchParams.get("format");

  try {
    if (format === "json") {
      const body = exportJsonBackup();
      return new Response(body, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename("json")}"`,
        },
      });
    }

    const zip = await exportZipBackup();
    const body = new Uint8Array(zip);
    return new Response(body.buffer, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename("zip")}"`,
      },
    });
  } catch (error) {
    return json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal membuat cadangan.",
      },
      500,
    );
  }
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("backup");

    if (!(file instanceof File)) {
      return json({ ok: false, message: "Pilih berkas cadangan (.zip atau .json)." }, 400);
    }

    if (file.size === 0) {
      return json({ ok: false, message: "Berkas cadangan kosong." }, 400);
    }

    const summary = await restoreBackup(await file.arrayBuffer(), file.name);
    return json({ ok: true, ...summary });
  } catch (error) {
    return json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal memulihkan cadangan.",
      },
      400,
    );
  }
}
