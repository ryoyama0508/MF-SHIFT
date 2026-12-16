import { NextResponse } from "next/server";
import { isBlobStorageEnabled, loadExcludedStaffIds, loadMasterCsv, saveExcludedStaffIds } from "@/lib/data";
import { loadMaster } from "@/lib/staff";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; excluded?: boolean };
    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "スタッフIDが必要です" }, { status: 400 });
    }

    const master = loadMaster(await loadMasterCsv());
    if (!master.some((r) => r.スタッフID === id)) {
      return NextResponse.json({ error: "マスターに存在しないスタッフIDです" }, { status: 404 });
    }

    const current = new Set(await loadExcludedStaffIds());
    if (body.excluded) current.add(id);
    else current.delete(id);

    await saveExcludedStaffIds([...current]);

    return NextResponse.json({
      excludedIds: [...current],
      storage: isBlobStorageEnabled() ? "blob" : "local",
      message: body.excluded ? "退職・対象外として除外しました。" : "除外を解除しました。",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
