/** 部分入力用の変換範囲。Excel 3行目の部署ブロックに対応。 */
export type ConvertScope = {
  id: string;
  label: string;
  description: string;
  /** null = 全部署。Excel上の略称も含む */
  departments: string[] | null;
  /** 画面表示用（人間が読む表記） */
  displayDepartments?: string[];
};

/** Excel略称 → 表示用の読み替え */
const DEPT_ALIASES: Record<string, string[]> = {
  外: ["外", "外注", "外注Ns"],
  Ns: ["Ns", "看護師"],
  Cs: ["Cs", "カウンセラー"],
  AGA: ["AGA", "植毛"],
  植毛: ["AGA", "植毛"],
  皮: ["皮", "皮膚科"],
  皮膚科: ["皮", "皮膚科"],
};

export const CONVERT_SCOPES: ConvertScope[] = [
  {
    id: "all",
    label: "全員分",
    description: "シート上の全スタッフを変換します",
    departments: null,
  },
  {
    id: "nurses",
    label: "看護師分",
    description: "看護師入力者向け（院内Ns・外注Ns）",
    departments: ["Ns", "外"],
    displayDepartments: ["院内Ns", "外注Ns"],
  },
  {
    id: "counselors",
    label: "カウンセラー分",
    description: "カウンセラー入力者向け（Cs）",
    departments: ["Cs"],
    displayDepartments: ["Cs"],
  },
  {
    id: "office",
    label: "広報・事務分",
    description: "事務長向け（広報・事務・経理）",
    departments: ["広報", "事務", "経理"],
    displayDepartments: ["広報", "事務", "経理"],
  },
  {
    id: "doctors",
    label: "医師分",
    description: "医師入力向け（外科・植毛・皮膚科）",
    departments: ["外科", "AGA", "植毛", "皮", "皮膚科"],
    displayDepartments: ["外科", "植毛", "皮膚科"],
  },
];

export function getScope(id: string | null | undefined): ConvertScope {
  return CONVERT_SCOPES.find((s) => s.id === id) ?? CONVERT_SCOPES[0];
}

function expandDept(token: string): string[] {
  return DEPT_ALIASES[token] ?? [token];
}

export function departmentInScope(department: string, scope: ConvertScope): boolean {
  if (!scope.departments) return true;
  const d = department.trim();
  if (!d) return false;
  const wanted = new Set(scope.departments.flatMap(expandDept));
  return [...wanted].some((x) => x === d || d.includes(x) || x.includes(d));
}

/** 確認画面用の部署表示（略称を読みやすく） */
export function formatDepartmentLabel(department: string): string {
  const d = department.trim();
  if (d === "外") return "外注Ns";
  if (d === "皮") return "皮膚科";
  if (d === "AGA") return "植毛";
  return d || "—";
}
