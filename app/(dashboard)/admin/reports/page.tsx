"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  Users,
  UserCheck,
  Video,
  GraduationCap,
  Briefcase,
  TrendingUp,
  Star,
  ArrowUpDown,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Date range presets
// ─────────────────────────────────────────────────────────────────────────────
type Preset = "7d" | "30d" | "90d" | "all" | "custom";

const PRESETS: { id: Preset; label: string }[] = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "all", label: "All time" },
  { id: "custom", label: "Custom" },
];

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function rangeFromPreset(
  preset: Preset,
  custom: { from: string; to: string }
): { from: string; to: string } {
  switch (preset) {
    case "7d":
      return { from: isoDaysAgo(7), to: "" };
    case "30d":
      return { from: isoDaysAgo(30), to: "" };
    case "90d":
      return { from: isoDaysAgo(90), to: "" };
    case "all":
      return { from: "", to: "" };
    case "custom":
      return { from: custom.from, to: custom.to };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function fmt(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return v.toLocaleString();
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) {
    const d = new Date(v);
    if (!isNaN(d.getTime())) return d.toLocaleDateString();
  }
  return String(v);
}

function pct(v: number | null | undefined): string {
  if (v === null || v === undefined || isNaN(v as number)) return "—";
  return `${Math.round(v as number)}%`;
}

// ── CSV export helpers (shared by per-section and "Export all") ──────────────
function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return '""';
  return JSON.stringify(String(v));
}

function downloadCsv(name: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Key/value block, e.g. Overview / KPIs / Satisfaction. */
function kvCsv(pairs: [string, unknown][]): string {
  return [
    "Metric,Value",
    ...pairs.map(([k, v]) => `${csvEscape(k)},${csvEscape(v)}`),
  ].join("\n");
}

/** Table block — every field of every row (nothing dropped). */
function tableCsv(rows: Record<string, unknown>[]): string {
  if (!rows || rows.length === 0) return "(no data)";
  const keys = Object.keys(rows[0]);
  return [
    keys.map(csvEscape).join(","),
    ...rows.map((r) => keys.map((k) => csvEscape(r[k])).join(",")),
  ].join("\n");
}

function ExportButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-md border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
    >
      <Download className="h-3.5 w-3.5" /> Export CSV
    </button>
  );
}

type Col<T> = {
  key: keyof T & string;
  label: string;
  render?: (row: T) => React.ReactNode;
  numeric?: boolean;
};

// ─────────────────────────────────────────────────────────────────────────────
// Sortable + exportable table
// ─────────────────────────────────────────────────────────────────────────────
function DataTable<T extends Record<string, unknown>>({
  rows,
  columns,
  exportName,
  empty = "No data for this period",
}: {
  rows: T[];
  columns: Col<T>[];
  exportName: string;
  empty?: string;
}) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const { key, dir } = sort;
    return [...rows].sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
    });
  }, [rows, sort]);

  const exportCsv = () => {
    if (rows.length === 0) return;
    const headers = columns.map((c) => c.label);
    const lines = [
      headers.map((h) => JSON.stringify(h)).join(","),
      ...sorted.map((r) =>
        columns
          .map((c) => {
            const v = r[c.key];
            return v === null || v === undefined ? '""' : JSON.stringify(String(v));
          })
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportName}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          onClick={exportCsv}
          disabled={rows.length === 0}
          className="flex items-center gap-1.5 rounded-md border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-40 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 dark:bg-stone-800/50">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  onClick={() =>
                    setSort((s) =>
                      s?.key === c.key
                        ? { key: c.key, dir: s.dir === 1 ? -1 : 1 }
                        : { key: c.key, dir: 1 }
                    )
                  }
                  className={`cursor-pointer select-none px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-stone-500 hover:text-stone-700 dark:text-stone-400 ${
                    c.numeric ? "text-right" : ""
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {c.label}
                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {sorted.map((r, i) => (
              <tr key={i} className="hover:bg-stone-50 dark:hover:bg-stone-800/40">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`whitespace-nowrap px-3 py-2.5 text-stone-800 dark:text-stone-200 ${
                      c.numeric ? "text-right tabular-nums" : ""
                    }`}
                  >
                    {c.render ? c.render(r) : fmt(r[c.key])}
                  </td>
                ))}
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-8 text-center text-sm text-stone-400"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// KPI card
// ─────────────────────────────────────────────────────────────────────────────
function Kpi({
  label,
  value,
  sub,
  icon: Icon,
  onExport,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  onExport?: () => void;
}) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
          {label}
        </p>
        <div className="flex items-center gap-1">
          {onExport && (
            <button
              onClick={onExport}
              title={`Export ${label}`}
              aria-label={`Export ${label}`}
              className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          )}
          <Icon className="h-4 w-4 text-stone-400" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold text-stone-900 dark:text-white">
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

function Section({
  title,
  scope,
  action,
  children,
}: {
  title: string;
  scope: "period" | "current";
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
          {title}
        </h2>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
            scope === "period"
              ? "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"
              : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
          }`}
        >
          {scope === "period" ? "Selected period" : "Current"}
        </span>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
type Data = Record<string, any>;

const REPORT_TYPES = [
  "overview",
  "last-signin",
  "sessions",
  "nps",
  "csat",
  "courses",
  "cohorts",
  "learners",
  "placements",
];

export default function AdminReportsPage() {
  const [preset, setPreset] = useState<Preset>("30d");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [data, setData] = useState<Data>({});
  const [loading, setLoading] = useState(true);

  const range = useMemo(() => rangeFromPreset(preset, custom), [preset, custom]);

  const load = useCallback(async () => {
    // Custom preset with no dates yet → wait for the user to pick.
    if (preset === "custom" && !custom.from && !custom.to) return;
    setLoading(true);
    try {
      const base = new URLSearchParams();
      if (range.from) base.set("startDate", range.from);
      if (range.to) base.set("endDate", range.to);
      const entries = await Promise.all(
        REPORT_TYPES.map(async (t) => {
          const p = new URLSearchParams(base);
          p.set("type", t);
          try {
            const res = await fetch(`/api/admin/reports?${p.toString()}`, {
              cache: "no-store",
            });
            const j = await res.json();
            return [t, j?.data ?? null] as const;
          } catch {
            return [t, null] as const;
          }
        })
      );
      setData(Object.fromEntries(entries));
    } finally {
      setLoading(false);
    }
  }, [preset, custom, range]);

  useEffect(() => {
    load();
  }, [load]);

  const overview = data.overview ?? {};
  const signin = data["last-signin"] ?? {};
  const sessions = data.sessions ?? {};
  const nps = data.nps ?? {};
  const csat = data.csat ?? {};

  const kpiPairs: [string, unknown][] = [
    ["Active learners", signin.activeLearners ?? 0],
    ["Active rate (%)", signin.activeRate ?? 0],
    ["Total learners", signin.totalLearners ?? 0],
    ["Completion rate (%)", overview.completionRate ?? 0],
    ["Attendance (%)", sessions.summary?.averageAttendanceRate ?? 0],
    ["NPS", nps.npsScore ?? 0],
    ["CSAT", csat.csatScore ?? 0],
    ["Placements", overview.totalPlacements ?? 0],
  ];
  const satisfactionPairs: [string, unknown][] = [
    ["NPS score", nps.npsScore ?? 0],
    ["NPS responses", nps.total ?? 0],
    ["Promoters", nps.promoters ?? 0],
    ["Passives", nps.passives ?? 0],
    ["Detractors", nps.detractors ?? 0],
    ["CSAT score", csat.csatScore ?? 0],
    ["CSAT responses", csat.totalResponses ?? 0],
  ];
  const breakdown = (obj: Record<string, number> | undefined, key: string) =>
    Object.entries(obj ?? {}).map(([k, count]) => ({ [key]: k, count }));

  const joinParts = (blocks: [string, string][]) =>
    blocks.flatMap(([title, body]) => [title, body, ""]).join("\n");

  const exportEngagement = () =>
    downloadCsv(
      "engagement",
      joinParts([
        ["Active learners", tableCsv((signin.learners ?? []) as Record<string, unknown>[])],
        ["Session attendance", tableCsv((sessions.sessions ?? []) as Record<string, unknown>[])],
      ])
    );
  const exportLearning = () =>
    downloadCsv(
      "learning",
      joinParts([
        ["Courses", tableCsv((data.courses ?? []) as Record<string, unknown>[])],
        ["Cohorts", tableCsv((data.cohorts ?? []) as Record<string, unknown>[])],
        ["Learners", tableCsv((data.learners ?? []) as Record<string, unknown>[])],
      ])
    );
  const exportOutcomes = () =>
    downloadCsv(
      "outcomes",
      joinParts([
        ["Placements", tableCsv((data.placements?.placements ?? []) as Record<string, unknown>[])],
        ["Placements by company", tableCsv(breakdown(data.placements?.byCompany, "company"))],
        ["Placements by course", tableCsv(breakdown(data.placements?.byCourse, "course"))],
      ])
    );

  const exportAll = () => {
    const parts: string[] = [];
    const push = (title: string, body: string) => parts.push(title, body, "");
    push("KPIs", kvCsv(kpiPairs));
    push("Overview", kvCsv(Object.entries(overview) as [string, unknown][]));
    push("Session attendance", tableCsv((sessions.sessions ?? []) as Record<string, unknown>[]));
    push("Courses", tableCsv((data.courses ?? []) as Record<string, unknown>[]));
    push("Cohorts", tableCsv((data.cohorts ?? []) as Record<string, unknown>[]));
    push("Learners", tableCsv((data.learners ?? []) as Record<string, unknown>[]));
    push("Placements", tableCsv((data.placements?.placements ?? []) as Record<string, unknown>[]));
    push("Placements by company", tableCsv(breakdown(data.placements?.byCompany, "company")));
    push("Placements by course", tableCsv(breakdown(data.placements?.byCourse, "course")));
    push("Satisfaction", kvCsv(satisfactionPairs));
    downloadCsv("reports-all", parts.join("\n"));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Reports
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          Organization analytics — metric sections reflect the selected period; rosters show current state.
        </p>
      </div>

      {/* Sticky control bar */}
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white/90 px-3 py-2.5 backdrop-blur dark:border-stone-800 dark:bg-stone-900/90">
        <span className="mr-1 text-sm font-medium text-stone-500">Period:</span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPreset(p.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              preset === p.id
                ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900"
                : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
            }`}
          >
            {p.label}
          </button>
        ))}
        {preset === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={custom.from}
              onChange={(e) => setCustom({ ...custom, from: e.target.value })}
              className="rounded-lg border border-stone-200 px-2 py-1 text-sm dark:border-stone-700 dark:bg-stone-800"
            />
            <span className="text-stone-400">→</span>
            <input
              type="date"
              value={custom.to}
              onChange={(e) => setCustom({ ...custom, to: e.target.value })}
              className="rounded-lg border border-stone-200 px-2 py-1 text-sm dark:border-stone-700 dark:bg-stone-800"
            />
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {loading && <span className="text-xs text-stone-400">Updating…</span>}
          <button
            onClick={exportAll}
            className="flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
          >
            <Download className="h-4 w-4" /> Export all
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi
          label="Active learners"
          value={fmt(signin.activeLearners ?? 0)}
          sub={`${pct(signin.activeRate)} of ${fmt(signin.totalLearners ?? 0)}`}
          icon={UserCheck}
          onExport={() =>
            downloadCsv(
              "active-learners",
              tableCsv((signin.learners ?? []) as Record<string, unknown>[])
            )
          }
        />
        <Kpi
          label="Completion"
          value={pct(overview.completionRate)}
          sub={`${fmt(overview.completedEnrollments ?? 0)} / ${fmt(overview.totalEnrollments ?? 0)}`}
          icon={GraduationCap}
          onExport={() =>
            downloadCsv(
              "completion",
              kvCsv([
                ["Completion rate (%)", overview.completionRate ?? 0],
                ["Completed enrollments", overview.completedEnrollments ?? 0],
                ["Total enrollments", overview.totalEnrollments ?? 0],
              ])
            )
          }
        />
        <Kpi
          label="Attendance"
          value={pct(sessions.summary?.averageAttendanceRate)}
          sub={`${fmt(sessions.summary?.totalSessions ?? 0)} held sessions`}
          icon={Video}
          onExport={() =>
            downloadCsv(
              "attendance",
              tableCsv((sessions.sessions ?? []) as Record<string, unknown>[])
            )
          }
        />
        <Kpi
          label="NPS"
          value={nps.npsScore !== undefined ? fmt(nps.npsScore) : "—"}
          sub={`${fmt(nps.total ?? 0)} responses`}
          icon={TrendingUp}
          onExport={() =>
            downloadCsv(
              "nps",
              kvCsv([
                ["NPS score", nps.npsScore ?? 0],
                ["Responses", nps.total ?? 0],
                ["Promoters", nps.promoters ?? 0],
                ["Passives", nps.passives ?? 0],
                ["Detractors", nps.detractors ?? 0],
              ])
            )
          }
        />
        <Kpi
          label="CSAT"
          value={csat.csatScore !== undefined ? `${csat.csatScore}/10` : "—"}
          sub={`${fmt(csat.totalResponses ?? 0)} responses`}
          icon={Star}
          onExport={() =>
            downloadCsv(
              "csat",
              kvCsv([
                ["CSAT score", csat.csatScore ?? 0],
                ["Responses", csat.totalResponses ?? 0],
              ])
            )
          }
        />
        <Kpi
          label="Placements"
          value={fmt(overview.totalPlacements ?? 0)}
          sub="in period"
          icon={Briefcase}
          onExport={() =>
            downloadCsv(
              "placements",
              tableCsv(
                (data.placements?.placements ?? []) as Record<string, unknown>[]
              )
            )
          }
        />
      </div>

      {/* Overview — all platform metrics (full content of the old Overview report) */}
      <Section
        title="Overview"
        scope="period"
        action={
          <ExportButton
            onClick={() =>
              downloadCsv(
                "overview",
                kvCsv(Object.entries(overview) as [string, unknown][])
              )
            }
          />
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Total users", v: overview.totalUsers },
            { label: "New users", v: overview.newUsers, period: true },
            { label: "Total courses", v: overview.totalCourses },
            { label: "Total cohorts", v: overview.totalCohorts },
            { label: "Active cohorts", v: overview.activeCohorts },
            { label: "Total enrollments", v: overview.totalEnrollments },
            { label: "Completed enrollments", v: overview.completedEnrollments },
            { label: "Completion rate", v: overview.completionRate, isPct: true },
            { label: "Total placements", v: overview.totalPlacements, period: true },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-lg border border-stone-200 p-3 dark:border-stone-800"
            >
              <p className="text-xs text-stone-500">{s.label}</p>
              <p className="mt-1 text-xl font-bold text-stone-900 dark:text-white">
                {s.isPct ? pct(s.v as number) : fmt(s.v ?? 0)}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* Engagement */}
      <Section
        title="Engagement"
        scope="period"
        action={<ExportButton onClick={exportEngagement} />}
      >
        <div>
          <h3 className="mb-2 text-sm font-medium text-stone-500">
            Active learners{" "}
            <span className="font-normal text-stone-400">
              (signed in during period — {fmt(signin.activeLearners ?? 0)} of{" "}
              {fmt(signin.totalLearners ?? 0)})
            </span>
          </h3>
          <DataTable
            rows={(signin.learners ?? []) as Record<string, unknown>[]}
            exportName="active-learners"
            columns={[
              { key: "name", label: "Learner" },
              { key: "email", label: "Email" },
              { key: "lastLogin", label: "Last sign-in" },
            ]}
            empty="No learners signed in during this period"
          />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium text-stone-500">
            Session attendance (per learner)
          </h3>
          <DataTable
            rows={(sessions.sessions ?? []) as Record<string, unknown>[]}
            exportName="session-attendance"
            columns={[
              { key: "sessionTitle", label: "Session" },
              { key: "sessionDate", label: "Date" },
              { key: "cohortName", label: "Cohort" },
              { key: "learnerName", label: "Learner" },
              { key: "attended", label: "Status" },
            ]}
          />
        </div>
      </Section>

      {/* Learning */}
      <Section
        title="Learning"
        scope="current"
        action={<ExportButton onClick={exportLearning} />}
      >
        <div>
          <h3 className="mb-2 text-sm font-medium text-stone-500">Courses</h3>
          <DataTable
            rows={(data.courses ?? []) as Record<string, unknown>[]}
            exportName="courses"
            columns={[
              { key: "title", label: "Course" },
              { key: "status", label: "Status" },
              { key: "totalLearners", label: "Learners", numeric: true },
              { key: "cohortCount", label: "Cohorts", numeric: true },
              { key: "placementsCount", label: "Placements", numeric: true },
              {
                key: "completionRate",
                label: "Completion",
                numeric: true,
                render: (r) => pct(r.completionRate as number),
              },
              {
                key: "avgRating",
                label: "Rating",
                numeric: true,
                render: (r) =>
                  r.avgRating ? Number(r.avgRating).toFixed(1) : "—",
              },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium text-stone-500">Cohorts</h3>
          <DataTable
            rows={(data.cohorts ?? []) as Record<string, unknown>[]}
            exportName="cohorts"
            columns={[
              { key: "name", label: "Cohort" },
              { key: "courseName", label: "Course" },
              { key: "mentorName", label: "Mentor" },
              { key: "status", label: "Status" },
              { key: "learnerCount", label: "Learners", numeric: true },
              {
                key: "avgProgress",
                label: "Progress",
                numeric: true,
                render: (r) => pct(r.avgProgress as number),
              },
              {
                key: "avgScore",
                label: "Avg score",
                numeric: true,
                render: (r) =>
                  r.avgScore != null ? Math.round(r.avgScore as number) : "—",
              },
              {
                key: "completionRate",
                label: "Completion",
                numeric: true,
                render: (r) => pct(r.completionRate as number),
              },
              {
                key: "attendanceRate",
                label: "Attendance",
                numeric: true,
                render: (r) => pct(r.attendanceRate as number),
              },
              { key: "atRiskLearners", label: "At risk", numeric: true },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium text-stone-500">Learners</h3>
          <DataTable
            rows={(data.learners ?? []) as Record<string, unknown>[]}
            exportName="learners"
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Email" },
              { key: "enrollmentCount", label: "Enrollments", numeric: true },
              { key: "completedCourses", label: "Completed", numeric: true },
              {
                key: "avgProgress",
                label: "Progress",
                numeric: true,
                render: (r) => pct(r.avgProgress as number),
              },
              {
                key: "avgScore",
                label: "Avg score",
                numeric: true,
                render: (r) =>
                  r.avgScore != null ? Math.round(r.avgScore as number) : "—",
              },
              { key: "submissionCount", label: "Submissions", numeric: true },
              { key: "certificateCount", label: "Certs", numeric: true },
              { key: "joinedAt", label: "Joined" },
            ]}
          />
        </div>
      </Section>

      {/* Outcomes */}
      <Section
        title="Outcomes"
        scope="period"
        action={<ExportButton onClick={exportOutcomes} />}
      >
        <div>
          <h3 className="mb-2 text-sm font-medium text-stone-500">Placements</h3>
          <DataTable
            rows={(data.placements?.placements ?? []) as Record<string, unknown>[]}
            exportName="placements"
            columns={[
              { key: "learnerName", label: "Learner" },
              { key: "company", label: "Company" },
              { key: "role", label: "Role" },
              { key: "ctc", label: "CTC", numeric: true },
              { key: "courseName", label: "Course" },
              { key: "placementDate", label: "Date" },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-medium text-stone-500">By company</h3>
            <DataTable
              rows={Object.entries(
                (data.placements?.byCompany ?? {}) as Record<string, number>
              ).map(([company, count]) => ({ company, count }))}
              exportName="placements-by-company"
              columns={[
                { key: "company", label: "Company" },
                { key: "count", label: "Placements", numeric: true },
              ]}
            />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium text-stone-500">By course</h3>
            <DataTable
              rows={Object.entries(
                (data.placements?.byCourse ?? {}) as Record<string, number>
              ).map(([course, count]) => ({ course, count }))}
              exportName="placements-by-course"
              columns={[
                { key: "course", label: "Course" },
                { key: "count", label: "Placements", numeric: true },
              ]}
            />
          </div>
        </div>
      </Section>

      {/* Satisfaction */}
      <Section
        title="Satisfaction"
        scope="period"
        action={
          <ExportButton
            onClick={() => downloadCsv("satisfaction", kvCsv(satisfactionPairs))}
          />
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-stone-200 p-4 dark:border-stone-800">
            <p className="text-sm font-medium text-stone-500">Net Promoter Score</p>
            <p className="mt-1 text-3xl font-bold text-stone-900 dark:text-white">
              {nps.npsScore !== undefined ? fmt(nps.npsScore) : "—"}
            </p>
            <div className="mt-3 space-y-1 text-sm text-stone-600 dark:text-stone-300">
              <div className="flex justify-between">
                <span>Promoters</span>
                <span className="tabular-nums">
                  {fmt(nps.promoters ?? 0)} ({pct(nps.promoterPct)})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Passives</span>
                <span className="tabular-nums">
                  {fmt(nps.passives ?? 0)} ({pct(nps.passivePct)})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Detractors</span>
                <span className="tabular-nums">
                  {fmt(nps.detractors ?? 0)} ({pct(nps.detractorPct)})
                </span>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-stone-200 p-4 dark:border-stone-800">
            <p className="text-sm font-medium text-stone-500">
              Customer Satisfaction
            </p>
            <p className="mt-1 text-3xl font-bold text-stone-900 dark:text-white">
              {csat.csatScore !== undefined ? `${csat.csatScore}` : "—"}
              <span className="text-lg text-stone-400">/10</span>
            </p>
            <p className="mt-3 text-sm text-stone-500">
              Across {fmt(csat.totalResponses ?? 0)} feedback responses
            </p>
          </div>
        </div>
      </Section>
    </div>
  );
}
