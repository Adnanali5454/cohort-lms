"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Filter,
  Edit2,
} from "lucide-react";

interface LearnerAttendance {
  learnerId: string;
  learner: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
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
  cohort: {
    id: string;
    name: string;
  };
  totalLearners: number;
  attendeeCount: number;
  attendanceRate: number;
  attendance: LearnerAttendance[];
}

interface Cohort {
  id: string;
  name: string;
}

export default function MentorAttendancePage() {
  const [sessions, setSessions] = useState<SessionAttendance[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [cohortFilter, setCohortFilter] = useState<string>("");
  const [selectedSession, setSelectedSession] = useState<SessionAttendance | null>(null);
  const [overrideModal, setOverrideModal] = useState<{
    sessionId: string;
    learnerId: string;
    learnerName: string;
    currentStatus: boolean;
    sessionDuration: number;
    currentDuration: number | null;
  } | null>(null);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideDuration, setOverrideDuration] = useState<number | null>(null);
  const [overriding, setOverriding] = useState(false);

  useEffect(() => {
    fetchData();
  }, [cohortFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch cohorts
      const cohortsRes = await fetch("/api/mentor/cohorts?limit=100");
      const cohortsData = await cohortsRes.json();
      setCohorts(cohortsData.data);

      // Fetch attendance
      const params = new URLSearchParams();
      if (cohortFilter) params.set("cohortId", cohortFilter);

      const res = await fetch(`/api/mentor/attendance?${params}`);
      const data = await res.json();
      setSessions(data.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOverride = async () => {
    if (!overrideModal || !overrideReason.trim()) {
      alert("Please provide a reason for the override");
      return;
    }

    // Validate duration if provided
    if (overrideDuration !== null && overrideDuration !== undefined) {
      if (overrideDuration < 0) {
        alert("Duration must be a positive number");
        return;
      }
      if (overrideDuration > overrideModal.sessionDuration) {
        alert(`Duration cannot exceed session duration (${overrideModal.sessionDuration} minutes)`);
        return;
      }
    }

    try {
      setOverriding(true);
      const body: any = {
        learnerId: overrideModal.learnerId,
        attended: !overrideModal.currentStatus,
        reason: overrideReason,
      };

      // Only include duration if it's been changed
      if (overrideDuration !== null && overrideDuration !== undefined) {
        body.duration = overrideDuration;
      }

      const res = await fetch(
        `/api/mentor/attendance/${overrideModal.sessionId}/override`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      if (res.ok) {
        setOverrideModal(null);
        setOverrideReason("");
        setOverrideDuration(null);
        fetchData();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to override attendance");
      }
    } catch (error) {
      console.error("Failed to override attendance:", error);
      alert("Failed to override attendance");
    } finally {
      setOverriding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Attendance
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          View and manage session attendance records
        </p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />
          <select
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="">All Cohorts</option>
            {cohorts.map((cohort) => (
              <option key={cohort.id} value={cohort.id}>
                {cohort.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sessions List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Calendar className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No sessions found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            No live sessions have been scheduled yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
            >
              {/* Session Header */}
              <div
                className="flex cursor-pointer items-center justify-between p-4"
                onClick={() =>
                  setSelectedSession(
                    selectedSession?.id === session.id ? null : session
                  )
                }
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`rounded-lg p-2 ${
                      session.status === "completed"
                        ? "bg-green-100 dark:bg-green-900/30"
                        : session.status === "in_progress"
                          ? "bg-blue-100 dark:bg-blue-900/30"
                          : "bg-stone-100 dark:bg-stone-800"
                    }`}
                  >
                    {session.status === "completed" ? (
                      <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <Clock className="h-5 w-5 text-stone-600 dark:text-stone-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-medium text-stone-900 dark:text-white">
                      {session.title}
                    </h3>
                    <p className="text-sm text-stone-500">
                      {session.cohort.name} -{" "}
                      {new Date(session.scheduledAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-lg font-bold text-stone-900 dark:text-white">
                      {session.attendanceRate.toFixed(0)}%
                    </p>
                    <p className="text-sm text-stone-500">
                      {session.attendeeCount} / {session.totalLearners}
                    </p>
                  </div>
                  <div className="h-2 w-32 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                    <div
                      className={`h-full rounded-full ${
                        session.attendanceRate >= 80
                          ? "bg-green-500"
                          : session.attendanceRate >= 60
                            ? "bg-amber-500"
                            : "bg-red-500"
                      }`}
                      style={{ width: `${session.attendanceRate}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Expanded Attendance Details */}
              {selectedSession?.id === session.id && (
                <div className="border-t border-stone-200 p-4 dark:border-stone-800">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-sm text-stone-500">
                        <th className="pb-2">Learner</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Duration</th>
                        <th className="pb-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {session.attendance.map((record) => (
                        <tr
                          key={record.learnerId}
                          className="border-t border-stone-100 dark:border-stone-800"
                        >
                          <td className="py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-stone-200 dark:bg-stone-700">
                                {record.learner.avatarUrl ? (
                                  <img
                                    src={record.learner.avatarUrl}
                                    alt={record.learner.name}
                                    className="h-8 w-8 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium text-stone-600 dark:text-stone-300">
                                    {record.learner.name.charAt(0)}
                                  </div>
                                )}
                              </div>
                              <span className="text-sm font-medium text-stone-900 dark:text-white">
                                {record.learner.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              {record.attended ? (
                                <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                                  <CheckCircle className="h-4 w-4" />
                                  Present
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-sm text-red-600 dark:text-red-400">
                                  <XCircle className="h-4 w-4" />
                                  Absent
                                </span>
                              )}
                              {record.isOverridden && (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                  Override
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 text-sm text-stone-500">
                            {record.duration ? `${record.duration} min` : "-"}
                          </td>
                          <td className="py-3">
                            <button
                              onClick={() => {
                                setOverrideModal({
                                  sessionId: session.id,
                                  learnerId: record.learnerId,
                                  learnerName: record.learner.name,
                                  currentStatus: record.attended,
                                  sessionDuration: session.duration,
                                  currentDuration: record.duration,
                                });
                                setOverrideDuration(record.duration);
                              }}
                              className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                            >
                              <Edit2 className="h-3 w-3" />
                              Override
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Override Modal */}
      {overrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
              Override Attendance
            </h3>
            <p className="mt-2 text-sm text-stone-500">
              Change {overrideModal.learnerName}&apos;s attendance from{" "}
              <strong>{overrideModal.currentStatus ? "Present" : "Absent"}</strong> to{" "}
              <strong>{overrideModal.currentStatus ? "Absent" : "Present"}</strong>
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min="0"
                  max={overrideModal.sessionDuration}
                  value={overrideDuration !== null ? overrideDuration : ""}
                  onChange={(e) => {
                    const value = e.target.value === "" ? null : parseInt(e.target.value);
                    setOverrideDuration(value);
                  }}
                  className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                  placeholder={`Session duration: ${overrideModal.sessionDuration} min`}
                />
                <p className="mt-1 text-xs text-stone-500">
                  Current: {overrideModal.currentDuration || 0} min | Session: {overrideModal.sessionDuration} min
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Reason for override *
                </label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                  placeholder="Enter reason..."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setOverrideModal(null);
                  setOverrideReason("");
                  setOverrideDuration(null);
                }}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleOverride}
                disabled={overriding || !overrideReason.trim()}
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {overriding ? "Saving..." : "Save Override"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
