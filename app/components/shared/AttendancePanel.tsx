"use client";

import { useState, useEffect } from "react";
import {
  X,
  Loader2,
  CheckCircle,
  XCircle,
  Users,
  AlertCircle,
  Download,
} from "lucide-react";

interface AttendeeInfo {
  learnerId: string;
  learner: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
  };
  cohortName?: string;
  attended: boolean;
  joinedAt: string | null;
  leftAt: string | null;
  duration: number | null;
  isOverridden: boolean;
  overrideReason: string | null;
}

interface SessionAttendance {
  id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  status: string;
  totalLearners: number;
  attendeeCount: number;
  attendanceRate: number;
  attendance: AttendeeInfo[];
}

interface AttendancePanelProps {
  sessionId: string;
  onClose: () => void;
}

export function AttendancePanel({ sessionId, onClose }: AttendancePanelProps) {
  const [loading, setLoading] = useState(true);
  const [sessionData, setSessionData] = useState<SessionAttendance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [overrideLearnerId, setOverrideLearnerId] = useState<string | null>(null);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideAttended, setOverrideAttended] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchAttendance = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/mentor/attendance?sessionId=${sessionId}&limit=200`
      );
      if (!res.ok) throw new Error("Failed to load attendance");
      const json = await res.json();
      // paginatedResponse wraps as { data: [...], total, page, limit }
      const sessions = json.data || json;
      if (Array.isArray(sessions) && sessions.length > 0) {
        setSessionData(sessions[0]);
      } else {
        setError("No attendance data found for this session");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const handleOverride = async () => {
    if (!overrideLearnerId || !overrideReason.trim()) return;

    setSaving(true);
    try {
      const res = await fetch(
        `/api/mentor/attendance/${sessionId}/override`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            learnerId: overrideLearnerId,
            attended: overrideAttended,
            reason: overrideReason.trim(),
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Override failed");
      }

      setOverrideLearnerId(null);
      setOverrideReason("");
      fetchAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Override failed");
    } finally {
      setSaving(false);
    }
  };

  const presentCount = sessionData?.attendance.filter((a) => a.attended).length || 0;
  const totalCount = sessionData?.attendance.length || 0;

  const downloadCsv = () => {
    if (!sessionData) return;
    const sessionDateIso = new Date(sessionData.scheduledAt).toISOString();
    const headers = [
      "sessionTitle",
      "sessionDate",
      "sessionStatus",
      "cohortName",
      "learnerName",
      "learnerEmail",
      "attended",
    ];
    const escape = (val: string | number | null | undefined) => {
      if (val === null || val === undefined) return '""';
      return JSON.stringify(String(val));
    };
    const rows = sessionData.attendance.map((a) => [
      escape(sessionData.title),
      escape(sessionDateIso),
      escape(sessionData.status),
      escape(a.cohortName ?? ""),
      escape(a.learner.name),
      escape(a.learner.email),
      escape(a.attended ? "Present" : "Absent"),
    ].join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeTitle = sessionData.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    a.href = url;
    a.download = `attendance-${safeTitle}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-xl dark:bg-stone-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-700">
          <div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              Attendance
            </h2>
            {sessionData && (
              <p className="mt-0.5 text-sm text-stone-500">
                {sessionData.title}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {sessionData && sessionData.attendance.length > 0 && (
              <button
                onClick={downloadCsv}
                title="Export attendance as CSV"
                className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[calc(85vh-8rem)] overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
            </div>
          ) : error && !sessionData ? (
            <div className="flex h-32 flex-col items-center justify-center text-center">
              <AlertCircle className="mb-2 h-8 w-8 text-stone-300" />
              <p className="text-sm text-stone-500">{error}</p>
            </div>
          ) : sessionData ? (
            <div className="space-y-4">
              {/* Stats */}
              <div className="flex items-center gap-4 rounded-lg bg-stone-50 p-3 dark:bg-stone-800/50">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-stone-400" />
                  <span className="text-sm text-stone-600 dark:text-stone-300">
                    {presentCount}/{totalCount} present
                  </span>
                </div>
                <div className="h-4 w-px bg-stone-200 dark:bg-stone-700" />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-200">
                  {totalCount > 0
                    ? Math.round((presentCount / totalCount) * 100)
                    : 0}
                  % attendance
                </span>
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {error}
                </div>
              )}

              {/* Learner list */}
              <div className="space-y-1">
                {sessionData.attendance.map((record) => (
                  <div
                    key={record.learnerId}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          record.attended
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        }`}
                      >
                        {record.learner.name
                          ?.split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="truncate text-sm font-medium text-stone-800 dark:text-stone-200">
                            {record.learner.name}
                          </p>
                          {record.cohortName && (
                            <span className="rounded-full bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                              {record.cohortName}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {record.attended ? (
                            <span className="text-xs text-green-600 dark:text-green-400">
                              Present
                              {record.duration
                                ? ` (${record.duration} min)`
                                : ""}
                            </span>
                          ) : (
                            <span className="text-xs text-red-500">Absent</span>
                          )}
                          {record.isOverridden && (
                            <span className="rounded bg-amber-100 px-1 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                              Override
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setOverrideLearnerId(record.learnerId);
                        setOverrideAttended(!record.attended);
                        setOverrideReason("");
                        setError(null);
                      }}
                      className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-700 dark:hover:text-stone-300"
                    >
                      {record.attended ? (
                        <span className="flex items-center gap-1">
                          <XCircle className="h-3 w-3" /> Mark Absent
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" /> Mark Present
                        </span>
                      )}
                    </button>
                  </div>
                ))}

                {sessionData.attendance.length === 0 && (
                  <p className="py-6 text-center text-sm text-stone-400">
                    No learners enrolled in this cohort
                  </p>
                )}
              </div>

              {/* Override form */}
              {overrideLearnerId && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                  <p className="mb-2 text-sm font-medium text-amber-800 dark:text-amber-300">
                    Override:{" "}
                    {overrideAttended ? "Mark as Present" : "Mark as Absent"}
                  </p>
                  <p className="mb-2 text-xs text-amber-600 dark:text-amber-400">
                    {sessionData.attendance.find(
                      (a) => a.learnerId === overrideLearnerId
                    )?.learner.name}
                  </p>
                  <textarea
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Reason for override (required)"
                    rows={2}
                    className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-amber-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={handleOverride}
                      disabled={saving || !overrideReason.trim()}
                      className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-700 disabled:opacity-50"
                    >
                      {saving && <Loader2 className="h-3 w-3 animate-spin" />}
                      Confirm Override
                    </button>
                    <button
                      onClick={() => {
                        setOverrideLearnerId(null);
                        setOverrideReason("");
                      }}
                      className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:text-amber-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
