import { NextResponse } from "next/server";
import { isBlobStorageEnabled, loadMasterCsv, saveMasterCsv } from "@/lib/data";
import { mergeMasterRows, parseMfStaffExport, serializeMasterCsv } from "@/lib/members";
import { loadMaster } from "@/lib/staff";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "CSVファイルを選択してください" }, { status: 400 });
    }
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "ファイルが大きすぎます（2MBまで）" }, { status: 400 });
    }

    const text = await file.text();
    const incoming = parseMfStaffExport(text);
    const existing = loadMaster(await loadMasterCsv());
    const { added, skipped, next } = mergeMasterRows(existing, incoming);

    if (added.length) {
      await saveMasterCsv(serializeMasterCsv(next));
    }

    return NextResponse.json({
      added,
      skippedCount: skipped.length,
      total: next.length,
      storage: isBlobStorageEnabled() ? "blob" : "local",
      message:
        added.length === 0
          ? `新規メンバーはありませんでした（既存 ${skipped.length} 名は無視）。`
          : `${added.length} 名をマスターに追加しました（既存 ${skipped.length} 名は無視）。`,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
