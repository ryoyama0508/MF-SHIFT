import { NextResponse } from "next/server";
import { isBlobStorageEnabled, loadExcludedStaffIds, loadMasterCsv } from "@/lib/data";
import { loadMaster } from "@/lib/staff";

export async function GET() {
  try {
    const staff = loadMaster(await loadMasterCsv());
    const excludedIds = await loadExcludedStaffIds();
    return NextResponse.json({
      staff,
      excludedIds,
      storage: isBlobStorageEnabled() ? "blob" : "local",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
