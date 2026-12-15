"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
    Plus,
    Video,
    Calendar,
    Clock,
    Users,
    ExternalLink,
    ChevronDown,
    Trash2,
    Edit2,
    CheckCircle,
    XCircle,
    Loader2,
    Search,
    List,
    Mail,
    Copy,
    ClipboardList,
    Film,
    Play,
    Upload,
    FileSpreadsheet,
} from "lucide-react";
import { SessionModal } from "@/app/components/modals/SessionModal";
import { MentorSessionFeedbackModal } from "@/app/components/mentor/MentorSessionFeedbackModal";
import { ReviewSessionModal } from "@/app/components/modals/ReviewSessionModal";
import { BulkSessionModal } from "@/app/components/modals/BulkSessionModal";
import { PostponeReviewSessionModal } from "@/app/components/modals/PostponeReviewSessionModal";
import { useSession } from "next-auth/react";
import { RecordingUpload } from "@/app/components/shared/RecordingUpload";
import { AttendancePanel } from "@/app/components/shared/AttendancePanel";
import CalendarView, { CalendarEvent } from "@/app/components/shared/CalendarView";
import { ContentViewer } from "@/app/components/learner/ContentViewer";
import { canShowJoinButton } from "@/app/lib/session-status";
import MentorAvailabilityTab from "@/app/components/profile/tabs/MentorAvailabilityTab";

// =============================================================================
// Types
// =============================================================================

interface Cohort {
    id: string;
    name: string;
    course: { id: string; title: string };
}

interface SessionCohort {
    id: string;
    cohort: {
        id: string;
        name: string;
        course: { id: string; title: string };
        mentor: { id: string; name: string } | null;
    };
}

interface Invitee {
    id: string;
    email: string;
    name: string | null;
}

interface LiveSession {
    id: string;
    title: string;
    description?: string;
    scheduledAt: string;
    duration: number;
    meetingLink: string | null;
    recordingUrl?: string | null;
    status: string;
    attendeeCount: number;
    cohort?: {
        id: string;
        name: string;
        course: { id: string; title: string };
    };
    sessionCohorts?: SessionCohort[];
    invitees?: Invitee[];
    sessionType?: string;
    isRequestedByStudent?: boolean;
    statusNote?: string | null;
    mentor?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
    learner?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
}

interface RecordedSession {
    id: string;
    title: string;
    description?: string | null;
    videoUrl?: string | null;
    duration?: string | null;
    mimeType?: string | null;
    createdAt: string;
    cohortId: string;
    courseId: string;
    uploadedBy: { id: string; name: string; avatarUrl?: string | null };
    course: { id: string; title: string };
}

// =============================================================================
// Component
// =============================================================================

export default function MentorSessionsPage() {
    const [pageTab, setPageTab] = useState<"live" | "review" | "recorded">("live");

    // Live sessions state
    const [sessions, setSessions] = useState<LiveSession[]>([]);
    const [cohorts, setCohorts] = useState<Cohort[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [editSession, setEditSession] = useState<LiveSession | null>(null);
    const [postponeSession, setPostponeSession] = useState<LiveSession | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<"list" | "calendar">("calendar");
    const [defaultDate, setDefaultDate] = useState<string | undefined>();
    const [uploadSessionId, setUploadSessionId] = useState<string | null>(null);
    const [attendanceSessionId, setAttendanceSessionId] = useState<string | null>(null);
    const [feedbackSession, setFeedbackSession] = useState<{ id: string; title: string } | null>(null);
    const [toast, setToast] = useState<{ type: "error" | "warning"; message: string } | null>(null);
    const [reviewFilter, setReviewFilter] = useState<"all" | "requested">("all");
    const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const { data: sessionData } = useSession();

    // Recorded sessions state
    const [recordings, setRecordings] = useState<RecordedSession[]>([]);
    const [recordingsLoading, setRecordingsLoading] = useState(false);
    const [recCohortFilter, setRecCohortFilter] = useState("");
    const [recSearchQuery, setRecSearchQuery] = useState("");
    const [showAddRecModal, setShowAddRecModal] = useState(false);
    const [editRecording, setEditRecording] = useState<RecordedSession | null>(null);
    const [deletingRec, setDeletingRec] = useState<string | null>(null);
    const [uploadRecId, setUploadRecId] = useState<string | null>(null);
    const [viewingRecording, setViewingRecording] = useState<RecordedSession | null>(null);
    const [recForm, setRecForm] = useState<{
        title: string;
        description: string;
        cohortIds: string[];
        videoUrl: string;
    }>({ title: "", description: "", cohortIds: [], videoUrl: "" });
    const [recFile, setRecFile] = useState<File | null>(null);
    const [recFileError, setRecFileError] = useState<string | null>(null);
    const [uploadingRecFile, setUploadingRecFile] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const recFileInputRef = useRef<HTMLInputElement>(null);
    const [savingRec, setSavingRec] = useState(false);
    const [recCohortSearch, setRecCohortSearch] = useState("");
    const [showRecCohortDropdown, setShowRecCohortDropdown] = useState(false);
    const recCohortDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (recCohortDropdownRef.current && !recCohortDropdownRef.current.contains(e.target as Node)) {
                setShowRecCohortDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.set("limit", "500");
            const sessionType = pageTab === "review" ? "review" : "cohort";
            params.set("sessionType", sessionType);

            const [sessionsRes, cohortsRes] = await Promise.all([
                fetch(`/api/sessions?${params}`),
                fetch("/api/cohorts?limit=200"),
            ]);
            if (sessionsRes.ok) {
                const data = await sessionsRes.json();
                setSessions(data.data || []);
            }
            if (cohortsRes.ok) {
                const data = await cohortsRes.json();
                setCohorts(data.data || []);
            }
        } catch (error) {
            console.error("Failed to fetch sessions:", error);
        } finally {
            setLoading(false);
        }
    }, [pageTab]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const fetchRecordings = useCallback(async (cohortId?: string) => {
        if (!cohortId && !recCohortFilter) { setRecordings([]); return; }
        const cid = cohortId ?? recCohortFilter;
        setRecordingsLoading(true);
        try {
            const res = await fetch(`/api/mentor/cohorts/${cid}/recorded-sessions`);
            if (res.ok) {
                const data = await res.json();
                setRecordings(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error("Failed to fetch recordings:", err);
        } finally {
            setRecordingsLoading(false);
        }
    }, [recCohortFilter]);

    const resetRecForm = () => {
        setRecForm({ title: "", description: "", cohortIds: [], videoUrl: "" });
        setRecFile(null);
        setRecFileError(null);
        setUploadProgress(0);
        setRecCohortSearch("");
        setShowRecCohortDropdown(false);
    };

    const handleRecFileSelect = (file: File) => {
        setRecFileError(null);
        const allowed = ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"];
        if (!allowed.includes(file.type)) {
            setRecFileError("Only MP4, WebM, MOV, or AVI files are supported.");
            return;
        }
        if (file.size > 2 * 1024 * 1024 * 1024) {
            setRecFileError("File must be under 2 GB.");
            return;
        }
        setRecFile(file);
    };

    useEffect(() => {
        if (pageTab === "recorded" && recCohortFilter) {
            fetchRecordings();
        }
    }, [pageTab, recCohortFilter, fetchRecordings]);

    const handleSaveRecording = async () => {
        if (!recForm.title.trim() || (!editRecording && recForm.cohortIds.length === 0)) return;
        setSavingRec(true);
        try {
            if (editRecording) {
                const res = await fetch(`/api/mentor/recorded-sessions/${editRecording.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: recForm.title, description: recForm.description }),
                });
                if (res.ok) { fetchRecordings(); setEditRecording(null); setShowAddRecModal(false); }
            } else {
                // Capture before resetRecForm clears them
                const cohortIds = [...recForm.cohortIds];
                const filterCohort = cohortIds[0];
                const videoUrl = recForm.videoUrl.trim();
                const fileToUpload = recFile;

                const res = await fetch(`/api/mentor/cohorts/${filterCohort}/recorded-sessions`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: recForm.title,
                        description: recForm.description,
                        cohortIds,
                    }),
                });
                if (!res.ok) { setSavingRec(false); return; }
                const created = await res.json();
                const createdList: RecordedSession[] = Array.isArray(created) ? created : [created];
                const allRecordingIds = createdList.map((r) => r.id);
                const uploadAnchorId = allRecordingIds[0];

                setRecCohortFilter(filterCohort);
                setShowAddRecModal(false);
                resetRecForm();

                if (fileToUpload) {
                    setUploadingRecFile(true);
                    setUploadProgress(0);
                    // Fire-and-forget: modal is already closed, progress shown via banner
                    ;(async () => {
                        try {
                            // 1. Get presigned PUT URL
                            const presignRes = await fetch(
                                `/api/mentor/recorded-sessions/${uploadAnchorId}/recording/presign?fileName=${encodeURIComponent(fileToUpload.name)}&contentType=${encodeURIComponent(fileToUpload.type)}`
                            );
                            if (!presignRes.ok) throw new Error("Failed to get upload URL");
                            const { uploadUrl, finalUrl } = await presignRes.json() as { uploadUrl: string; finalUrl: string };

                            // 2. PUT file bytes directly to S3 with progress tracking
                            await new Promise<void>((resolve, reject) => {
                                const xhr = new XMLHttpRequest();
                                xhr.upload.onprogress = (e) => {
                                    if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
                                };
                                xhr.onload = () => {
                                    xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`S3 upload failed (${xhr.status})`));
                                };
                                xhr.onerror = () => reject(new Error("Network error"));
                                xhr.open("PUT", uploadUrl);
                                xhr.setRequestHeader("Content-Type", fileToUpload.type);
                                xhr.send(fileToUpload);
                            });

                            // 3. Save final URL to all sibling recordings in parallel
                            await Promise.all(
                                allRecordingIds.map((rid) =>
                                    fetch(`/api/mentor/recorded-sessions/${rid}/recording`, {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ recordingUrl: finalUrl }),
                                    })
                                )
                            );

                            fetchRecordings(filterCohort);
                        } catch (err) {
                            console.error("Recording upload failed:", err);
                        } finally {
                            setUploadingRecFile(false);
                        }
                    })();
                } else if (videoUrl) {
                    await Promise.all(
                        allRecordingIds.map((rid) =>
                            fetch(`/api/mentor/recorded-sessions/${rid}/recording`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ recordingUrl: videoUrl }),
                            })
                        )
                    );
                    fetchRecordings(filterCohort);
                }
            }
        } catch (err) {
            console.error("Failed to save recording:", err);
        } finally {
            setSavingRec(false);
        }
    };

    const handleDeleteRecording = async (id: string) => {
        if (!confirm("Delete this recorded session?")) return;
        setDeletingRec(id);
        try {
            const res = await fetch(`/api/mentor/recorded-sessions/${id}`, { method: "DELETE" });
            if (res.ok) setRecordings((prev) => prev.filter((r) => r.id !== id));
        } catch (err) {
            console.error("Failed to delete recording:", err);
        } finally {
            setDeletingRec(null);
        }
    };

    // Handlers throw on error so the SessionModal stays open with the user's
    // form state intact. Errors surface via the page-level toast first.
    const showErrorToast = (message: string) => {
        setToast({ type: "error", message });
        setTimeout(() => setToast(null), 6000);
    };

    const handleCreate = async (data: Record<string, unknown>) => {
        let res: Response;
        try {
            res = await fetch("/api/sessions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });
        } catch (error) {
            console.error("Failed to create session:", error);
            showErrorToast("Network error. Please check your connection and try again.");
            throw error;
        }

        if (!res.ok) {
            let msg = "Failed to schedule session. Please try again.";
            try {
                const body = await res.json();
                if (body?.error) msg = body.error;
            } catch { /* keep default */ }
            showErrorToast(msg);
            throw new Error(msg);
        }

        const result = await res.json();
        if (result.data?.warning) {
            setToast({ type: "warning", message: result.data.warning });
            setTimeout(() => setToast(null), 8000);
        }
        fetchData();
    };

    const handleUpdate = async (data: Record<string, unknown>) => {
        if (!editSession) return;
        let res: Response;
        try {
            res = await fetch(`/api/sessions/${editSession.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });
        } catch (error) {
            console.error("Failed to update session:", error);
            showErrorToast("Network error. Please check your connection and try again.");
            throw error;
        }

        if (!res.ok) {
            let msg = "Failed to update session.";
            try {
                const errBody = await res.json();
                if (errBody?.error) msg = errBody.error;
            } catch { /* keep default */ }
            showErrorToast(msg);
            throw new Error(msg);
        }

        // Surface best-effort provider-sync warnings (BT-256 follow-up).
        try {
            const body = await res.json();
            const warnings = body?._warnings as { provider: string; message: string }[] | undefined;
            if (warnings && warnings.length > 0) {
                const providers = warnings.map((w) => w.provider).join(", ");
                setToast({
                    type: "warning",
                    message: `Saved, but couldn't sync the new time to: ${providers}. Please update the meeting on that platform manually.`,
                });
                setTimeout(() => setToast(null), 10000);
            }
        } catch { /* ignore JSON parse failures — saving already succeeded */ }
        setEditSession(null);
        fetchData();
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this session?")) return;
        setDeleting(id);
        try {
            const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
            if (res.ok) fetchData();
        } catch (error) {
            console.error("Failed to delete session:", error);
        } finally {
            setDeleting(null);
            setExpandedId(null);
        }
    };

    const handleStatusChange = async (id: string, status: string) => {
        try {
            await fetch(`/api/sessions/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status }),
            });
            fetchData();
        } catch (error) {
            console.error("Failed to update status:", error);
        }
        setExpandedId(null);
    };

    function formatTime(dateStr: string) {
        return new Date(dateStr).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    }

    function formatDate(dateStr: string) {
        return new Date(dateStr).toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
        });
    }

    function getCohortNames(s: LiveSession): string {
        if (s.sessionCohorts?.length) return s.sessionCohorts.map((sc) => sc.cohort.name).join(", ");
        return s.cohort?.name || "";
    }

    function getCourseName(s: LiveSession): string {
        if (s.sessionCohorts?.length) return s.sessionCohorts[0]?.cohort?.course?.title || "";
        return s.cohort?.course?.title || "";
    }

    // For review sessions the DB title is a neutral placeholder ("Review session").
    // Mentor view should read the counter-party — the learner who requested.
    function getDisplayTitle(s: LiveSession): string {
        if (s.sessionType === "review") {
            return `Review session with ${s.learner?.name ?? "learner"}`;
        }
        return s.title;
    }

    const statusConfig: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
        scheduled: { label: "Scheduled", class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: <Clock className="h-3 w-3" /> },
        in_progress: { label: "Live", class: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", icon: <Video className="h-3 w-3" /> },
        completed: { label: "Done", class: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400", icon: <CheckCircle className="h-3 w-3" /> },
        cancelled: { label: "Cancelled", class: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400", icon: <XCircle className="h-3 w-3" /> },
        requested: { label: "Requested", class: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: <Clock className="h-3 w-3" /> },
        rejected: { label: "Rejected", class: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: <XCircle className="h-3 w-3" /> },
        postponed: { label: "Postponed", class: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400", icon: <Clock className="h-3 w-3" /> },
    };

    const filtered = sessions.filter((s) => {
        if (pageTab === "review" && reviewFilter === "requested" && !s.isRequestedByStudent) return false;
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        const matchesTitle = s.title.toLowerCase().includes(query);
        if (s.sessionType === "review") {
            return (
                matchesTitle ||
                (s.learner?.name?.toLowerCase().includes(query) ?? false) ||
                (s.mentor?.name?.toLowerCase().includes(query) ?? false)
            );
        }
        return matchesTitle || getCohortNames(s).toLowerCase().includes(query);
    });

    const filteredRecordings = recordings.filter(
        (r) =>
            !recSearchQuery ||
            r.title.toLowerCase().includes(recSearchQuery.toLowerCase()) ||
            r.course.title.toLowerCase().includes(recSearchQuery.toLowerCase())
    );

    const grouped = filtered.reduce<Record<string, LiveSession[]>>((acc, s) => {
        const key = formatDate(s.scheduledAt);
        if (!acc[key]) acc[key] = [];
        acc[key].push(s);
        return acc;
    }, {});

    const calendarEvents: CalendarEvent[] = filtered.map((s) => {
        if (s.sessionType === "review") {
            return {
                id: s.id,
                title: getDisplayTitle(s),
                type: "session" as const,
                date: s.scheduledAt,
                time: s.scheduledAt,
                duration: s.duration,
                cohortName: s.learner ? `Learner: ${s.learner.name}` : "1-on-1 Review",
                courseName: "1-on-1 Review",
                meetingLink: s.meetingLink,
                status: s.status,
            };
        }
        return {
            id: s.id,
            title: s.title,
            type: "session" as const,
            date: s.scheduledAt,
            time: s.scheduledAt,
            duration: s.duration,
            cohortName: getCohortNames(s),
            courseName: getCourseName(s),
            meetingLink: s.meetingLink,
            status: s.status,
        };
    });

    const cohortOptions = cohorts.map((c) => ({ id: c.id, name: c.name }));

    // suppress unused import warnings for icons used only conditionally
    void Mail; void ClipboardList;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                        My Sessions
                    </h1>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                        Manage live sessions for your cohorts
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {(pageTab === "live" || pageTab === "review") && (
                        <>
                            <div className="flex rounded-lg border border-stone-200 dark:border-stone-700">
                                <button
                                    onClick={() => setViewMode("list")}
                                    className={`flex items-center gap-1.5 rounded-l-lg px-3 py-2 text-sm font-medium transition-colors ${viewMode === "list"
                                            ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                                            : "text-stone-600 hover:bg-stone-50 dark:text-stone-400 dark:hover:bg-stone-800"
                                        }`}
                                >
                                    <List className="h-4 w-4" />
                                    List
                                </button>
                                <button
                                    onClick={() => setViewMode("calendar")}
                                    className={`flex items-center gap-1.5 rounded-r-lg px-3 py-2 text-sm font-medium transition-colors ${viewMode === "calendar"
                                            ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                                            : "text-stone-600 hover:bg-stone-50 dark:text-stone-400 dark:hover:bg-stone-800"
                                        }`}
                                >
                                    <Calendar className="h-4 w-4" />
                                    Calendar
                                </button>
                            </div>
                            {pageTab === "live" && (
                                <>
                                    <button
                                        onClick={() => setShowBulkModal(true)}
                                        className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
                                    >
                                        <FileSpreadsheet className="h-4 w-4" />
                                        Bulk schedule
                                    </button>
                                    <button
                                        onClick={() => {
                                            setEditSession(null);
                                            setDefaultDate(undefined);
                                            setShowModal(true);
                                        }}
                                        className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                                    >
                                        <Plus className="h-4 w-4" />
                                        New Session
                                    </button>
                                </>
                            )}
                            {pageTab === "review" && (
                                <>
                                    <button
                                        onClick={() => setShowAvailabilityModal(true)}
                                        className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
                                    >
                                        <Clock className="h-4 w-4" />
                                        Availability
                                    </button>
                                    <button
                                        onClick={() => {
                                            setEditSession(null);
                                            setDefaultDate(undefined);
                                            setShowReviewModal(true);
                                        }}
                                        className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                                    >
                                        <Plus className="h-4 w-4" />
                                        New Review Session
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Page Tabs */}
            <div className="flex border-b border-stone-200 dark:border-stone-800">
                <button
                    onClick={() => setPageTab("live")}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${pageTab === "live"
                        ? "border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100"
                        : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
                    }`}
                >
                    <Video className="h-4 w-4" />
                    Live Sessions
                </button>
                <button
                    onClick={() => setPageTab("review")}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${pageTab === "review"
                        ? "border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400"
                        : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
                    }`}
                >
                    <Users className="h-4 w-4" />
                    Review Sessions
                </button>
                <button
                    onClick={() => setPageTab("recorded")}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${pageTab === "recorded"
                        ? "border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100"
                        : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
                    }`}
                >
                    <Film className="h-4 w-4" />
                    Recorded Sessions
                </button>
            </div>

            {pageTab === "recorded" ? (
                /* ── RECORDED SESSIONS TAB ── */
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[200px] max-w-sm">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            <input
                                type="text"
                                value={recSearchQuery}
                                onChange={(e) => setRecSearchQuery(e.target.value)}
                                placeholder="Search recordings..."
                                className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                        </div>
                        <select
                            value={recCohortFilter}
                            onChange={(e) => setRecCohortFilter(e.target.value)}
                            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                        >
                            <option value="">Select Cohort</option>
                            {cohorts.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name} — {c.course.title}
                                </option>
                            ))}
                        </select>
                        <button
                            onClick={() => {
                                resetRecForm();
                                setEditRecording(null);
                                setShowAddRecModal(true);
                            }}
                            className="flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                        >
                            <Plus className="h-4 w-4" />
                            Add Recorded Session
                        </button>
                    </div>

                    {!recCohortFilter ? (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Film className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">Select a cohort to view recordings</p>
                        </div>
                    ) : recordingsLoading ? (
                        <div className="flex h-48 items-center justify-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
                        </div>
                    ) : filteredRecordings.length === 0 ? (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Film className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">No recordings yet for this cohort</p>
                            <button
                                onClick={() => { resetRecForm(); setEditRecording(null); setShowAddRecModal(true); }}
                                className="mt-2 text-sm font-semibold text-stone-700 underline hover:text-stone-900 dark:text-stone-300"
                            >
                                Add first recording
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
                            {filteredRecordings.map((rec, idx) => (
                                <div key={rec.id} className={idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""}>
                                    <div className="flex items-center gap-4 px-4 py-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                                            <Film className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">{rec.title}</p>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                                                <span>{rec.course.title}</span>
                                                {rec.duration && <><span className="text-stone-300 dark:text-stone-600">·</span><span>{rec.duration}</span></>}
                                                {rec.videoUrl ? (
                                                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">Video attached</span>
                                                ) : (
                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">No video</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            {rec.videoUrl && (
                                                <button
                                                    onClick={() => setViewingRecording(rec)}
                                                    className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700"
                                                >
                                                    <Play className="h-3 w-3" />Play
                                                </button>
                                            )}
                                            <button
                                                onClick={() => setUploadRecId(rec.id)}
                                                className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                            >
                                                <Upload className="h-3 w-3" />{rec.videoUrl ? "Video" : "Upload"}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setRecForm({ title: rec.title, description: rec.description || "", cohortIds: [rec.cohortId], videoUrl: "" });
                                                    setEditRecording(rec);
                                                    setShowAddRecModal(true);
                                                }}
                                                className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                                                title="Edit"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteRecording(rec.id)}
                                                disabled={!!deletingRec}
                                                className="rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20"
                                                title="Delete"
                                            >
                                                {deletingRec === rec.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                            </button>
                                        </div>
                                    </div>
                                    {rec.description && (
                                        <p className="px-4 pb-3 text-xs text-stone-500 dark:text-stone-400">{rec.description}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Upload progress banner */}
                    {uploadingRecFile && (
                        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 w-80 rounded-xl border border-stone-200 bg-white p-4 shadow-xl dark:border-stone-700 dark:bg-stone-900">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-stone-800 dark:text-stone-100">Uploading video…</span>
                                <span className="text-xs text-stone-500">{uploadProgress}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-700">
                                <div
                                    className="h-full rounded-full bg-purple-600 transition-all duration-200"
                                    style={{ width: `${uploadProgress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Add/Edit Recording Modal */}
                    {showAddRecModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center">
                            <div className="absolute inset-0 bg-black/50" onClick={() => { setShowAddRecModal(false); setEditRecording(null); resetRecForm(); }} />
                            <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-stone-900">
                                <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
                                    {editRecording ? "Edit Recording" : "Add Recorded Session"}
                                </h2>
                                <div className="space-y-4">
                                    {!editRecording && (
                                        <div ref={recCohortDropdownRef}>
                                            <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Cohorts *</label>
                                            <p className="mb-2 text-[11px] text-stone-400 dark:text-stone-500">
                                                Select one or more cohorts. The video uploads once and appears in every selected cohort.
                                            </p>
                                            <div className="flex flex-wrap gap-1.5 mb-2">
                                                {recForm.cohortIds.map((id) => {
                                                    const cohort = cohorts.find((c) => c.id === id);
                                                    if (!cohort) return null;
                                                    return (
                                                        <span
                                                            key={id}
                                                            className="flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                                                        >
                                                            {cohort.name}
                                                            <button
                                                                type="button"
                                                                onClick={() => setRecForm((f) => ({
                                                                    ...f,
                                                                    cohortIds: f.cohortIds.filter((x) => x !== id),
                                                                }))}
                                                                className="ml-0.5 rounded-full p-0.5 hover:bg-purple-200 dark:hover:bg-purple-800"
                                                                aria-label={`Remove ${cohort.name}`}
                                                            >
                                                                <XCircle className="h-2.5 w-2.5" />
                                                            </button>
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                            <div className="relative">
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                                                    <input
                                                        type="text"
                                                        value={recCohortSearch}
                                                        onChange={(e) => setRecCohortSearch(e.target.value)}
                                                        onFocus={() => setShowRecCohortDropdown(true)}
                                                        placeholder="Search cohorts..."
                                                        className="w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                                                    />
                                                </div>
                                                {showRecCohortDropdown && (
                                                    <div className="absolute z-20 mt-1 max-h-40 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-lg dark:border-stone-700 dark:bg-neutral-800">
                                                        {cohorts.filter((c) =>
                                                            c.name.toLowerCase().includes(recCohortSearch.toLowerCase()) ||
                                                            c.course.title.toLowerCase().includes(recCohortSearch.toLowerCase())
                                                        ).length === 0 ? (
                                                            <p className="px-3 py-2 text-xs text-stone-400">No cohorts found</p>
                                                        ) : (
                                                            cohorts
                                                                .filter((c) =>
                                                                    c.name.toLowerCase().includes(recCohortSearch.toLowerCase()) ||
                                                                    c.course.title.toLowerCase().includes(recCohortSearch.toLowerCase())
                                                                )
                                                                .map((cohort) => {
                                                                    const isChecked = recForm.cohortIds.includes(cohort.id);
                                                                    return (
                                                                        <button
                                                                            key={cohort.id}
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setRecForm((f) => ({
                                                                                    ...f,
                                                                                    cohortIds: f.cohortIds.includes(cohort.id)
                                                                                        ? f.cohortIds.filter((x) => x !== cohort.id)
                                                                                        : [...f.cohortIds, cohort.id],
                                                                                }));
                                                                            }}
                                                                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-left hover:bg-stone-50 dark:hover:bg-stone-700 dark:text-stone-100"
                                                                        >
                                                                            <span
                                                                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${isChecked
                                                                                    ? "border-purple-600 bg-purple-600 text-white"
                                                                                    : "border-stone-300 dark:border-stone-600"
                                                                                    }`}
                                                                            >
                                                                                {isChecked && (
                                                                                    <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
                                                                                        <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                                                    </svg>
                                                                                )}
                                                                            </span>
                                                                            <span>{cohort.name} — {cohort.course.title}</span>
                                                                        </button>
                                                                    );
                                                                })
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Title *</label>
                                        <input
                                            type="text"
                                            value={recForm.title}
                                            onChange={(e) => setRecForm((f) => ({ ...f, title: e.target.value }))}
                                            placeholder="e.g. Week 3 — Introduction to React Hooks"
                                            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Description</label>
                                        <textarea
                                            value={recForm.description}
                                            onChange={(e) => setRecForm((f) => ({ ...f, description: e.target.value }))}
                                            rows={2}
                                            placeholder="Brief description of this recorded session..."
                                            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                                        />
                                    </div>
                                    {!editRecording && (
                                        <>
                                            {/* File dropzone */}
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Video File</label>
                                                <input
                                                    ref={recFileInputRef}
                                                    type="file"
                                                    accept="video/mp4,video/webm,video/quicktime,video/x-msvideo"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const f = e.target.files?.[0];
                                                        if (f) handleRecFileSelect(f);
                                                    }}
                                                />
                                                <div
                                                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 transition-colors ${recFile ? "border-purple-400 bg-purple-50 dark:bg-purple-900/10" : "border-stone-200 hover:border-stone-400 dark:border-stone-700 dark:hover:border-stone-500"}`}
                                                    onClick={() => recFileInputRef.current?.click()}
                                                    onDragOver={(e) => e.preventDefault()}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        const f = e.dataTransfer.files[0];
                                                        if (f) handleRecFileSelect(f);
                                                    }}
                                                >
                                                    {recFile ? (
                                                        <div className="text-center">
                                                            <Film className="mx-auto mb-2 h-8 w-8 text-purple-500" />
                                                            <p className="text-sm font-medium text-stone-800 dark:text-stone-100">{recFile.name}</p>
                                                            <p className="text-xs text-stone-500">{(recFile.size / 1024 / 1024).toFixed(1)} MB</p>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => { e.stopPropagation(); setRecFile(null); if (recFileInputRef.current) recFileInputRef.current.value = ""; }}
                                                                className="mt-1 text-xs text-red-500 underline hover:text-red-700"
                                                            >
                                                                Remove
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center">
                                                            <Upload className="mx-auto mb-2 h-8 w-8 text-stone-400" />
                                                            <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Click or drag & drop a video file</p>
                                                            <p className="mt-1 text-xs text-stone-400">MP4, WebM, MOV, AVI — up to 2 GB</p>
                                                        </div>
                                                    )}
                                                </div>
                                                {recFileError && <p className="mt-1 text-xs text-red-500">{recFileError}</p>}
                                            </div>
                                            {/* Or paste URL */}
                                            {!recFile && (
                                                <div>
                                                    <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                                                        Or paste a video URL
                                                    </label>
                                                    <input
                                                        type="url"
                                                        value={recForm.videoUrl}
                                                        onChange={(e) => setRecForm((f) => ({ ...f, videoUrl: e.target.value }))}
                                                        placeholder="https://..."
                                                        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                                                    />
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                                <div className="mt-6 flex gap-3 justify-end">
                                    <button
                                        onClick={() => { setShowAddRecModal(false); setEditRecording(null); resetRecForm(); }}
                                        className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleSaveRecording}
                                        disabled={savingRec || !recForm.title.trim() || (!editRecording && recForm.cohortIds.length === 0)}
                                        className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
                                    >
                                        {savingRec && <Loader2 className="h-4 w-4 animate-spin" />}
                                        {editRecording ? "Save Changes" : "Add Recorded Session"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Video Upload Modal */}
                    {uploadRecId && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center">
                            <div className="absolute inset-0 bg-black/50" onClick={() => setUploadRecId(null)} />
                            <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
                                <div className="mb-4 flex items-center justify-between">
                                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">Manage Video</h2>
                                    <button onClick={() => setUploadRecId(null)} className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800">
                                        <XCircle className="h-5 w-5" />
                                    </button>
                                </div>
                                <RecordingUpload
                                    sessionId={uploadRecId}
                                    recordingApiBase={`/api/mentor/recorded-sessions/${uploadRecId}/recording`}
                                    presignApiBase={`/api/mentor/recorded-sessions/${uploadRecId}/recording/presign`}
                                    existingRecordingUrl={recordings.find((r) => r.id === uploadRecId)?.videoUrl}
                                    onUploadComplete={() => fetchRecordings()}
                                    onDelete={() => fetchRecordings()}
                                    onClose={() => setUploadRecId(null)}
                                />
                            </div>
                        </div>
                    )}

                    {/* Video viewer */}
                    {viewingRecording && viewingRecording.videoUrl && (
                        <ContentViewer
                            content={{
                                id: viewingRecording.id,
                                title: viewingRecording.title,
                                type: "video",
                                url: viewingRecording.videoUrl,
                            }}
                            onClose={() => setViewingRecording(null)}
                            canDownload={false}
                        />
                    )}
                </div>
            ) : (
                <>
                {/* Search */}
                <div className="relative max-w-sm">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search sessions..."
                        className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                    />
                </div>

                {/* Review Sessions filter chips */}
                {pageTab === "review" && (
                    <div className="flex items-center gap-2">
                        {(["all", "requested"] as const).map((f) => (
                            <button
                                key={f}
                                onClick={() => setReviewFilter(f)}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    reviewFilter === f
                                        ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                                        : "border border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                                }`}
                            >
                                {f === "all" ? "All" : "Requested by student"}
                            </button>
                        ))}
                    </div>
                )}

                {/* Stats — counts use derived status so past-end sessions count as Completed (BT-255) */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(() => {
                        const isPast = (s: LiveSession) =>
                            Date.now() >= new Date(s.scheduledAt).getTime() + s.duration * 60 * 1000;
                        const derived = (s: LiveSession) =>
                            s.status === "cancelled"
                                ? "cancelled"
                                : s.status === "completed" || isPast(s)
                                ? "completed"
                                : s.status;
                        return [
                            { label: "Total", value: sessions.length, icon: <Calendar className="h-5 w-5 text-stone-400" /> },
                            { label: "Upcoming", value: sessions.filter((s) => derived(s) === "scheduled").length, icon: <Clock className="h-5 w-5 text-blue-500" /> },
                            { label: "Completed", value: sessions.filter((s) => derived(s) === "completed").length, icon: <CheckCircle className="h-5 w-5 text-green-500" /> },
                            { label: "Live Now", value: sessions.filter((s) => derived(s) === "in_progress").length, icon: <Video className="h-5 w-5 text-purple-500" /> },
                        ];
                    })().map((stat) => (
                        <div key={stat.label} className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-950">
                            <div className="flex items-center justify-between">
                                {stat.icon}
                                <span className="text-2xl font-bold text-stone-900 dark:text-stone-100">{stat.value}</span>
                            </div>
                            <p className="mt-1 text-xs text-stone-500">{stat.label}</p>
                        </div>
                    ))}
                </div>

                {/* ── CALENDAR VIEW ── */}
                {viewMode === "calendar" ? (
                    <CalendarView
                        events={calendarEvents}
                        onEventClick={(e) => {
                            const s = sessions.find((s) => s.id === e.id);
                            if (s) {
                                if (s.sessionType === "review") {
                                    return; // editing disabled for review sessions
                                }
                                setEditSession(s);
                                setShowModal(true);
                            }
                        }}
                        onDateClick={(date) => {
                            if (pageTab === "review") {
                                setDefaultDate(date.toISOString());
                                setEditSession(null);
                                setShowReviewModal(true);
                                return;
                            }
                            setDefaultDate(date.toISOString());
                            setEditSession(null);
                            setShowModal(true);
                        }}
                        loading={loading}
                        renderEventActions={(event) => {
                            // Only review sessions get inline actions in the calendar.
                            const session = sessions.find((s) => s.id === event.id);
                            if (!session || session.sessionType !== "review") return null;
                            const status = session.status;
                            // Match the list-view action set.
                            if (status === "requested") {
                                return (
                                    <>
                                        <button
                                            onClick={() => handleStatusChange(session.id, "scheduled")}
                                            className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                        >
                                            <CheckCircle className="h-3 w-3" />Approve
                                        </button>
                                        <button
                                            onClick={() => {
                                                const reason = prompt("Reason for rejection (shown to learner):");
                                                if (reason === null) return;
                                                fetch(`/api/sessions/${session.id}`, {
                                                    method: "PATCH",
                                                    headers: { "Content-Type": "application/json" },
                                                    body: JSON.stringify({ status: "rejected", statusNote: reason }),
                                                }).then(() => fetchData());
                                            }}
                                            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                                        >
                                            <XCircle className="h-3 w-3" />Reject
                                        </button>
                                        <button
                                            onClick={() => setPostponeSession(session)}
                                            className="flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-medium text-orange-700 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-400 dark:hover:bg-orange-900/20"
                                        >
                                            <Clock className="h-3 w-3" />Postpone
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange(session.id, "cancelled")}
                                            className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20"
                                        >
                                            <XCircle className="h-3 w-3" />Cancel
                                        </button>
                                    </>
                                );
                            }
                            if (status === "scheduled") {
                                return (
                                    <>
                                        <button
                                            onClick={() => handleStatusChange(session.id, "in_progress")}
                                            className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                        >
                                            <Video className="h-3 w-3" />Start
                                        </button>
                                        <button
                                            onClick={() => setPostponeSession(session)}
                                            className="flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-medium text-orange-700 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-400 dark:hover:bg-orange-900/20"
                                        >
                                            <Clock className="h-3 w-3" />Postpone
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange(session.id, "cancelled")}
                                            className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20"
                                        >
                                            <XCircle className="h-3 w-3" />Cancel
                                        </button>
                                    </>
                                );
                            }
                            if (status === "in_progress") {
                                return (
                                    <button
                                        onClick={() => handleStatusChange(session.id, "completed")}
                                        className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20"
                                    >
                                        <CheckCircle className="h-3 w-3" />Complete
                                    </button>
                                );
                            }
                            return null;
                        }}
                    />
                ) : (
                    /* ── LIST VIEW ── */
                    <>
                        {loading ? (
                            <div className="flex h-48 items-center justify-center">
                                <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                                <Calendar className="mb-2 h-8 w-8 text-stone-300" />
                                <p className="text-sm text-stone-400">No sessions yet</p>
                                <button onClick={() => setShowModal(true)} className="mt-2 text-sm font-semibold text-stone-700 underline hover:text-stone-900 dark:text-stone-300">
                                    Schedule your first session
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {Object.entries(grouped).map(([date, dateSessions]) => (
                                    <div key={date}>
                                        <h3 className="mb-3 text-sm font-semibold text-stone-500 dark:text-stone-400">{date}</h3>
                                        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
                                            {dateSessions.map((session, idx) => {
                                                // Derived status: a session past its end time auto-completes (BT-255).
                                                const endMs = new Date(session.scheduledAt).getTime() + session.duration * 60 * 1000;
                                                const isPastEnd = Date.now() >= endMs;
                                                const effectiveStatus =
                                                    session.status === "cancelled"
                                                        ? "cancelled"
                                                        : session.status === "completed" || isPastEnd
                                                        ? "completed"
                                                        : session.status;
                                                const config = statusConfig[effectiveStatus] || statusConfig.scheduled;
                                                const cohortNames = getCohortNames(session);
                                                const isExpanded = expandedId === session.id;

                                                return (
                                                    <div key={session.id} className={idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""}>
                                                        {/* Collapsed row */}
                                                        <button
                                                            type="button"
                                                            onClick={() => setExpandedId(isExpanded ? null : session.id)}
                                                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-stone-50 dark:hover:bg-stone-900"
                                                        >
                                                            <div className="flex items-center gap-4 min-w-0 flex-1">
                                                                <div className="shrink-0 text-center w-16">
                                                                    <p className="text-sm font-bold text-stone-900 dark:text-stone-100">{formatTime(session.scheduledAt)}</p>
                                                                    <p className="text-[11px] text-stone-400">{session.duration} min</p>
                                                                </div>
                                                                <div className="h-8 w-px bg-stone-200 dark:bg-stone-700" />
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-semibold text-stone-900 dark:text-stone-100 truncate">{getDisplayTitle(session)}</span>
                                                                        <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${config.class}`}>
                                                                            {config.icon}{config.label}
                                                                        </span>
                                                                    </div>
                                                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                                        {session.sessionType === "review" ? (
                                                                            session.learner && (
                                                                                <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                                                                                    Learner: {session.learner.name}
                                                                                </span>
                                                                            )
                                                                        ) : session.sessionCohorts?.length ? (
                                                                            session.sessionCohorts.map((sc) => (
                                                                                <span key={sc.id} className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                                                                                    {sc.cohort.name}
                                                                                </span>
                                                                            ))
                                                                        ) : cohortNames ? (
                                                                            <span className="text-xs text-stone-500">{cohortNames}</span>
                                                                        ) : null}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-3 shrink-0">
                                                                {session.sessionType !== "review" && (
                                                                    <div className="flex items-center gap-1 text-sm text-stone-500">
                                                                        <Users className="h-3.5 w-3.5" /><span className="text-xs">{session.attendeeCount}</span>
                                                                    </div>
                                                                )}
                                                                {session.meetingLink && canShowJoinButton(session) && (
                                                                    <a
                                                                        href={session.meetingLink}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        onClick={(e) => e.stopPropagation()}
                                                                        className="flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-purple-700"
                                                                    >
                                                                        <ExternalLink className="h-3 w-3" />Join
                                                                    </a>
                                                                )}
                                                                <ChevronDown className={`h-4 w-4 text-stone-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                                                            </div>
                                                        </button>

                                                        {/* Expanded panel */}
                                                        {isExpanded && (
                                                            <div className="border-t border-stone-100 bg-stone-50/50 px-4 py-4 dark:border-stone-800 dark:bg-stone-900/50">
                                                                <div className="space-y-3">
                                                                    {session.sessionType === "review" && session.learner && (
                                                                        <div className="text-xs text-stone-500 dark:text-stone-400">
                                                                            <span className="font-semibold text-stone-700 dark:text-stone-300">Learner:</span>{" "}
                                                                            {session.learner.name} ({session.learner.email})
                                                                        </div>
                                                                    )}

                                                                    {session.description && (
                                                                        <p className="text-sm text-stone-600 dark:text-stone-400">{session.description}</p>
                                                                    )}

                                                                    {session.meetingLink && (
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-xs font-medium text-stone-500">Meeting link:</span>
                                                                            <a href={session.meetingLink} target="_blank" rel="noopener noreferrer" className="truncate text-xs text-blue-600 hover:underline dark:text-blue-400">
                                                                                {session.meetingLink}
                                                                            </a>
                                                                            <button
                                                                                onClick={() => navigator.clipboard.writeText(session.meetingLink!)}
                                                                                className="shrink-0 rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-600 dark:hover:bg-stone-700"
                                                                                title="Copy link"
                                                                            >
                                                                                <Copy className="h-3 w-3" />
                                                                            </button>
                                                                        </div>
                                                                    )}

                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs font-medium text-stone-500">Recording:</span>
                                                                        {session.recordingUrl ? (
                                                                            <>
                                                                                <a href={session.recordingUrl} target="_blank" rel="noopener noreferrer" className="truncate text-xs text-purple-600 hover:underline dark:text-purple-400">
                                                                                    View recording
                                                                                </a>
                                                                                <span className="text-stone-300 dark:text-stone-600">·</span>
                                                                                <button onClick={() => setUploadSessionId(session.id)} className="text-xs font-medium text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200">
                                                                                    Manage
                                                                                </button>
                                                                            </>
                                                                        ) : (
                                                                            <button onClick={() => setUploadSessionId(session.id)} className="text-xs font-medium text-purple-600 hover:text-purple-700 dark:text-purple-400">
                                                                                Manage Recording
                                                                            </button>
                                                                        )}
                                                                    </div>

                                                                    {session.sessionType !== "review" && (effectiveStatus === "completed" || effectiveStatus === "in_progress") && (
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-xs font-medium text-stone-500">Attendance:</span>
                                                                            <button onClick={() => setAttendanceSessionId(session.id)} className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                                                                                View Attendance
                                                                            </button>
                                                                        </div>
                                                                    )}

                                                                    {session.sessionType !== "review" && effectiveStatus === "completed" && (
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-xs font-medium text-stone-500">Feedback:</span>
                                                                            <button onClick={() => setFeedbackSession({ id: session.id, title: session.title })} className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
                                                                                Give Feedback
                                                                            </button>
                                                                        </div>
                                                                    )}

                                                                    {/* Action buttons */}
                                                                    {session.sessionType === "review" ? (
                                                                        (effectiveStatus === "requested" || effectiveStatus === "scheduled" || effectiveStatus === "in_progress") && (
                                                                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200 dark:border-stone-700">
                                                                                {effectiveStatus === "requested" && (
                                                                                    <>
                                                                                        <button
                                                                                            onClick={() => handleStatusChange(session.id, "scheduled")}
                                                                                            className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                                                                        >
                                                                                            <CheckCircle className="h-3 w-3" />Approve
                                                                                        </button>
                                                                                        <button
                                                                                            onClick={() => {
                                                                                                const reason = prompt("Reason for rejection (shown to learner):");
                                                                                                if (reason === null) return;
                                                                                                fetch(`/api/sessions/${session.id}`, {
                                                                                                    method: "PATCH",
                                                                                                    headers: { "Content-Type": "application/json" },
                                                                                                    body: JSON.stringify({ status: "rejected", statusNote: reason }),
                                                                                                }).then(() => fetchData());
                                                                                            }}
                                                                                            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                                                                                        >
                                                                                            <XCircle className="h-3 w-3" />Reject
                                                                                        </button>
                                                                                        <button
                                                                                            onClick={() => setPostponeSession(session)}
                                                                                            className="flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-medium text-orange-700 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-400 dark:hover:bg-orange-900/20"
                                                                                        >
                                                                                            <Clock className="h-3 w-3" />Postpone
                                                                                        </button>
                                                                                    </>
                                                                                )}
                                                                                {effectiveStatus === "scheduled" && (
                                                                                    <button
                                                                                        onClick={() => handleStatusChange(session.id, "in_progress")}
                                                                                        className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                                                                    >
                                                                                        <Video className="h-3 w-3" />Start
                                                                                    </button>
                                                                                )}
                                                                                {effectiveStatus === "in_progress" && (
                                                                                    <button
                                                                                        onClick={() => handleStatusChange(session.id, "completed")}
                                                                                        className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20"
                                                                                    >
                                                                                        <CheckCircle className="h-3 w-3" />Complete
                                                                                    </button>
                                                                                )}
                                                                                {(effectiveStatus === "requested" || effectiveStatus === "scheduled") && (
                                                                                    <button
                                                                                        onClick={() => handleStatusChange(session.id, "cancelled")}
                                                                                        className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20"
                                                                                    >
                                                                                        <XCircle className="h-3 w-3" />Cancel
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                        )
                                                                    ) : (
                                                                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200 dark:border-stone-700">
                                                                            <button
                                                                                onClick={() => { setEditSession(session); setShowModal(true); }}
                                                                                className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                                                            >
                                                                                <Edit2 className="h-3 w-3" />Edit
                                                                            </button>
                                                                            {effectiveStatus === "scheduled" && (
                                                                                <button
                                                                                    onClick={() => handleStatusChange(session.id, "in_progress")}
                                                                                    className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                                                                >
                                                                                    <Video className="h-3 w-3" />Start
                                                                                </button>
                                                                            )}
                                                                            {effectiveStatus === "in_progress" && (
                                                                                <button
                                                                                    onClick={() => handleStatusChange(session.id, "completed")}
                                                                                    className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20"
                                                                                >
                                                                                    <CheckCircle className="h-3 w-3" />Complete
                                                                                </button>
                                                                            )}
                                                                            {effectiveStatus === "scheduled" && (
                                                                                <button
                                                                                    onClick={() => handleStatusChange(session.id, "cancelled")}
                                                                                    className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20"
                                                                                >
                                                                                    <XCircle className="h-3 w-3" />Cancel
                                                                                </button>
                                                                            )}
                                                                            <button
                                                                                onClick={() => handleDelete(session.id)}
                                                                                disabled={!!deleting}
                                                                                className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                                                                            >
                                                                                {deleting === session.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                                                                                Delete
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
                </>
            )}

            {/* Session Modal */}
            <SessionModal
                isOpen={showModal}
                onClose={() => { setShowModal(false); setEditSession(null); setDefaultDate(undefined); }}
                onSubmit={editSession ? handleUpdate : handleCreate}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                session={editSession as any}
                cohorts={cohortOptions}
                title={editSession ? "Edit Session" : "Schedule Session"}
                defaultDate={defaultDate}
            />

            {/* Review Session Modal */}
            <ReviewSessionModal
                isOpen={showReviewModal}
                onClose={() => { setShowReviewModal(false); setDefaultDate(undefined); }}
                onSubmit={handleCreate}
                session={null}
                defaultDate={defaultDate}
                title="Schedule Review Session"
            />

            {/* Bulk XLSX Schedule Modal */}
            <BulkSessionModal
                isOpen={showBulkModal}
                onClose={() => setShowBulkModal(false)}
                onImported={fetchData}
            />

            {/* Postpone a review session — opens with mentor's own availability calendar. */}
            {postponeSession && (
                <PostponeReviewSessionModal
                    isOpen={!!postponeSession}
                    onClose={() => setPostponeSession(null)}
                    sessionId={postponeSession.id}
                    currentScheduledAt={postponeSession.scheduledAt}
                    currentDuration={postponeSession.duration}
                    learnerName={postponeSession.learner?.name || "the learner"}
                    onSuccess={fetchData}
                />
            )}

            {/* Recording Upload Modal */}
            {uploadSessionId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setUploadSessionId(null)} />
                    <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                                Session Recording
                            </h2>
                            <button onClick={() => setUploadSessionId(null)} className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800">
                                <XCircle className="h-5 w-5" />
                            </button>
                        </div>
                        <RecordingUpload
                            sessionId={uploadSessionId}
                            existingRecordingUrl={sessions.find((s) => s.id === uploadSessionId)?.recordingUrl}
                            onUploadComplete={() => fetchData()}
                            onDelete={() => fetchData()}
                            onClose={() => setUploadSessionId(null)}
                        />
                    </div>
                </div>
            )}

            {/* Attendance Panel */}
            {attendanceSessionId && (
                <AttendancePanel
                    sessionId={attendanceSessionId}
                    onClose={() => setAttendanceSessionId(null)}
                />
            )}

            {/* Mentor session feedback */}
            {feedbackSession && (
                <MentorSessionFeedbackModal
                    sessionId={feedbackSession.id}
                    sessionTitle={feedbackSession.title}
                    onClose={() => setFeedbackSession(null)}
                    onSubmitted={() => {}}
                />
            )}

            {/* Availability Modal */}
            {showAvailabilityModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setShowAvailabilityModal(false)} />
                    <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-stone-900">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                                Set Weekly Availability
                            </h2>
                            <button onClick={() => setShowAvailabilityModal(false)} className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800">
                                <XCircle className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="py-2">
                            <MentorAvailabilityTab />
                        </div>
                    </div>
                </div>
            )}

            {/* Toast notification */}
            {toast && (
                <div className="fixed bottom-6 right-6 z-50 max-w-md animate-in slide-in-from-bottom-4">
                    <div className={`rounded-lg border p-4 shadow-lg ${
                        toast.type === "error"
                            ? "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
                            : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                    }`}>
                        <div className="flex items-start gap-3">
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <div className="flex-1 text-sm">{toast.message}</div>
                            <button onClick={() => setToast(null)} className="shrink-0 rounded p-0.5 hover:bg-black/10">
                                <XCircle className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
