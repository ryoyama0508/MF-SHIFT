import { existsSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { get, put } from "@vercel/blob";
import type { AppConfig } from "./types";

const root = process.cwd();
const masterPath = () => path.join(root, "data", "mf_staff_master.csv");
const excludedPath = () => path.join(root, "data", "mf_staff_excluded.json");

const MASTER_BLOB = "mf-shift/mf_staff_master.csv";
const EXCLUDED_BLOB = "mf-shift/mf_staff_excluded.json";

export function loadAppConfig(): AppConfig {
  const raw = readFileSync(path.join(root, "data", "config.json"), "utf8");
  return JSON.parse(raw) as AppConfig;
}

export function loadRegistryCsv(): string {
  return readFileSync(path.join(root, "data", "staff_registry.csv"), "utf8");
}

function blobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function readPrivateText(pathname: string): Promise<string | null> {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  return new Response(result.stream).text();
}

async function writePrivateText(pathname: string, text: string, contentType: string): Promise<void> {
  await put(pathname, text, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
  });
}

function readLocalMaster(): string {
  return readFileSync(masterPath(), "utf8");
}

function writeLocalMaster(text: string): void {
  writeFileSync(masterPath(), text.endsWith("\n") ? text : `${text}\n`, "utf8");
}

function readLocalExcludedIds(): string[] {
  const file = excludedPath();
  if (!existsSync(file)) return [];
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.map((x) => String(x).trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function writeLocalExcludedIds(ids: string[]): void {
  const unique = [...new Set(ids.map((x) => x.trim()).filter(Boolean))].sort();
  writeFileSync(excludedPath(), `${JSON.stringify(unique, null, 2)}\n`, "utf8");
}

/** マスターCSV。Blob があればそこ、なければローカル data/ */
export async function loadMasterCsv(): Promise<string> {
  if (!blobEnabled()) return readLocalMaster();
  const fromBlob = await readPrivateText(MASTER_BLOB);
  if (fromBlob != null) return fromBlob;
  const seed = readLocalMaster();
  await writePrivateText(MASTER_BLOB, seed, "text/csv; charset=utf-8");
  return seed;
}

export async function saveMasterCsv(text: string): Promise<void> {
  const normalized = text.endsWith("\n") ? text : `${text}\n`;
  if (blobEnabled()) {
    await writePrivateText(MASTER_BLOB, normalized, "text/csv; charset=utf-8");
    return;
  }
  writeLocalMaster(normalized);
}

export async function loadExcludedStaffIds(): Promise<string[]> {
  if (!blobEnabled()) return readLocalExcludedIds();
  const fromBlob = await readPrivateText(EXCLUDED_BLOB);
  if (fromBlob != null) {
    try {
      const raw = JSON.parse(fromBlob) as unknown;
      if (!Array.isArray(raw)) return [];
      return raw.map((x) => String(x).trim()).filter(Boolean);
    } catch {
      return [];
    }
  }
  const seed = readLocalExcludedIds();
  await writePrivateText(EXCLUDED_BLOB, `${JSON.stringify(seed, null, 2)}\n`, "application/json");
  return seed;
}

export async function saveExcludedStaffIds(ids: string[]): Promise<void> {
  const unique = [...new Set(ids.map((x) => x.trim()).filter(Boolean))].sort();
  const body = `${JSON.stringify(unique, null, 2)}\n`;
  if (blobEnabled()) {
    await writePrivateText(EXCLUDED_BLOB, body, "application/json");
    return;
  }
  writeLocalExcludedIds(unique);
}

export function isBlobStorageEnabled(): boolean {
  return blobEnabled();
}
