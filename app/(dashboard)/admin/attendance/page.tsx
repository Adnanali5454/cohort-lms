"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Calendar,
    Users,
    CheckCircle,
    XCircle,
    Clock,
    Filter,
    Edit2,
    Search,
    Download,
    BarChart3,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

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

// =============================================================================
// Component
// =============================================================================

export default function AdminAttendancePage() {
    const [sessions, setSessions] = useState<SessionAttendance[]>([]);
    const [cohorts, setCohorts] = useState<Cohort[]>([]);
    const [loading, setLoading] = useState(true);
    const [cohortFilter, setCohortFilter] = useState<string>("");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedSession, setSelectedSession] = useState<string | null>(null);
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

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);

            const cohortsRes = await fetch("/api/cohorts?limit=200");
            const cohortsData = await cohortsRes.json();
            setCohorts(cohortsData.data || []);

            const params = new URLSearchParams();
            if (cohortFilter) params.set("cohortId", cohortFilter);
            params.set("limit", "100");

            const res = await fetch(`/api/mentor/attendance?${params}`);
            const data = await res.json();
            setSessions(data.data || []);
        } catch (error) {
            console.error("Failed to fetch data:", error);
        } finally {
            setLoading(false);
        }
    }, [cohortFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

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

    // Filter sessions by search
    const filteredSessions = sessions.filter(
        (s) =>
            !searchQuery ||
            s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.cohort.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Compute aggregate stats
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter((s) => s.status === "completed");
    const avgAttendance =
        completedSessions.length > 0
            ? Math.round(
                completedSessions.reduce((sum, s) => sum + s.attendanceRate, 0) /
                completedSessions.length
            )
            : 0;
    const totalLearnerSlots = sessions.reduce((sum, s) => sum + s.totalLearners, 0);
    const totalPresent = sessions.reduce((sum, s) => sum + s.attendeeCount, 0);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                    Attendance Tracking
                </h1>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    Monitor and manage attendance records across all sessions
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                    {
                        label: "Total Sessions",
                        value: totalSessions,
                        icon: <Calendar className="h-5 w-5 text-stone-400" />,
                    },
                    {
                        label: "Avg Attendance",
                        value: `${avgAttendance}%`,
                        icon: <BarChart3 className="h-5 w-5 text-blue-500" />,
                    },
                    {
                        label: "Total Present",
                        value: totalPresent,
                        icon: <CheckCircle className="h-5 w-5 text-green-500" />,
                    },
                    {
                        label: "Total Absent",
                        value: totalLearnerSlots - totalPresent,
                        icon: <XCircle className="h-5 w-5 text-red-500" />,
                    },
                ].map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-950"
                    >
                        <div className="flex items-center justify-between">
                            {stat.icon}
                            <span className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                                {stat.value}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-stone-500">{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search sessions..."
                        className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-stone-400" />
                    <select
                        value={cohortFilter}
                        onChange={(e) => setCohortFilter(e.target.value)}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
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
            ) : filteredSessions.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                    <Calendar className="mb-2 h-8 w-8 text-stone-300" />
                    <p className="text-sm text-stone-400">No attendance records found</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredSessions.map((session) => (
                        <div
                            key={session.id}
                            className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950"
                        >
                            {/* Session Header */}
                            <button
                                className="flex w-full items-center justify-between p-4 text-left"
                                onClick={() =>
                                    setSelectedSession(
                                        selectedSession === session.id ? null : session.id
                                    )
                                }
                            >
                                <div className="flex items-center gap-4">
                                    <div
                                        className={`rounded-lg p-2 ${session.status === "completed"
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
                                        <h3 className="font-semibold text-stone-900 dark:text-stone-100">
                                            {session.title}
                                        </h3>
                                        <p className="text-sm text-stone-500">
                                            {session.cohort.name} ·{" "}
                                            {new Date(session.scheduledAt).toLocaleString("en-IN", {
                                                weekday: "short",
                                                day: "numeric",
                                                month: "short",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                                hour12: true,
                                            })}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <p className="text-lg font-bold text-stone-900 dark:text-stone-100">
                                            {session.attendanceRate.toFixed(0)}%
                                        </p>
                                        <p className="text-xs text-stone-500">
                                            {session.attendeeCount} / {session.totalLearners}
                                        </p>
                                    </div>
                                    <div className="h-2 w-28 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                                        <div
                                            className={`h-full rounded-full transition-all ${session.attendanceRate >= 80
                                                    ? "bg-green-500"
                                                    : session.attendanceRate >= 60
                                                        ? "bg-amber-500"
                                                        : "bg-red-500"
                                                }`}
                                            style={{ width: `${session.attendanceRate}%` }}
                                        />
                                    </div>
                                    {selectedSession === session.id ? (
                                        <ChevronUp className="h-5 w-5 text-stone-400" />
                                    ) : (
                                        <ChevronDown className="h-5 w-5 text-stone-400" />
                                    )}
                                </div>
                            </button>

                            {/* Expanded Attendance Details */}
                            {selectedSession === session.id && (
                                <div className="border-t border-stone-200 dark:border-stone-800">
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="bg-stone-50 text-left text-xs font-semibold text-stone-500 dark:bg-stone-900">
                                                    <th className="px-4 py-3">Learner</th>
                                                    <th className="px-4 py-3">Email</th>
                                                    <th className="px-4 py-3">Status</th>
                                                    <th className="px-4 py-3">Duration</th>
                                                    <th className="px-4 py-3">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {session.attendance.map((record) => (
                                                    <tr
                                                        key={record.learnerId}
                                                        className="border-t border-stone-100 dark:border-stone-800"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-200 text-sm font-medium text-stone-600 dark:bg-stone-700 dark:text-stone-300">
                                                                    {record.learner.avatarUrl ? (
                                                                        <img
                                                                            src={record.learner.avatarUrl}
                                                                            alt={record.learner.name}
                                                                            className="h-8 w-8 rounded-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        record.learner.name.charAt(0)
                                                                    )}
                                                                </div>
                                                                <span className="text-sm font-medium text-stone-900 dark:text-stone-100">
                                                                    {record.learner.name}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm text-stone-500">
                                                            {record.learner.email}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-2">
                                                                {record.attended ? (
                                                                    <span className="flex items-center gap-1 text-sm font-medium text-green-600 dark:text-green-400">
                                                                        <CheckCircle className="h-4 w-4" />
                                                                        Present
                                                                    </span>
                                                                ) : (
                                                                    <span className="flex items-center gap-1 text-sm font-medium text-red-600 dark:text-red-400">
                                                                        <XCircle className="h-4 w-4" />
                                                                        Absent
                                                                    </span>
                                                                )}
                                                                {record.isOverridden && (
                                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                                                        Override
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm text-stone-500">
                                                            {record.duration ? `${record.duration} min` : "—"}
                                                        </td>
                                                        <td className="px-4 py-3">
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
                                                                className="flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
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
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Override Modal */}
            {overrideModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-stone-900">
                        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                            Override Attendance
                        </h3>
                        <p className="mt-2 text-sm text-stone-500">
                            Change {overrideModal.learnerName}&apos;s attendance from{" "}
                            <strong className="text-stone-700 dark:text-stone-300">
                                {overrideModal.currentStatus ? "Present" : "Absent"}
                            </strong>{" "}
                            to{" "}
                            <strong className="text-stone-700 dark:text-stone-300">
                                {overrideModal.currentStatus ? "Absent" : "Present"}
                            </strong>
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
                                    className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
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
                                    className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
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
                                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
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
