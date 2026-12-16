import { describe, expect, it } from "vitest";
import { mergeMasterRows, parseMfStaffExport, serializeMasterCsv, filterActiveMaster } from "./members";

describe("parseMfStaffExport", () => {
  it("メディフォ風ヘッダーを読む", () => {
    const csv = [
      "スタッフID,スタッフ名,区分け,メールアドレス",
      "aaa-111,夏目瑚,カウンセラー,x@example.com",
      "bbb-222,加藤雄大,医師,y@example.com",
    ].join("\n");
    const rows = parseMfStaffExport(csv);
    expect(rows).toEqual([
      { スタッフID: "aaa-111", スタッフ名: "夏目瑚", スタッフの区分け: "カウンセラー" },
      { スタッフID: "bbb-222", スタッフ名: "加藤雄大", スタッフの区分け: "医師" },
    ]);
  });
});

describe("mergeMasterRows", () => {
  it("既存IDは無視して新規だけ追加する", () => {
    const existing = [{ スタッフID: "a", スタッフ名: "既存", スタッフの区分け: "医師" }];
    const incoming = [
      { スタッフID: "a", スタッフ名: "既存更新名", スタッフの区分け: "医師" },
      { スタッフID: "b", スタッフ名: "新人", スタッフの区分け: "看護師" },
    ];
    const result = mergeMasterRows(existing, incoming);
    expect(result.added).toEqual([{ スタッフID: "b", スタッフ名: "新人", スタッフの区分け: "看護師" }]);
    expect(result.skipped).toHaveLength(1);
    expect(result.next).toHaveLength(2);
  });
});

describe("filterActiveMaster", () => {
  it("除外IDを除く", () => {
    const rows = [
      { スタッフID: "a", スタッフ名: "A", スタッフの区分け: "" },
      { スタッフID: "b", スタッフ名: "B", スタッフの区分け: "" },
    ];
    expect(filterActiveMaster(rows, ["b"]).map((r) => r.スタッフID)).toEqual(["a"]);
  });
});

describe("serializeMasterCsv", () => {
  it("ヘッダー付きCSVを出す", () => {
    const csv = serializeMasterCsv([{ スタッフID: "a", スタッフ名: "名前,付き", スタッフの区分け: "医師" }]);
    expect(csv).toContain("スタッフID,スタッフ名,スタッフの区分け");
    expect(csv).toContain('"名前,付き"');
  });
});
