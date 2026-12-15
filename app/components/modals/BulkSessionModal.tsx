"use client";

/**
 * Bulk Schedule (XLSX) modal — three actions:
 *   1. Download the empty template
 *   2. Download the cohort reference (org's cohorts + IDs)
 *   3. Pick a filled file → parse client-side → submit to /api/sessions/bulk
 *
 * All-or-nothing: if any row fails validation (either client-side here or
 * server-side at the bulk endpoint), no sessions are created. The results
 * pane lists either the failures (so the admin fixes the file and re-uploads)
 * or the successfully-created sessions (with any provider warning).
 */

import { useRef, useState } from "react";
import { X, Download, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import * as XLSX from "xlsx";
import {
  BULK_COLUMNS,
  BULK_ROW_LIMIT,
  validateRows,
  type RawBulkRow,
  type BulkRowError,
} from "@/app/lib/session-bulk-template";

interface BulkSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after a successful import — parent should refetch the session list. */
  onImported: () => void;
}

interface BulkSuccess {
  rowNumber: number;
  sessionId: string;
  title: string;
  meetingLink: string | null;
  warning?: string;
}
interface BulkFailure {
  rowNumber: number;
  title: string;
  error: string;
}

type Phase =
  | { kind: "idle" }
  | { kind: "validating" }
  | { kind: "validation-errors"; errors: BulkRowError[] }
  | { kind: "preview"; rows: RawBulkRow[]; fileName: string }
  | { kind: "submitting" }
  | { kind: "done"; created: BulkSuccess[]; failures: BulkFailure[] };

export function BulkSessionModal({ isOpen, onClose, onImported }: BulkSessionModalProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [downloadingCohorts, setDownloadingCohorts] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPhase({ kind: "idle" });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    if (phase.kind === "submitting" || phase.kind === "validating") return;
    reset();
    onClose();
  };

  const downloadFile = async (
    url: string,
    fallbackName: string,
    setBusy: (b: boolean) => void
  ) => {
    setBusy(true);
    try {
      const res = await fetch(url);
      if (!res.ok) {
        let msg = "Failed to download file.";
        try {
          const body = await res.json();
          if (body?.error) msg = body.error;
        } catch { /* keep default */ }
        alert(msg);
        return;
      }
      const blob = await res.blob();
      const dispo = res.headers.get("content-disposition") || "";
      const match = dispo.match(/filename="?([^";]+)"?/);
      const name = match?.[1] || fallbackName;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      console.error("Download failed:", err);
      alert("Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhase({ kind: "validating" });
    try {
      const buffer = await file.arrayBuffer();
      // cellDates: true makes Excel date-typed cells parse into Date objects
      // instead of serial numbers — matches what the validator expects.
      const wb = XLSX.read(buffer, { type: "array", cellDates: true });
      const firstSheetName = wb.SheetNames[0];
      const sheet = wb.Sheets[firstSheetName];
      if (!sheet) {
        setPhase({
          kind: "validation-errors",
          errors: [{ row: 0, message: "The uploaded file has no sheets." }],
        });
        return;
      }
      // defval keeps empty cells as "" so column keys are stable across rows.
      const rawRows = XLSX.utils.sheet_to_json<RawBulkRow>(sheet, { defval: "" });

      // Client-side validation (server will re-validate authoritatively).
      const result = validateRows(rawRows);
      if (!result.ok) {
        setPhase({ kind: "validation-errors", errors: result.errors });
        return;
      }
      setPhase({ kind: "preview", rows: rawRows, fileName: file.name });
    } catch (err) {
      console.error("Failed to parse XLSX:", err);
      setPhase({
        kind: "validation-errors",
        errors: [
          {
            row: 0,
            message:
              "Couldn't read this file. Make sure it's the .xlsx template (not .csv) and that the sheet is named correctly.",
          },
        ],
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (phase.kind !== "preview") return;
    setPhase({ kind: "submitting" });

    let res: Response;
    try {
      res = await fetch("/api/sessions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: phase.rows }),
      });
    } catch (err) {
      console.error("Bulk submit network error:", err);
      setPhase({
        kind: "validation-errors",
        errors: [
          { row: 0, message: "Network error. Check your connection and try again." },
        ],
      });
      return;
    }

    if (!res.ok) {
      // Server returns a JSON-encoded error envelope when validation fails.
      try {
        const body = await res.json();
        const errMsg = typeof body?.error === "string" ? body.error : null;
        if (errMsg) {
          // Try to parse our { kind, errors } envelope first.
          try {
            const parsed = JSON.parse(errMsg);
            if (parsed?.errors && Array.isArray(parsed.errors)) {
              setPhase({ kind: "validation-errors", errors: parsed.errors });
              return;
            }
          } catch { /* not a JSON envelope */ }
          setPhase({ kind: "validation-errors", errors: [{ row: 0, message: errMsg }] });
          return;
        }
      } catch { /* couldn't parse body */ }
      setPhase({
        kind: "validation-errors",
        errors: [{ row: 0, message: "Server rejected the upload. Please try again." }],
      });
      return;
    }

    const body = await res.json();
    const payload = body.data ?? body; // tolerate either response envelope
    const created: BulkSuccess[] = payload.created ?? [];
    const failures: BulkFailure[] = payload.failures ?? [];
    setPhase({ kind: "done", created, failures });
    if (created.length > 0) onImported();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Bulk schedule sessions
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              Upload up to {BULK_ROW_LIMIT} sessions at once from an XLSX file.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={phase.kind === "submitting" || phase.kind === "validating"}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-50 disabled:cursor-not-allowed dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step 1: downloads + upload */}
        {(phase.kind === "idle" || phase.kind === "validating") && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    "/api/sessions/template",
                    "cohort-lms-sessions-template.xlsx",
                    setDownloadingTemplate
                  )
                }
                disabled={downloadingTemplate}
                className="flex items-start gap-3 rounded-lg border border-stone-200 p-4 text-left transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                <div className="mt-0.5 rounded-md bg-blue-50 p-2 dark:bg-blue-950/40">
                  {downloadingTemplate
                    ? <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
                    : <Download className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    1. Download template
                  </div>
                  <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    XLSX with the columns and example rows.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    "/api/sessions/cohort-reference",
                    "cohort-lms-cohorts.xlsx",
                    setDownloadingCohorts
                  )
                }
                disabled={downloadingCohorts}
                className="flex items-start gap-3 rounded-lg border border-stone-200 p-4 text-left transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                <div className="mt-0.5 rounded-md bg-purple-50 p-2 dark:bg-purple-950/40">
                  {downloadingCohorts
                    ? <Loader2 className="h-4 w-4 animate-spin text-purple-600 dark:text-purple-400" />
                    : <Download className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    2. Download cohort IDs
                  </div>
                  <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    Reference list of every cohort in your organization.
                  </div>
                </div>
              </button>
            </div>

            <div className="rounded-lg border border-dashed border-stone-300 p-6 text-center dark:border-stone-700">
              <FileSpreadsheet className="mx-auto h-8 w-8 text-stone-400" />
              <p className="mt-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                3. Upload the filled file
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                .xlsx only · {BULK_ROW_LIMIT} sessions max
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFilePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={phase.kind === "validating"}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {phase.kind === "validating" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Reading file…
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Choose file
                  </>
                )}
              </button>
            </div>

            <details className="text-xs text-stone-500 dark:text-stone-400">
              <summary className="cursor-pointer select-none font-medium text-stone-600 dark:text-stone-300">
                Required columns
              </summary>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BULK_COLUMNS.map((c) => (
                  <code
                    key={c}
                    className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] dark:bg-stone-800"
                  >
                    {c}
                  </code>
                ))}
              </div>
            </details>
          </div>
        )}

        {/* Validation errors */}
        {phase.kind === "validation-errors" && (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/30">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              <div className="text-sm text-red-900 dark:text-red-200">
                <div className="font-medium">No sessions were created.</div>
                <div className="mt-0.5 text-xs">Fix the issues below and upload again.</div>
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-stone-200 dark:border-stone-700">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-stone-50 dark:bg-stone-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Row
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Issue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {phase.errors.map((e, i) => (
                    <tr key={i} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="px-3 py-2 text-xs text-stone-600 dark:text-stone-400">
                        {e.row > 0 ? e.row : "—"}
                      </td>
                      <td className="px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100">
                        {e.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPhase({ kind: "idle" })}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                Try another file
              </button>
            </div>
          </div>
        )}

        {/* Preview before submit */}
        {phase.kind === "preview" && (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900/50 dark:bg-green-950/30">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
              <div className="text-sm text-green-900 dark:text-green-200">
                <div className="font-medium">
                  Ready to schedule {phase.rows.length} session
                  {phase.rows.length !== 1 ? "s" : ""}.
                </div>
                <div className="mt-0.5 text-xs">
                  From <span className="font-mono">{phase.fileName}</span>. Cohort access is verified on the server before any session is created.
                </div>
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-stone-200 dark:border-stone-700">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-stone-50 dark:bg-stone-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Title
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      When
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Provider
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {phase.rows.map((r, i) => (
                    <tr key={i} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100">
                        {String(r.Title ?? "")}
                      </td>
                      <td className="px-3 py-2 text-xs text-stone-600 dark:text-stone-400">
                        {r.ScheduledAt instanceof Date
                          ? r.ScheduledAt.toLocaleString()
                          : String(r.ScheduledAt ?? "")}
                      </td>
                      <td className="px-3 py-2 text-xs text-stone-600 dark:text-stone-400">
                        {String(r.MeetingProvider ?? "")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhase({ kind: "idle" })}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                Schedule {phase.rows.length} session{phase.rows.length !== 1 ? "s" : ""}
              </button>
            </div>
          </div>
        )}

        {/* Submitting */}
        {phase.kind === "submitting" && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
              Creating sessions and meeting links…
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              This can take a couple of minutes for larger uploads.
            </p>
          </div>
        )}

        {/* Done */}
        {phase.kind === "done" && (
          <div className="space-y-3">
            {phase.created.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900/50 dark:bg-green-950/30">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                <div className="text-sm text-green-900 dark:text-green-200">
                  <div className="font-medium">
                    Created {phase.created.length} session
                    {phase.created.length !== 1 ? "s" : ""}.
                  </div>
                </div>
              </div>
            )}
            {phase.failures.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="text-sm text-amber-900 dark:text-amber-200">
                  <div className="font-medium">
                    {phase.failures.length} row{phase.failures.length !== 1 ? "s" : ""} failed at create time.
                  </div>
                  <div className="mt-0.5 text-xs">
                    These weren't created. You can fix them in your file and re-upload only those rows.
                  </div>
                </div>
              </div>
            )}
            <div className="max-h-64 overflow-y-auto rounded-lg border border-stone-200 dark:border-stone-700">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-stone-50 dark:bg-stone-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Row
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Title
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Result
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {phase.created.map((c) => (
                    <tr
                      key={`ok-${c.rowNumber}`}
                      className="border-t border-stone-100 dark:border-stone-800"
                    >
                      <td className="px-3 py-2 text-xs text-stone-600 dark:text-stone-400">
                        {c.rowNumber}
                      </td>
                      <td className="px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100">
                        {c.title}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Created
                        </span>
                        {c.warning && (
                          <div className="mt-0.5 text-amber-700 dark:text-amber-400">
                            ⚠ {c.warning}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {phase.failures.map((f) => (
                    <tr
                      key={`fail-${f.rowNumber}`}
                      className="border-t border-stone-100 dark:border-stone-800"
                    >
                      <td className="px-3 py-2 text-xs text-stone-600 dark:text-stone-400">
                        {f.rowNumber}
                      </td>
                      <td className="px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100">
                        {f.title}
                      </td>
                      <td className="px-3 py-2 text-xs text-red-700 dark:text-red-400">
                        <span className="inline-flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {f.error}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhase({ kind: "idle" })}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                Upload another
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
