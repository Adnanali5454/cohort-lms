"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
    Plus,
    Video,
    Calendar,
    Clock,
    Users,
    Filter,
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
    GripVertical,
    Download,
    FileSpreadsheet,
} from "lucide-react";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    arrayMove,
} from "@dnd-kit/sortable";
import { SortableModuleItem } from "@/app/components/admin/SortableModuleItem";
import { SessionModal } from "@/app/components/modals/SessionModal";
import { BulkSessionModal } from "@/app/components/modals/BulkSessionModal";
import { ReviewSessionModal } from "@/app/components/modals/ReviewSessionModal";
import { RecordingUpload } from "@/app/components/shared/RecordingUpload";
import { AttendancePanel } from "@/app/components/shared/AttendancePanel";
import CalendarView, { CalendarEvent } from "@/app/components/shared/CalendarView";
import { ContentViewer } from "@/app/components/learner/ContentViewer";
import { canShowJoinButton } from "@/app/lib/session-status";

// =============================================================================
// Types
// =============================================================================

interface Cohort {
    id: string;
    name: string;
    course: { id: string; title: string };
    mentor: { id: string; name: string } | null;
}

interface SessionCohort {
    id: string;
    cohort: {
        id: string;
        name: string;
        course: { id: string; title: string };
        mentor: { id: string; name: string } | null;
        _count?: { learners: number };
    };
}

interface Invitee {
    id: string;
    email: string;
    name: string | null;
}

interface RecordedSession {
    id: string;
    title: string;
    description?: string | null;
    videoUrl?: string | null;
    duration?: string | null;
    fileSize?: number | null;
    mimeType?: string | null;
    order: number;
    createdAt: string;
    cohortId: string;
    courseId: string;
    uploadedBy: { id: string; name: string; avatarUrl?: string | null };
    course: { id: string; title: string };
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
    cohortId?: string;
    cohort?: {
        id: string;
        name: string;
        course: { id: string; title: string };
        mentor: { id: string; name: string } | null;
        _count?: { learners: number };
    };
    sessionCohorts?: SessionCohort[];
    invitees?: Invitee[];
    sessionType?: string;
    isRequestedByStudent?: boolean;
    statusNote?: string | null;
    mentor?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
    learner?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
}

// =============================================================================
// Component
// =============================================================================

export default function AdminSessionsPage() {
    const [pageTab, setPageTab] = useState<"live" | "review" | "recorded">("live");

    // Live sessions state
    const [sessions, setSessions] = useState<LiveSession[]>([]);
    // Real DB-wide counts (not derived from the capped/paginated `sessions`
    // array) so the stat cards reflect ALL sessions, not just the first page.
    const [totalCount, setTotalCount] = useState<number | null>(null);
    const [statusCounts, setStatusCounts] = useState<Record<string, number> | null>(null);
    const [cohorts, setCohorts] = useState<Cohort[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [editSession, setEditSession] = useState<LiveSession | null>(null);
    const [statusFilter, setStatusFilter] = useState("");
    const [cohortFilter, setCohortFilter] = useState("");
    const [mentorFilter, setMentorFilter] = useState("");
    const [mentorsList, setMentorsList] = useState<{ id: string; name: string }[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
    const [defaultDate, setDefaultDate] = useState<string | undefined>();
    const [uploadSessionId, setUploadSessionId] = useState<string | null>(null);
    const [attendanceSessionId, setAttendanceSessionId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ type: "error" | "warning"; message: string } | null>(null);
    const [reviewStudentFilter, setReviewStudentFilter] = useState<"all" | "by_student">("all");
    const [statusOverride, setStatusOverride] = useState<{ sessionId: string; action: "approve" | "reject" | "postpone" } | null>(null);
    const [statusNote, setStatusNote] = useState("");
    const [savingOverride, setSavingOverride] = useState(false);

    // Mentor Availability schedule state
    const [selectedMentorAvailability, setSelectedMentorAvailability] = useState<Record<string, Array<{ start: string; end: string }>> | null>(null);
    const [loadingAvailability, setLoadingAvailability] = useState(false);

    // BT-256: Sessions export — date range + downloading state
    const [exportFrom, setExportFrom] = useState<string>("");
    const [exportTo, setExportTo] = useState<string>("");
    const [exporting, setExporting] = useState(false);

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
    const [savingRec, setSavingRec] = useState(false);
    const [uploadingRecFile, setUploadingRecFile] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [reorderSaving, setReorderSaving] = useState(false);
    const recFileInputRef = useRef<HTMLInputElement>(null);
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
            if (statusFilter) params.set("status", statusFilter);
            if (cohortFilter) params.set("cohortId", cohortFilter);
            if (mentorFilter) params.set("mentorId", mentorFilter);
            if (exportFrom) params.set("from", exportFrom);
            if (exportTo) {
                const endOfDay = `${exportTo}T23:59:59`;
                params.set("to", new Date(endOfDay).toISOString());
            }

            const [sessionsRes, cohortsRes, mentorsRes] = await Promise.all([
                fetch(`/api/sessions?${params}`),
                fetch("/api/cohorts?limit=200"),
                fetch("/api/admin/mentors?limit=200"),
            ]);

            if (sessionsRes.ok) {
                const data = await sessionsRes.json();
                setSessions(data.data || []);
                setTotalCount(
                    typeof data.pagination?.total === "number"
                        ? data.pagination.total
                        : null
                );
                setStatusCounts(data.statusCounts || null);
            }
            if (cohortsRes.ok) {
                const data = await cohortsRes.json();
                setCohorts(data.data || []);
            }
            if (mentorsRes.ok) {
                const data = await mentorsRes.json();
                setMentorsList(data.data || []);
            }
        } catch (error) {
            console.error("Failed to fetch sessions:", error);
        } finally {
            setLoading(false);
        }
    }, [pageTab, statusFilter, cohortFilter, mentorFilter, exportFrom, exportTo]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (pageTab === "review" && mentorFilter) {
            const fetchMentorAvailability = async () => {
                setLoadingAvailability(true);
                try {
                    const res = await fetch(`/api/admin/mentors/${mentorFilter}`);
                    if (res.ok) {
                        const json = await res.json();
                        setSelectedMentorAvailability(json.profile?.availability || null);
                    } else {
                        setSelectedMentorAvailability(null);
                    }
                } catch (error) {
                    console.error("Failed to fetch mentor availability:", error);
                    setSelectedMentorAvailability(null);
                } finally {
                    setLoadingAvailability(false);
                }
            };
            fetchMentorAvailability();
        } else {
            setSelectedMentorAvailability(null);
        }
    }, [pageTab, mentorFilter]);

    // Handlers throw on error so the SessionModal keeps itself open and the
    // user can fix the issue (e.g. duplicate, invalid cohort) without losing
    // form state. They surface the failure via the page-level toast first.
    const showErrorToast = (message: string) => {
        setToast({ type: "error", message });
        setTimeout(() => setToast(null), 6000);
    };

    const handleCreateSession = async (data: Record<string, unknown>) => {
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
        if (result.warning) {
            setToast({ type: "warning", message: result.warning });
            setTimeout(() => setToast(null), 8000);
        }
        fetchData();
    };

    const handleUpdateSession = async (data: Record<string, unknown>) => {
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
        // LMS time always saves; external Google/Zoom/Zoho update may fail
        // and we just tell the admin to fix the external meeting manually.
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
        if (!confirm("Are you sure you want to delete this session?")) return;
        setDeleting(id);
        try {
            const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
            if (res.ok) {
                fetchData();
            }
        } catch (error) {
            console.error("Failed to delete session:", error);
        } finally {
            setDeleting(null);
            setExpandedId(null);
        }
    };

    const handleStatusChange = async (id: string, status: string, note?: string) => {
        try {
            await fetch(`/api/sessions/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status, ...(note ? { statusNote: note } : {}) }),
            });
            fetchData();
        } catch (error) {
            console.error("Failed to update status:", error);
        }
        setExpandedId(null);
    };

    const handleStatusOverrideSubmit = async () => {
        if (!statusOverride) return;
        setSavingOverride(true);
        const { sessionId, action } = statusOverride;
        const newStatus = action === "approve" ? "scheduled" : action === "reject" ? "rejected" : "postponed";
        await handleStatusChange(sessionId, newStatus, statusNote.trim() || undefined);
        setStatusOverride(null);
        setStatusNote("");
        setSavingOverride(false);
    };

    // BT-256: Download sessions report CSV, optionally filtered by date range.
    const handleExportSessions = async () => {
        setExporting(true);
        try {
            const params = new URLSearchParams();
            if (exportFrom) params.set("from", exportFrom);
            if (exportTo) {
                // Treat the picker's date as end-of-day so the chosen day is included.
                const endOfDay = `${exportTo}T23:59:59`;
                params.set("to", new Date(endOfDay).toISOString());
            }
            if (mentorFilter) params.set("mentorId", mentorFilter);
            const qs = params.toString();
            const res = await fetch(`/api/admin/sessions/export${qs ? `?${qs}` : ""}`);
            if (!res.ok) {
                setToast({ type: "error", message: "Failed to export sessions report." });
                setTimeout(() => setToast(null), 5000);
                return;
            }
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            const stamp = new Date().toISOString().slice(0, 10);
            a.download = `sessions-report-${stamp}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Export failed:", err);
            setToast({ type: "error", message: "Export failed. Please try again." });
            setTimeout(() => setToast(null), 5000);
        } finally {
            setExporting(false);
        }
    };

    const handleRecordingDownload = async (recording: RecordedSession) => {
        try {
            const res = await fetch(`/api/admin/recorded-sessions/${recording.id}/recording/download`);
            if (!res.ok) {
                setToast({ type: "error", message: "Failed to prepare recording download." });
                setTimeout(() => setToast(null), 5000);
                return;
            }

            const data = await res.json() as { downloadUrl?: string };
            if (!data.downloadUrl) {
                setToast({ type: "error", message: "Recording download URL is unavailable." });
                setTimeout(() => setToast(null), 5000);
                return;
            }

            const a = document.createElement("a");
            a.href = data.downloadUrl;
            a.download = "";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (err) {
            console.error("Recording download failed:", err);
            setToast({ type: "error", message: "Recording download failed. Please try again." });
            setTimeout(() => setToast(null), 5000);
        }
    };

    function formatDate(dateStr: string) {
        const d = new Date(dateStr);
        return d.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    function formatTime(dateStr: string) {
        return new Date(dateStr).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    }

    // Helper to get cohort names for a session
    function getSessionCohortNames(session: LiveSession): string {
        if (session.sessionCohorts?.length) {
            return session.sessionCohorts.map((sc) => sc.cohort.name).join(", ");
        }
        return session.cohort?.name || "";
    }

    function getSessionCourseName(session: LiveSession): string {
        if (session.sessionCohorts?.length) {
            return session.sessionCohorts[0]?.cohort?.course?.title || "";
        }
        return session.cohort?.course?.title || "";
    }

    function getSessionMentorName(session: LiveSession): string | null {
        if (session.sessionCohorts?.length) {
            return session.sessionCohorts[0]?.cohort?.mentor?.name || null;
        }
        return session.cohort?.mentor?.name || null;
    }

    // For review sessions the DB title is a neutral placeholder ("Review
    // session"). Admin sees both sides, so we surface both names: e.g.
    // "Review session: Rahul Mehta · Priya Sharma". Cohort sessions keep
    // their stored title as-is.
    function getDisplayTitle(s: LiveSession): string {
        if (s.sessionType === "review") {
            const m = s.mentor?.name || "mentor";
            const l = s.learner?.name || "learner";
            return `Review session: ${m} · ${l}`;
        }
        return s.title;
    }

    const statusConfig: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
        scheduled: {
            label: "Scheduled",
            class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
            icon: <Clock className="h-3 w-3" />,
        },
        in_progress: {
            label: "In Progress",
            class: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
            icon: <Video className="h-3 w-3" />,
        },
        completed: {
            label: "Completed",
            class: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
            icon: <CheckCircle className="h-3 w-3" />,
        },
        cancelled: {
            label: "Cancelled",
            class: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
            icon: <XCircle className="h-3 w-3" />,
        },
        requested: {
            label: "Requested",
            class: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
            icon: <Clock className="h-3 w-3" />,
        },
        rejected: {
            label: "Rejected",
            class: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
            icon: <XCircle className="h-3 w-3" />,
        },
        postponed: {
            label: "Postponed",
            class: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
            icon: <Clock className="h-3 w-3" />,
        },
    };

    // Filter sessions by search query and review filter
    const filteredSessions = sessions.filter((s) => {
        if (pageTab === "review" && reviewStudentFilter === "by_student" && !s.isRequestedByStudent) {
            return false;
        }
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        const matchesTitle = s.title.toLowerCase().includes(query);
        if (s.sessionType === "review") {
            const matchesMentor = s.mentor?.name?.toLowerCase().includes(query) || false;
            const matchesLearner = s.learner?.name?.toLowerCase().includes(query) || false;
            return matchesTitle || matchesMentor || matchesLearner;
        }
        return (
            matchesTitle ||
            getSessionCohortNames(s).toLowerCase().includes(query) ||
            getSessionCourseName(s).toLowerCase().includes(query)
        );
    });

    // Group sessions by date for list view
    const grouped = filteredSessions.reduce<Record<string, LiveSession[]>>((acc, session) => {
        const dateKey = formatDate(session.scheduledAt);
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(session);
        return acc;
    }, {});

    // Convert sessions to calendar events
    const calendarEvents: CalendarEvent[] = filteredSessions.map((s) => {
        if (s.sessionType === "review") {
            return {
                id: s.id,
                title: getDisplayTitle(s),
                type: "session" as const,
                date: s.scheduledAt,
                time: s.scheduledAt,
                duration: s.duration,
                cohortName: s.mentor ? `Mentor: ${s.mentor.name}` : "",
                courseName: s.learner ? `Learner: ${s.learner.name}` : "",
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
            cohortName: getSessionCohortNames(s),
            courseName: getSessionCourseName(s),
            meetingLink: s.meetingLink,
            status: s.status,
        };
    });

    const handleCalendarDateClick = (date: Date) => {
        setDefaultDate(date.toISOString());
        setEditSession(null);
        if (pageTab === "review") {
            setShowReviewModal(true);
        } else {
            setShowModal(true);
        }
    };

    const handleCalendarEventClick = (event: CalendarEvent) => {
        const session = sessions.find((s) => s.id === event.id);
        if (session) {
            setEditSession(session);
            if (session.sessionType === "review") {
                setShowReviewModal(true);
            } else {
                setShowModal(true);
            }
        }
    };

    const fetchRecordings = useCallback(async (cohortId?: string) => {
        if (!cohortId && !recCohortFilter) { setRecordings([]); return; }
        const cid = cohortId ?? recCohortFilter;
        setRecordingsLoading(true);
        try {
            const res = await fetch(`/api/admin/cohorts/${cid}/recorded-sessions`);
            if (res.ok) {
                const data = await res.json();
                // successResponse returns data directly (no wrapper)
                setRecordings(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error("Failed to fetch recordings:", err);
        } finally {
            setRecordingsLoading(false);
        }
    }, [recCohortFilter]);

    useEffect(() => {
        if (pageTab === "recorded" && recCohortFilter) {
            fetchRecordings();
        }
    }, [pageTab, recCohortFilter, fetchRecordings]);

    const resetRecForm = () => {
        setRecForm({ title: "", description: "", cohortIds: [], videoUrl: "" });
        setRecFile(null);
        setRecFileError(null);
        setUploadProgress(0);
        setRecCohortSearch("");
        setShowRecCohortDropdown(false);
    };

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const sorted = [...recordings].sort((a, b) => a.order - b.order);
        const oldIndex = sorted.findIndex((r) => r.id === active.id);
        const newIndex = sorted.findIndex((r) => r.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const reordered = arrayMove(sorted, oldIndex, newIndex).map((r, i) => ({ ...r, order: i + 1 }));

        // Optimistic update
        setRecordings(reordered);

        setReorderSaving(true);
        try {
            const res = await fetch("/api/admin/recorded-sessions/reorder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    cohortId: recCohortFilter,
                    recordingIds: reordered.map((r) => r.id),
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Failed to save order");
            }
        } catch (err) {
            console.error("Reorder failed:", err);
            // Revert to server state on failure
            fetchRecordings();
        } finally {
            setReorderSaving(false);
        }
    };

    const handleRecFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setRecFileError(null);
        const allowed = ["video/mp4", "video/webm", "video/quicktime"];
        if (!allowed.includes(file.type)) {
            setRecFileError("Invalid file type. Please upload MP4, WebM, or MOV.");
            return;
        }
        if (file.size > 3 * 1024 * 1024 * 1024) {
            setRecFileError("File too large. Maximum size is 3GB.");
            return;
        }
        setRecFile(file);
    };

    const handleSaveRecording = async () => {
        if (!recForm.title.trim() || (!editRecording && recForm.cohortIds.length === 0)) return;
        setSavingRec(true);
        try {
            if (editRecording) {
                const res = await fetch(`/api/admin/recorded-sessions/${editRecording.id}`, {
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

                // Step 1: Create one recording per selected cohort (single API call, returns array when multi)
                const res = await fetch(`/api/admin/cohorts/${filterCohort}/recorded-sessions`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: recForm.title,
                        description: recForm.description,
                        cohortIds,
                    }),
                });
                if (!res.ok) return;
                const created = await res.json();
                // API returns single object for one cohort, array for multi
                const createdList: RecordedSession[] = Array.isArray(created) ? created : [created];
                const allRecordingIds = createdList.map((r) => r.id);
                const uploadAnchorId = allRecordingIds[0];

                setRecCohortFilter(filterCohort);
                setShowAddRecModal(false);
                resetRecForm();

                // Step 2a: Upload file if one was selected (presigned S3 flow)
                if (fileToUpload) {
                    setUploadingRecFile(true);
                    setUploadProgress(0);
                    // Fire-and-forget: modal is already closed, progress shown via banner
                    ;(async () => {
                        try {
                            // 1. Get presigned PUT URL (any sibling recording works — we'll PATCH them all with the same URL)
                            const presignRes = await fetch(
                                `/api/admin/recorded-sessions/${uploadAnchorId}/recording/presign?fileName=${encodeURIComponent(fileToUpload.name)}&contentType=${encodeURIComponent(fileToUpload.type)}`
                            );
                            if (!presignRes.ok) throw new Error("Failed to get upload URL");
                            const { uploadUrl, finalUrl } = await presignRes.json() as { uploadUrl: string; finalUrl: string };

                            // 2. PUT file bytes directly to S3 with progress tracking (one upload, shared by all sibling recordings)
                            await new Promise<void>((resolve, reject) => {
                                const xhr = new XMLHttpRequest();
                                xhr.upload.addEventListener("progress", (e) => {
                                    if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
                                });
                                xhr.addEventListener("load", () => {
                                    xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`S3 upload failed (${xhr.status})`));
                                });
                                xhr.addEventListener("error", () => reject(new Error("Network error")));
                                xhr.open("PUT", uploadUrl);
                                xhr.setRequestHeader("Content-Type", fileToUpload.type);
                                xhr.send(fileToUpload);
                            });

                            // 3. Save the final URL to all sibling recordings in parallel
                            await Promise.all(
                                allRecordingIds.map((rid) =>
                                    fetch(`/api/admin/recorded-sessions/${rid}/recording`, {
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
                // Step 2b: Save URL if one was entered
                } else if (videoUrl) {
                    await Promise.all(
                        allRecordingIds.map((rid) =>
                            fetch(`/api/admin/recorded-sessions/${rid}/recording`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ recordingUrl: videoUrl }),
                            })
                        )
                    );
                    fetchRecordings(filterCohort);
                }
                // else: no file/URL — list already refreshed by setRecCohortFilter effect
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
            const res = await fetch(`/api/admin/recorded-sessions/${id}`, { method: "DELETE" });
            if (res.ok) setRecordings((prev) => prev.filter((r) => r.id !== id));
        } catch (err) {
            console.error("Failed to delete recording:", err);
        } finally {
            setDeletingRec(null);
        }
    };

    const cohortOptions = cohorts.map((c) => ({ id: c.id, name: c.name }));

    const filteredRecordings = recordings.filter(
        (r) =>
            !recSearchQuery ||
            r.title.toLowerCase().includes(recSearchQuery.toLowerCase()) ||
            (r.course?.title ?? '').toLowerCase().includes(recSearchQuery.toLowerCase())
    );

    function formatSlotTime(timeStr: string) {
        const [hours, minutes] = timeStr.split(":");
        const hr = parseInt(hours, 10);
        const ampm = hr >= 12 ? "PM" : "AM";
        const formattedHr = hr % 12 === 0 ? 12 : hr % 12;
        return `${String(formattedHr).padStart(2, "0")}:${minutes} ${ampm}`;
    }

    const renderSidebarExtra = (date: Date) => {
        if (pageTab !== "review" || !mentorFilter) return null;

        const selectedMentor = mentorsList.find((m) => m.id === mentorFilter);
        if (!selectedMentor) return null;

        if (loadingAvailability) {
            return (
                <div className="flex items-center gap-2 py-4 text-xs text-stone-500">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Loading availability...</span>
                </div>
            );
        }

        const dayOfWeek = date.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
        const slots = selectedMentorAvailability?.[dayOfWeek] || [];

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        Mentor Availability
                    </h4>
                    <span className="text-[11px] font-medium text-stone-400">
                        {date.toLocaleDateString("en-IN", { weekday: "short" })}
                    </span>
                </div>
                {slots.length === 0 ? (
                    <div className="rounded-lg bg-stone-50 p-3 text-center text-xs text-stone-400 dark:bg-stone-900/50">
                        No availability set for {date.toLocaleDateString("en-IN", { weekday: "long" })}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-2">
                        {slots.map((slot, index) => (
                            <div
                                key={index}
                                className="flex items-center gap-2 rounded-lg border border-purple-100 bg-purple-50/30 p-2.5 dark:border-purple-900/30 dark:bg-purple-900/10"
                            >
                                <Clock className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                                <span className="text-xs font-semibold text-purple-950 dark:text-purple-300">
                                    {formatSlotTime(slot.start)} - {formatSlotTime(slot.end)}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                        Sessions
                    </h1>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                        Schedule and manage live sessions across all cohorts
                    </p>
                </div>
                <div className="flex flex-wrap items-center justify-start lg:justify-end gap-3">
                    {/* BT-256: Date filter + Export Report (admin-only) */}
                    <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs dark:border-stone-700 dark:bg-stone-900">
                        <span className="text-stone-500">From</span>
                        <input
                            type="date"
                            value={exportFrom}
                            onChange={(e) => setExportFrom(e.target.value)}
                            aria-label="Export from date"
                            className="bg-transparent text-stone-700 outline-none dark:text-stone-200"
                        />
                        <span className="text-stone-500">To</span>
                        <input
                            type="date"
                            value={exportTo}
                            onChange={(e) => setExportTo(e.target.value)}
                            aria-label="Export to date"
                            className="bg-transparent text-stone-700 outline-none dark:text-stone-200"
                        />
                    </div>
                    <button
                        onClick={handleExportSessions}
                        disabled={exporting}
                        className="flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
                        aria-label="Export sessions report"
                    >
                        {exporting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Download className="h-4 w-4" />
                        )}
                        {exporting ? "Exporting..." : "Export Report"}
                    </button>
                    {/* View Mode Toggle */}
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
                    {pageTab !== "review" && (
                        <button
                            onClick={() => setShowBulkModal(true)}
                            className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
                        >
                            <FileSpreadsheet className="h-4 w-4" />
                            Bulk schedule
                        </button>
                    )}
                    <button
                        onClick={() => {
                            setEditSession(null);
                            setDefaultDate(undefined);
                            setShowModal(true);
                        }}
                        className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                    >
                        <Plus className="h-4 w-4" />
                        Schedule Session
                    </button>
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

                    {/* File upload in-progress banner */}
                    {uploadingRecFile && (
                        <div className="rounded-lg border border-purple-200 bg-purple-50 p-3 dark:border-purple-800 dark:bg-purple-900/20">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium text-purple-800 dark:text-purple-300">Uploading video...</span>
                                <span className="text-sm font-medium text-purple-800 dark:text-purple-300">{uploadProgress}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-purple-200 dark:bg-purple-800">
                                <div className="h-2 rounded-full bg-purple-600 transition-all" style={{ width: `${uploadProgress}%` }} />
                            </div>
                        </div>
                    )}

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
                            {recSearchQuery ? (
                                <p className="text-sm text-stone-400">No recordings match your search</p>
                            ) : (
                                <>
                                    <p className="text-sm text-stone-400">No recordings yet for this cohort</p>
                                    <button
                                        onClick={() => { resetRecForm(); setEditRecording(null); setShowAddRecModal(true); }}
                                        className="mt-2 text-sm font-semibold text-stone-700 underline hover:text-stone-900 dark:text-stone-300"
                                    >
                                        Add first recording
                                    </button>
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
                            {reorderSaving && (
                                <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-2 text-xs text-stone-400 dark:border-stone-800">
                                    <Loader2 className="h-3 w-3 animate-spin" />Saving order...
                                </div>
                            )}
                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                                <SortableContext items={filteredRecordings.map((r) => r.id)} strategy={verticalListSortingStrategy}>
                                    {filteredRecordings.map((rec, idx) => (
                                        <SortableModuleItem key={rec.id} id={rec.id}>
                                            {(dragHandle) => (
                                                <div className={idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""}>
                                                    <div className="flex items-center gap-3 px-4 py-3">
                                                        {dragHandle}
                                                        <span className="w-6 shrink-0 text-center text-xs font-medium text-stone-400">{idx + 1}</span>
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                                                            <Film className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">{rec.title}</p>
                                                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                                                                <span>{rec.course.title}</span>
                                                                {rec.duration && <><span className="text-stone-300 dark:text-stone-600">·</span><span>{rec.duration}</span></>}
                                                                <span className="text-stone-300 dark:text-stone-600">·</span>
                                                                <span>{rec.uploadedBy.name}</span>
                                                                {rec.videoUrl ? (
                                                                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">Video attached</span>
                                                                ) : (
                                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">No video</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            {rec.videoUrl && (
                                                                <>
                                                                    <button
                                                                        onClick={() => setViewingRecording(rec)}
                                                                        className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700"
                                                                    >
                                                                        <Play className="h-3 w-3" />Play
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleRecordingDownload(rec)}
                                                                        className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                                                    >
                                                                        <Download className="h-3 w-3" />Download
                                                                    </button>
                                                                </>
                                                            )}
                                                            <button
                                                                onClick={() => setUploadRecId(rec.id)}
                                                                className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                                            >
                                                                <Upload className="h-3 w-3" />{rec.videoUrl ? "Replace Video" : "Upload Video"}
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    setRecForm({ title: rec.title, description: rec.description || "", cohortIds: [rec.cohortId], videoUrl: "" });
                                                                    setRecFile(null); setRecFileError(null);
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
                                            )}
                                        </SortableModuleItem>
                                    ))}
                                </SortableContext>
                            </DndContext>
                        </div>
                    )}

                    {/* Add/Edit Recording Modal — single step */}
                    {showAddRecModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                            <div className="absolute inset-0 bg-black/50" onClick={() => { setShowAddRecModal(false); setEditRecording(null); resetRecForm(); }} />
                            <div className="relative w-full max-w-lg rounded-xl bg-white shadow-xl dark:bg-stone-900 overflow-y-auto max-h-[90vh]">
                                <div className="p-6">
                                    <h2 className="mb-5 text-lg font-semibold text-stone-900 dark:text-stone-100">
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

                                        {/* Video section — only for new recordings */}
                                        {!editRecording && (
                                            <div>
                                                <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-stone-300">Video (optional — can upload later)</label>

                                                {/* File drop zone */}
                                                <button
                                                    type="button"
                                                    onClick={() => recFileInputRef.current?.click()}
                                                    className={`flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-5 text-center transition-colors ${recFile
                                                        ? "border-purple-400 bg-purple-50/50 dark:border-purple-600 dark:bg-purple-900/10"
                                                        : "border-stone-300 hover:border-purple-400 hover:bg-purple-50/50 dark:border-stone-600 dark:hover:border-purple-600 dark:hover:bg-purple-900/10"
                                                    }`}
                                                >
                                                    {recFile ? (
                                                        <>
                                                            <Film className="h-8 w-8 text-purple-500" />
                                                            <p className="text-sm font-medium text-purple-700 dark:text-purple-300">{recFile.name}</p>
                                                            <p className="text-xs text-stone-400">{(recFile.size / (1024 * 1024)).toFixed(1)} MB — click to change</p>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Upload className="h-8 w-8 text-stone-400" />
                                                            <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Click to select video from your computer</p>
                                                            <p className="text-xs text-stone-400">MP4, WebM, or MOV up to 3GB</p>
                                                        </>
                                                    )}
                                                </button>
                                                <input
                                                    ref={recFileInputRef}
                                                    type="file"
                                                    accept="video/mp4,video/webm,video/quicktime"
                                                    onChange={handleRecFileSelect}
                                                    className="hidden"
                                                />
                                                {recFileError && (
                                                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{recFileError}</p>
                                                )}

                                                {/* Or URL */}
                                                {!recFile && (
                                                    <div className="mt-3">
                                                        <p className="mb-1 text-center text-xs text-stone-400">— or attach an external link —</p>
                                                        <input
                                                            type="url"
                                                            value={recForm.videoUrl}
                                                            onChange={(e) => setRecForm((f) => ({ ...f, videoUrl: e.target.value }))}
                                                            placeholder="https://youtube.com/watch?v=..."
                                                            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                                                        />
                                                    </div>
                                                )}
                                            </div>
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
                                            disabled={savingRec || !recForm.title.trim() || (!editRecording && recForm.cohortIds.length === 0) || !!recFileError}
                                            className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
                                        >
                                            {savingRec && <Loader2 className="h-4 w-4 animate-spin" />}
                                            {editRecording ? "Save Changes" : recFile ? "Upload & Save" : "Save"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Manage video for existing recording */}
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
                                    recordingApiBase={`/api/admin/recorded-sessions/${uploadRecId}/recording`}
                                    presignApiBase={`/api/admin/recorded-sessions/${uploadRecId}/recording/presign`}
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
                <div className="flex flex-wrap items-center gap-2">
                    <Filter className="h-4 w-4 text-stone-400" />
                    {pageTab !== "review" && (
                        <select
                            value={cohortFilter}
                            onChange={(e) => setCohortFilter(e.target.value)}
                            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                        >
                            <option value="">All Cohorts</option>
                            {cohorts.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    )}
                    <select
                        value={mentorFilter}
                        onChange={(e) => setMentorFilter(e.target.value)}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                    >
                        <option value="">All Mentors</option>
                        {mentorsList.map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                    >
                        <option value="">All Statuses</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                        {pageTab === "review" && (
                            <>
                                <option value="requested">Requested</option>
                                <option value="rejected">Rejected</option>
                                <option value="postponed">Postponed</option>
                            </>
                        )}
                    </select>
                    {pageTab === "review" && (
                        <button
                            onClick={() => {
                                setEditSession(null);
                                setDefaultDate(undefined);
                                setShowReviewModal(true);
                            }}
                            className="flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                        >
                            <Plus className="h-4 w-4" />
                            Schedule Review Session
                        </button>
                    )}
                </div>
            </div>

            {/* Review Sessions filter chips */}
            {pageTab === "review" && (
                <div className="flex items-center gap-2">
                    {(["all", "by_student"] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setReviewStudentFilter(f)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                reviewStudentFilter === f
                                    ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                                    : "border border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                            }`}
                        >
                            {f === "all" ? "All" : "Requested by student"}
                        </button>
                    ))}
                </div>
            )}

            {/* Stats — counts use derived status (past-end sessions count as Completed). BT-255 */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {(() => {
                    const isPast = (s: LiveSession) =>
                        Date.now() >= new Date(s.scheduledAt).getTime() + s.duration * 60 * 1000;
                    const derived = (s: LiveSession) =>
                        s.status === "cancelled"
                            ? "cancelled"
                            : s.status === "completed" || isPast(s)
                            ? "completed"
                            : s.status;
                    // Prefer real DB-wide counts from the API; fall back to
                    // deriving from the (capped) fetched array while they load.
                    const sc = statusCounts;
                    const totalVal = totalCount ?? sessions.length;
                    const scheduledVal = sc
                        ? sc.scheduled ?? 0
                        : sessions.filter((s) => derived(s) === "scheduled").length;
                    const completedVal = sc
                        ? sc.completed ?? 0
                        : sessions.filter((s) => derived(s) === "completed").length;
                    const inProgressVal = sc
                        ? sc.in_progress ?? 0
                        : sessions.filter((s) => derived(s) === "in_progress").length;
                    return [
                        {
                            label: "Total Sessions",
                            value: totalVal,
                            icon: <Calendar className="h-5 w-5 text-stone-400" />,
                        },
                        {
                            label: "Scheduled",
                            value: scheduledVal,
                            icon: <Clock className="h-5 w-5 text-blue-500" />,
                        },
                        {
                            label: "Completed",
                            value: completedVal,
                            icon: <CheckCircle className="h-5 w-5 text-green-500" />,
                        },
                        {
                            label: "In Progress",
                            value: inProgressVal,
                            icon: <Video className="h-5 w-5 text-purple-500" />,
                        },
                    ];
                })().map((stat) => (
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

            {/* ── CALENDAR VIEW ── */}
            {viewMode === "calendar" ? (
                <CalendarView
                    events={calendarEvents}
                    onEventClick={handleCalendarEventClick}
                    onDateClick={handleCalendarDateClick}
                    loading={loading}
                    renderSidebarExtra={renderSidebarExtra}
                    renderEventActions={(event) => {
                        const session = sessions.find((s) => s.id === event.id);
                        if (!session) return null;
                        const status = session.status;
                        // Review-session lifecycle actions (mirror the list view).
                        if (session.sessionType === "review") {
                            if (status === "requested") {
                                return (
                                    <>
                                        <button
                                            onClick={() => setStatusOverride({ sessionId: session.id, action: "approve" })}
                                            className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                        >
                                            <CheckCircle className="h-3 w-3" />Approve
                                        </button>
                                        <button
                                            onClick={() => setStatusOverride({ sessionId: session.id, action: "reject" })}
                                            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                                        >
                                            <XCircle className="h-3 w-3" />Reject
                                        </button>
                                        <button
                                            onClick={() => setStatusOverride({ sessionId: session.id, action: "postpone" })}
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
                                            onClick={() => setStatusOverride({ sessionId: session.id, action: "postpone" })}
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
                        }
                        // Cohort session: simpler Start / Complete / Cancel set.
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
                    ) : filteredSessions.length === 0 ? (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Calendar className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">No sessions found</p>
                            <button
                                onClick={() => setShowModal(true)}
                                className="mt-2 text-sm font-semibold text-stone-700 underline hover:text-stone-900 dark:text-stone-300"
                            >
                                Schedule your first session
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {Object.entries(grouped).map(([date, dateSessions]) => (
                                <div key={date}>
                                    <h3 className="mb-3 text-sm font-semibold text-stone-500 dark:text-stone-400">
                                        {date}
                                    </h3>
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
                                            const cohortNames = getSessionCohortNames(session);
                                            const courseName = getSessionCourseName(session);
                                            const mentorName = getSessionMentorName(session);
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
                                                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                                                                    {session.sessionType === "review" ? (
                                                                        <>
                                                                            {session.mentor && (
                                                                                <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                                                                                    Mentor: {session.mentor.name}
                                                                                </span>
                                                                            )}
                                                                            {session.learner && (
                                                                                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                                                    Learner: {session.learner.name}
                                                                                </span>
                                                                            )}
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            {session.sessionCohorts?.length ? (
                                                                                session.sessionCohorts.map((sc) => (
                                                                                    <span key={sc.id} className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                                                                                        {sc.cohort.name}
                                                                                    </span>
                                                                                ))
                                                                            ) : cohortNames ? (
                                                                                <span>{cohortNames}</span>
                                                                            ) : null}
                                                                            {courseName && (
                                                                                <>
                                                                                    <span className="text-stone-300 dark:text-stone-600">·</span>
                                                                                    <span>{courseName}</span>
                                                                                </>
                                                                            )}
                                                                            {mentorName && (
                                                                                <>
                                                                                    <span className="text-stone-300 dark:text-stone-600">·</span>
                                                                                    <span>{mentorName}</span>
                                                                                </>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3 shrink-0">
                                                            {/* Attendance count — shows X/Y, click opens panel */}
                                                            {session.sessionType !== "review" && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setAttendanceSessionId(session.id);
                                                                    }}
                                                                    title="View attendance"
                                                                    className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-300"
                                                                >
                                                                    <Users className="h-3.5 w-3.5" />
                                                                    <span>
                                                                        {session.attendeeCount}
                                                                        {" / "}
                                                                        {session.sessionCohorts?.length
                                                                            ? session.sessionCohorts.reduce((sum, sc) => sum + (sc.cohort._count?.learners ?? 0), 0)
                                                                            : (session.cohort?._count?.learners ?? 0)}
                                                                    </span>
                                                                </button>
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
                                                                {session.description && (
                                                                    <p className="text-sm text-stone-600 dark:text-stone-400">{session.description}</p>
                                                                )}

                                                                {session.sessionType === "review" ? (
                                                                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                                                                        {session.mentor && (
                                                                            <div>
                                                                                <span className="font-medium text-stone-500">Mentor:</span>{" "}
                                                                                <span className="text-stone-700 dark:text-stone-300">{session.mentor.name} ({session.mentor.email})</span>
                                                                            </div>
                                                                        )}
                                                                        {session.learner && (
                                                                            <div>
                                                                                <span className="font-medium text-stone-500">Learner:</span>{" "}
                                                                                <span className="text-stone-700 dark:text-stone-300">{session.learner.name} ({session.learner.email})</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                                                                        {mentorName && (
                                                                            <div>
                                                                                <span className="font-medium text-stone-500">Mentor:</span>{" "}
                                                                                <span className="text-stone-700 dark:text-stone-300">{mentorName}</span>
                                                                            </div>
                                                                        )}
                                                                        {courseName && (
                                                                            <div>
                                                                                <span className="font-medium text-stone-500">Course:</span>{" "}
                                                                                <span className="text-stone-700 dark:text-stone-300">{courseName}</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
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

                                                                {(effectiveStatus === "completed" || effectiveStatus === "in_progress") && session.sessionType !== "review" && (
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs font-medium text-stone-500">Attendance:</span>
                                                                        <button onClick={() => setAttendanceSessionId(session.id)} className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                                                                            View Attendance
                                                                        </button>
                                                                    </div>
                                                                )}

                                                                {/* Action buttons */}
                                                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200 dark:border-stone-700">
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditSession(session);
                                                                            setDefaultDate(undefined);
                                                                            if (session.sessionType === "review") {
                                                                                setShowReviewModal(true);
                                                                            } else {
                                                                                setShowModal(true);
                                                                            }
                                                                        }}
                                                                        className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                                                    >
                                                                        <Edit2 className="h-3 w-3" />Edit
                                                                    </button>

                                                                    {/* Override actions for requested sessions */}
                                                                    {effectiveStatus === "requested" && (
                                                                        <>
                                                                            <button
                                                                                onClick={() => setStatusOverride({ sessionId: session.id, action: "approve" })}
                                                                                className="flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-900/20"
                                                                            >
                                                                                <CheckCircle className="h-3 w-3" />Approve
                                                                            </button>
                                                                            <button
                                                                                onClick={() => setStatusOverride({ sessionId: session.id, action: "reject" })}
                                                                                className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                                                                            >
                                                                                <XCircle className="h-3 w-3" />Reject
                                                                            </button>
                                                                            <button
                                                                                onClick={() => setStatusOverride({ sessionId: session.id, action: "postpone" })}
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
                onClose={() => {
                    setShowModal(false);
                    setEditSession(null);
                    setDefaultDate(undefined);
                }}
                onSubmit={editSession ? handleUpdateSession : handleCreateSession}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                session={editSession as any}
                cohorts={cohortOptions}
                title={editSession ? "Edit Session" : "Schedule Session"}
                defaultDate={defaultDate}
            />

            {/* Bulk XLSX Schedule Modal */}
            <BulkSessionModal
                isOpen={showBulkModal}
                onClose={() => setShowBulkModal(false)}
                onImported={fetchData}
            />

            {/* Review Session Modal */}
            <ReviewSessionModal
                isOpen={showReviewModal}
                onClose={() => {
                    setShowReviewModal(false);
                    setEditSession(null);
                    setDefaultDate(undefined);
                }}
                onSubmit={editSession ? handleUpdateSession : handleCreateSession}
                session={editSession}
                title={editSession ? "Edit Review Session" : "Schedule Review Session"}
                defaultDate={defaultDate}
            />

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
            {/* Status Override Modal */}
            {statusOverride && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50" onClick={() => !savingOverride && setStatusOverride(null)} />
                    <div className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-stone-900">
                        <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100 capitalize">
                            {statusOverride.action} Session
                        </h2>
                        <div className="mb-6 space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                                    Note (Optional)
                                </label>
                                <textarea
                                    value={statusNote}
                                    onChange={(e) => setStatusNote(e.target.value)}
                                    rows={3}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                                    placeholder={`Add a note for why it was ${statusOverride.action}d...`}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setStatusOverride(null)}
                                disabled={savingOverride}
                                className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-50 dark:text-stone-300 dark:hover:bg-stone-800"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleStatusOverrideSubmit}
                                disabled={savingOverride}
                                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                                    statusOverride.action === "approve"
                                        ? "bg-green-600 hover:bg-green-700"
                                        : statusOverride.action === "reject"
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-orange-600 hover:bg-orange-700"
                                }`}
                            >
                                {savingOverride && <Loader2 className="h-4 w-4 animate-spin" />}
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
