"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MasterRow } from "@/lib/types";

type MembersState = {
  staff: MasterRow[];
  excludedIds: string[];
  storage?: "blob" | "local";
};

const dropIdle =
  "rounded-xl border-2 border-dashed px-6 py-10 text-center transition border-[#9fb3ac] bg-white hover:border-[#16594b]";
const dropActive =
  "rounded-xl border-2 border-dashed px-6 py-10 text-center transition border-[#16594b] bg-[#eaf2ef]";

export function MembersClient() {
  const [data, setData] = useState<MembersState | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [addedPreview, setAddedPreview] = useState<MasterRow[]>([]);

  const reload = useCallback(async () => {
    const res = await fetch("/api/members");
    const json = (await res.json()) as MembersState & { error?: string };
    if (!res.ok) throw new Error(json.error || "一覧の取得に失敗しました");
    setData({
      staff: json.staff,
      excludedIds: json.excludedIds,
      storage: json.storage === "blob" ? "blob" : "local",
    });
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        await reload();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [reload]);

  const excludedSet = useMemo(() => new Set(data?.excludedIds ?? []), [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.staff.filter((s) => {
      if (!q) return true;
      return (
        s.スタッフ名.toLowerCase().includes(q) ||
        s.スタッフの区分け.toLowerCase().includes(q) ||
        s.スタッフID.toLowerCase().includes(q)
      );
    });
  }, [data, query]);

  async function ingestCsv(file: File | null) {
    if (!file) return;
    setError("");
    setMessage("");
    setAddedPreview([]);
    if (!/\.csv$/i.test(file.name)) {
      setError("CSVファイルを選択してください");
      return;
    }
    setImporting(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/members/import", { method: "POST", body });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        added?: MasterRow[];
        skippedCount?: number;
      };
      if (!res.ok) throw new Error(json.error || "取り込みに失敗しました");
      setMessage(json.message || "取り込みが完了しました");
      setAddedPreview(json.added ?? []);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setImporting(false);
    }
  }

  async function toggleExcluded(id: string, excluded: boolean) {
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/members/exclude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, excluded }),
      });
      const json = (await res.json()) as { error?: string; message?: string; excludedIds?: string[] };
      if (!res.ok) throw new Error(json.error || "更新に失敗しました");
      setMessage(json.message || "更新しました");
      if (data && json.excludedIds) {
        setData({ ...data, excludedIds: json.excludedIds });
      } else {
        await reload();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  if (loading) {
    return <p className="text-[#4d635c]">読み込み中…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#173831]">メンバー管理</h1>
          <p className="mt-1 text-xs text-[#6a7f78]">
            保存先: {data?.storage === "blob" ? "Vercel Blob（本番でもそのまま反映）" : "ローカルファイル（BLOB_READ_WRITE_TOKEN 未設定）"}
          </p>
        </div>
        <Link href="/" className="text-sm text-[#16594b] underline">
          シフト変換に戻る
        </Link>
      </div>

      <section className="rounded-xl border border-[#ccd9d5] bg-white p-5">
        <h2 className="text-lg font-medium text-[#173831]">1. メディフォからCSVを取り込む</h2>
        <p className="mt-1 text-sm text-[#4d635c]">
          メディフォのマスター → スタッフ画面右上「スタッフ情報をダウンロード」でCSVを取得し、ここに入れてください。既にいるIDは無視し、新しい人だけマスターに追加します。
        </p>
        <div className="mt-4 overflow-hidden rounded-lg border border-[#dee6e3]">
          <Image
            src={`/${encodeURIComponent("mf-member追加画面.png")}`}
            alt="メディフォのスタッフ情報ダウンロードボタンの位置"
            width={1200}
            height={720}
            className="h-auto w-full"
          />
        </div>
        <p className="mt-2 text-xs text-[#6a7f78]">右上のダウンロードボタンからスタッフ情報CSVを取得します。</p>

        <div
          className={`mt-4 ${dragging ? dropActive : dropIdle}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void ingestCsv(e.dataTransfer.files?.[0] ?? null);
          }}
        >
          <p className="font-medium text-[#173831]">スタッフ情報CSVをドロップ</p>
          <p className="mt-1 text-sm text-[#4d635c]">またはファイルを選択（.csv）</p>
          <label className="mt-4 inline-block cursor-pointer rounded-md bg-[#16594b] px-4 py-2 text-sm text-white">
            {importing ? "取り込み中…" : "CSVを選ぶ"}
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              disabled={importing}
              onChange={(e) => void ingestCsv(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        {addedPreview.length > 0 && (
          <div className="mt-4 rounded-md border border-[#c5ddd4] bg-[#f3faf7] px-4 py-3">
            <p className="text-sm font-medium text-[#173831]">追加したメンバー</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4d635c]">
              {addedPreview.map((s) => (
                <li key={s.スタッフID}>
                  {s.スタッフ名}
                  {s.スタッフの区分け ? `（${s.スタッフの区分け}）` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#ccd9d5] bg-white p-5">
        <h2 className="text-lg font-medium text-[#173831]">2. 退職・対象外の除外</h2>
        <p className="mt-1 text-sm text-[#4d635c]">
          退職した人やシフト変換に出したくない人は「除外」にチェックしてください。マスターからは消しませんが、変換時の候補に出なくなります。
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="名前・区分け・IDで検索"
            className="w-full max-w-md rounded-md border border-[#9fb3ac] bg-white px-3 py-2 text-sm"
          />
          <p className="text-sm text-[#6a7f78]">
            全 {data?.staff.length ?? 0} 名 / 除外 {data?.excludedIds.length ?? 0} 名
          </p>
        </div>
        <div className="mt-3 overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#dee6e3]">
                <th className="py-2 pr-2">スタッフ名</th>
                <th className="py-2 pr-2">区分け</th>
                <th className="py-2 pr-2">スタッフID</th>
                <th className="py-2">除外</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const excluded = excludedSet.has(s.スタッフID);
                return (
                  <tr
                    key={s.スタッフID}
                    className={
                      excluded
                        ? "border-b border-[#dee6e3] bg-[#f3f4f3] opacity-70"
                        : "border-b border-[#dee6e3]"
                    }
                  >
                    <td className="py-2 pr-2 font-medium text-[#173831]">{s.スタッフ名}</td>
                    <td className="py-2 pr-2 text-[#4d635c]">{s.スタッフの区分け || "—"}</td>
                    <td className="py-2 pr-2 font-mono text-xs text-[#6a7f78]">{s.スタッフID}</td>
                    <td className="py-2">
                      <input
                        type="checkbox"
                        checked={excluded}
                        onChange={(e) => void toggleExcluded(s.スタッフID, e.target.checked)}
                        aria-label={`${s.スタッフ名}を除外`}
                      />
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#6a7f78]">
                    該当するメンバーがいません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {message && (
        <p className="rounded-md border border-[#c5ddd4] bg-[#f3faf7] px-4 py-3 text-sm text-[#173831]">{message}</p>
      )}
      {error && (
        <p className="rounded-md border border-[#e8c4bb] bg-[#fff5f2] px-4 py-3 text-sm text-[#91331e]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
