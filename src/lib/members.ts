import { parseCsv } from "./staff";
import type { MasterRow } from "./types";

const ID_KEYS = ["スタッフID", "スタッフid", "ID", "Id", "id", "staff_id", "Staff ID"];
const NAME_KEYS = ["スタッフ名", "名前", "氏名", "name", "Name"];
const ROLE_KEYS = ["スタッフの区分け", "区分け", "区分", "役割", "role", "Role"];

function pick(row: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const value = (row[key] ?? "").trim();
    if (value) return value;
  }
  // ヘッダー前後の空白やBOM残りに備えて部分一致
  for (const [header, value] of Object.entries(row)) {
    const h = header.trim();
    if (keys.some((k) => h === k || h.includes(k))) {
      const v = value.trim();
      if (v) return v;
    }
  }
  return "";
}

/** Medical Force「スタッフ情報をダウンロード」CSV をマスター行に正規化 */
export function parseMfStaffExport(text: string): MasterRow[] {
  const rows = parseCsv(text);
  if (!rows.length) throw new Error("CSVにデータ行がありません");

  const out: MasterRow[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const id = pick(row, ID_KEYS);
    const name = pick(row, NAME_KEYS);
    const role = pick(row, ROLE_KEYS);
    if (!id && !name) continue;
    if (!id) {
      throw new Error(
        "スタッフID列が見つかりません。メディフォの「スタッフ情報をダウンロード」で得たCSVを指定してください。",
      );
    }
    if (!name) {
      throw new Error(`スタッフID ${id} に名前がありません`);
    }
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      スタッフID: id,
      スタッフ名: name,
      スタッフの区分け: role,
    });
  }
  if (!out.length) {
    throw new Error("取り込み可能なスタッフ行がありません");
  }
  return out;
}

export type MasterMergeResult = {
  added: MasterRow[];
  skipped: MasterRow[];
  next: MasterRow[];
};

/** 既存IDは無視し、新規だけ末尾に追加 */
export function mergeMasterRows(existing: MasterRow[], incoming: MasterRow[]): MasterMergeResult {
  const byId = new Map(existing.map((r) => [r.スタッフID, r]));
  const added: MasterRow[] = [];
  const skipped: MasterRow[] = [];
  for (const row of incoming) {
    if (byId.has(row.スタッフID)) {
      skipped.push(row);
      continue;
    }
    byId.set(row.スタッフID, row);
    added.push(row);
  }
  return {
    added,
    skipped,
    next: [...existing, ...added],
  };
}

export function serializeMasterCsv(rows: MasterRow[]): string {
  const header = "スタッフID,スタッフ名,スタッフの区分け";
  const body = rows.map((r) =>
    [r.スタッフID, r.スタッフ名, r.スタッフの区分け].map(csvEscape).join(","),
  );
  return [header, ...body].join("\n") + (body.length ? "\n" : "");
}

function csvEscape(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function filterActiveMaster(rows: MasterRow[], excludedIds: string[]): MasterRow[] {
  const excluded = new Set(excludedIds);
  return rows.filter((r) => !excluded.has(r.スタッフID));
}
