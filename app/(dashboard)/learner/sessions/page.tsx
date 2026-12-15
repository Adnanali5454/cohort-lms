"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import {
    Video,
    Film,
    Calendar,
    Clock,
    Search,
    CheckCircle,
    Play,
    ChevronDown,
    Star,
    Users,
    Plus,
} from "lucide-react";
import { ContentViewer } from "@/app/components/learner/ContentViewer";
import { SessionFeedbackModal } from "@/app/components/learner/SessionFeedbackModal";
import { JoinButton } from "@/app/components/learner/JoinButton";
import { RequestReviewSessionModal } from "@/app/components/modals";
import { canShowJoinButton, getHighlightSessionId } from "@/app/lib/session-status";

// =============================================================================
// Types
// =============================================================================

interface Cohort {
    id: string;
    name: string;
    course: { id: string; title: string };
    status: string;
    mentor?: {
        id: string;
        name: string;
        email: string;
        avatarUrl?: string | null;
        mentorProfile?: { availabilityJson: any } | null;
    } | null;
}

interface SessionCohort {
    cohort: {
        id: string;
        name: string;
        course: { id: string; title: string };
    };
}

interface LiveSession {
    id: string;
    title: string;
    description?: string | null;
    scheduledAt: string;
    duration: number;
    status: string;
    statusNote?: string | null;
    meetingLink: string | null;
    recordingUrl?: string | null;
    cohort?: {
        id: string;
        name: string;
        course: { id: string; title: string };
    } | null;
    sessionCohorts?: SessionCohort[];
    sessionType?: string;
    mentor?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
    learner?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
}

interface RecordedSession {
    id: string;
    title: string;
    description?: string | null;
    videoUrl?: string | null;
    duration?: string | null;
    createdAt: string;
    uploadedBy: { id: string; name: string };
    course: { id: string; title: string };
    // "meet" = auto-fetched Google Meet recording (Drive link → open in a new
    // tab); "upload" = curated upload (inline player).
    source?: "meet" | "upload";
}

// =============================================================================
// Helpers
// =============================================================================

function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("en-IN", {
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

const STATUS_CONFIG: Record<string, { label: string; classes: string }> = {
    requested: {
        label: "Requested",
        classes: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    },
    scheduled: {
        label: "Upcoming",
        classes: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    },
    in_progress: {
        label: "Live Now",
        classes: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    },
    completed: {
        label: "Completed",
        classes: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
    },
    cancelled: {
        label: "Cancelled",
        classes: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
    },
    rejected: {
        label: "Rejected",
        classes: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    },
    postponed: {
        label: "Rescheduled",
        classes: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    },
};

function getStatusConfig(status: string, _sessionType?: string) {
    return STATUS_CONFIG[status] ?? STATUS_CONFIG.scheduled;
}

// Title display rule for review sessions: ignore the DB title (it's a
// neutral "Review session" placeholder) and compose from the counter-party.
function getDisplayTitle(s: LiveSession): string {
    if (s.sessionType === "review") {
        return `Review session with ${s.mentor?.name ?? "your mentor"}`;
    }
    return s.title;
}

function getCohortName(s: LiveSession): string {
    if (s.sessionCohorts?.length) return s.sessionCohorts[0].cohort.name;
    return s.cohort?.name ?? "";
}

function getCourseName(s: LiveSession): string {
    if (s.sessionCohorts?.length) return s.sessionCohorts[0].cohort.course.title;
    return s.cohort?.course.title ?? "";
}

// All cohort IDs this session is tied to, across the legacy single-cohort field
// and the SessionCohort junction. Used for per-cohort Join gating (BT-289).
function getSessionCohortIds(s: LiveSession): string[] {
    const ids = new Set<string>();
    if (s.cohort?.id) ids.add(s.cohort.id);
    s.sessionCohorts?.forEach((sc) => sc.cohort?.id && ids.add(sc.cohort.id));
    return Array.from(ids);
}

// =============================================================================
// Component
// =============================================================================

export default function LearnerSessionsPage() {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    // Honor ?tab=review (or live / recorded) on first load — used by the
    // "request session" flow on the cohort page to deep-link straight here.
    const initialTab = ((): "live" | "review" | "recorded" => {
        const t = searchParams.get("tab");
        if (t === "review" || t === "recorded" || t === "live") return t;
        return "live";
    })();
    const [tab, setTab] = useState<"live" | "review" | "recorded">(initialTab);

    // Cohort data
    const [cohorts, setCohorts] = useState<Cohort[]>([]);
    const [cohortsLoading, setCohortsLoading] = useState(true);

    // Live sessions
    const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
    const [liveLoading, setLiveLoading] = useState(true);
    const [liveSearch, setLiveSearch] = useState("");
    const [liveStatusFilter, setLiveStatusFilter] = useState("");

    // Recorded sessions
    const [selectedCohortId, setSelectedCohortId] = useState(searchParams.get("cohortId") || "");
    const [recordings, setRecordings] = useState<RecordedSession[]>([]);
    const [recordingsLoading, setRecordingsLoading] = useState(false);
    const [recSearch, setRecSearch] = useState("");

    // Playback
    const [viewing, setViewing] = useState<RecordedSession | null>(null);
    const prevViewingRef = useRef<RecordedSession | null>(null);

    // Feedback
    const [pendingFeedbackIds, setPendingFeedbackIds] = useState<Set<string>>(new Set());
    const [submittedFeedbackIds, setSubmittedFeedbackIds] = useState<Set<string>>(new Set());
    // Cohorts whose latest completed session is still awaiting feedback —
    // the only cohorts where the Join button on upcoming sessions is gated.
    const [blockingCohortIds, setBlockingCohortIds] = useState<Set<string>>(new Set());
    const [feedbackSession, setFeedbackSession] = useState<{ id: string; title: string } | null>(null);
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [selectedCohortForReview, setSelectedCohortForReview] = useState<Cohort | null>(null);
    const [showMentorDropdown, setShowMentorDropdown] = useState(false);
    const mentorDropdownRef = useRef<HTMLDivElement>(null);

    // ── Fetch enrolled cohorts ─────────────────────────────────────────────────
    const fetchCohorts = useCallback(async () => {
        setCohortsLoading(true);
        try {
            const res = await fetch("/api/learner/cohorts");
            if (res.ok) {
                const data = await res.json();
                const list: Cohort[] = Array.isArray(data)
                    ? data
                    : Array.isArray(data.cohorts)
                    ? data.cohorts
                    : data.data ?? [];
                setCohorts(list);
                const urlParams = new URLSearchParams(window.location.search);
                const urlCohortId = urlParams.get("cohortId");
                if (urlCohortId && list.some((c) => c.id === urlCohortId)) {
                    setSelectedCohortId(urlCohortId);
                } else if (list.length === 1) {
                    setSelectedCohortId(list[0].id);
                }
                if (list.length > 0) setSelectedCohortForReview(list[0]);
            }
        } catch (err) {
            console.error("Failed to fetch cohorts:", err);
        } finally {
            setCohortsLoading(false);
        }
    }, []);

    // ── Fetch live/review sessions ───────────────────────────────────────────
    const fetchLiveSessions = useCallback(async () => {
        setLiveLoading(true);
        try {
            const sessionType = tab === "review" ? "review" : "cohort";
            const res = await fetch(`/api/sessions?limit=100&sessionType=${sessionType}`);
            if (res.ok) {
                const data = await res.json();
                // /api/sessions returns paginatedResponse: { data, total, page, limit }
                setLiveSessions(data.data ?? []);
            }
        } catch (err) {
            console.error("Failed to fetch sessions:", err);
        } finally {
            setLiveLoading(false);
        }
    }, [tab]);

    // ── Fetch feedback status ──────────────────────────────────────────────────
    const fetchFeedbackStatus = useCallback(async () => {
        try {
            const res = await fetch("/api/learner/feedback-status");
            if (res.ok) {
                const data = await res.json();
                setPendingFeedbackIds(new Set(data.pendingSessionIds ?? []));
                setSubmittedFeedbackIds(new Set(data.submittedSessionIds ?? []));
                setBlockingCohortIds(new Set(data.blockingCohortIds ?? []));
            }
        } catch (err) {
            console.error("Failed to fetch feedback status:", err);
        }
    }, []);

    // ── Fetch recorded sessions for selected cohort ────────────────────────────
    const fetchRecordings = useCallback(async (cohortId: string) => {
        if (!cohortId) { setRecordings([]); return; }
        setRecordingsLoading(true);
        try {
            const res = await fetch(`/api/learner/cohorts/${cohortId}/recorded-sessions`);
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data) ? data : [];
                setRecordings(list);
                const urlParams = new URLSearchParams(window.location.search);
                const urlViewingId = urlParams.get("viewing");
                if (urlViewingId) {
                    const found = list.find((r) => r.id === urlViewingId);
                    if (found) {
                        setViewing(found);
                    }
                }
            }
        } catch (err) {
            console.error("Failed to fetch recordings:", err);
        } finally {
            setRecordingsLoading(false);
        }
    }, []);

    useEffect(() => { fetchCohorts(); }, [fetchCohorts]);
    useEffect(() => {
        if (tab === "live" || tab === "review") {
            fetchLiveSessions();
            fetchFeedbackStatus();
        }
    }, [tab, fetchLiveSessions, fetchFeedbackStatus]);
    useEffect(() => {
        if (tab === "recorded" && selectedCohortId) fetchRecordings(selectedCohortId);
    }, [tab, selectedCohortId, fetchRecordings]);

    // Handle outside clicks to close the mentor dropdown
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (mentorDropdownRef.current && !mentorDropdownRef.current.contains(e.target as Node)) {
                setShowMentorDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Sync tab, cohortId and viewing states to URL params
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        
        if (tab) {
            params.set("tab", tab);
        } else {
            params.delete("tab");
        }

        if (tab === "recorded") {
            if (selectedCohortId) {
                params.set("cohortId", selectedCohortId);
            } else {
                params.delete("cohortId");
            }
            if (viewing?.id) {
                params.set("viewing", viewing.id);
            } else {
                params.delete("viewing");
            }
        } else {
            params.delete("cohortId");
            params.delete("viewing");
        }

        const queryString = params.toString();
        const newUrl = queryString ? `${pathname}?${queryString}` : pathname;

        const wasViewingNull = prevViewingRef.current === null;
        const isViewingNonNull = viewing !== null;

        // Push a new state if we are opening a video, so back button closes it
        if (wasViewingNull && isViewingNonNull) {
            window.history.pushState(null, "", newUrl);
        } else {
            window.history.replaceState(null, "", newUrl);
        }

        prevViewingRef.current = viewing;
    }, [tab, selectedCohortId, viewing, pathname]);

    // Sync React state when URL search parameters change (e.g. from sidebar clicks)
    useEffect(() => {
        const urlTab = searchParams.get("tab");
        const targetTab = (urlTab === "review" || urlTab === "recorded" || urlTab === "live") ? urlTab : "live";
        if (tab !== targetTab) {
            setTab(targetTab);
        }

        const urlCohortId = searchParams.get("cohortId") || "";
        if (urlCohortId) {
            if (selectedCohortId !== urlCohortId) {
                setSelectedCohortId(urlCohortId);
            }
        } else if (cohorts.length === 1) {
            if (selectedCohortId !== cohorts[0].id) {
                setSelectedCohortId(cohorts[0].id);
            }
        } else {
            if (selectedCohortId !== "") {
                setSelectedCohortId("");
            }
        }

        const urlViewingId = searchParams.get("viewing") || "";
        if (!urlViewingId) {
            if (viewing !== null) {
                setViewing(null);
            }
        } else if (viewing?.id !== urlViewingId) {
            const found = recordings.find((r) => r.id === urlViewingId);
            if (found) {
                setViewing(found);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams, recordings, cohorts]);

    // ── Filtered views ─────────────────────────────────────────────────────────
    const filteredLive = liveSessions.filter((s) => {
        const matchesSearch =
            !liveSearch ||
            s.title.toLowerCase().includes(liveSearch.toLowerCase()) ||
            (s.sessionType === "review"
                ? (s.mentor?.name?.toLowerCase().includes(liveSearch.toLowerCase()) || false)
                : getCohortName(s).toLowerCase().includes(liveSearch.toLowerCase()));
        const matchesStatus = !liveStatusFilter || s.status === liveStatusFilter;
        return matchesSearch && matchesStatus;
    });

    const filteredRecordings = recordings.filter(
        (r) =>
            !recSearch ||
            r.title.toLowerCase().includes(recSearch.toLowerCase()) ||
            r.course.title.toLowerCase().includes(recSearch.toLowerCase())
    );

    // Meet recordings are Google Drive links (open in a new tab); curated
    // uploads use the inline player.
    const openRecording = (rec: RecordedSession) => {
        if (!rec.videoUrl) return;
        if (rec.source === "meet") {
            window.open(rec.videoUrl, "_blank", "noopener,noreferrer");
        } else {
            setViewing(rec);
        }
    };

    // BT-341: highlight the single "happening now / up next" session across the
    // whole live list (spans date groups, so computed from the full set).
    const highlightSessionId = getHighlightSessionId(liveSessions);

    // ── Group live sessions by date ────────────────────────────────────────────
    const grouped = filteredLive.reduce<Record<string, LiveSession[]>>((acc, s) => {
        const key = formatDate(s.scheduledAt);
        if (!acc[key]) acc[key] = [];
        acc[key].push(s);
        return acc;
    }, {});

    // ==========================================================================
    // Render
    // ==========================================================================
    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">Sessions</h1>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    View your live and recorded sessions
                </p>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-stone-200 dark:border-stone-800">
                <button
                    onClick={() => setTab("live")}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                        tab === "live"
                            ? "border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100"
                            : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
                    }`}
                >
                    <Video className="h-4 w-4" />
                    Live Sessions
                </button>
                <button
                    onClick={() => setTab("review")}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                        tab === "review"
                            ? "border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400"
                            : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
                    }`}
                >
                    <Users className="h-4 w-4" />
                    Review Sessions
                </button>
                <button
                    onClick={() => setTab("recorded")}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                        tab === "recorded"
                            ? "border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100"
                            : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
                    }`}
                >
                    <Film className="h-4 w-4" />
                    Recorded Sessions
                </button>
            </div>

            {/* ── LIVE & REVIEW SESSIONS TAB ── */}
            {(tab === "live" || tab === "review") && (
                <div className="space-y-4">
                    {/* Filters */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
                            <div className="relative flex-1 min-w-[200px] max-w-sm">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                                <input
                                    type="text"
                                    value={liveSearch}
                                    onChange={(e) => setLiveSearch(e.target.value)}
                                    placeholder="Search sessions..."
                                    className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                            </div>
                            <div className="relative">
                                <select
                                    value={liveStatusFilter}
                                    onChange={(e) => setLiveStatusFilter(e.target.value)}
                                    className="appearance-none rounded-lg border border-stone-200 bg-white py-2 pl-3 pr-8 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                >
                                    <option value="">All statuses</option>
                                    <option value="scheduled">Upcoming</option>
                                    <option value="in_progress">Live Now</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            </div>
                        </div>

                        {tab === "review" && cohorts.length > 0 && (
                            <div className="flex items-center gap-3 relative animate-in fade-in duration-200" ref={mentorDropdownRef}>
                                {cohorts.length > 1 && (
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setShowMentorDropdown(!showMentorDropdown)}
                                            className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 font-semibold"
                                        >
                                            <span>
                                                Mentor: {selectedCohortForReview?.mentor?.name || "None"}
                                            </span>
                                            <ChevronDown className="h-4 w-4 text-stone-400" />
                                        </button>
                                        {showMentorDropdown && (
                                            <div className="absolute right-0 mt-1 w-64 rounded-lg border border-stone-200 bg-white shadow-lg dark:border-stone-700 dark:bg-stone-900 z-50 py-1 max-h-60 overflow-y-auto">
                                                {cohorts.map((c) => (
                                                    <button
                                                        key={c.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedCohortForReview(c);
                                                            setShowMentorDropdown(false);
                                                        }}
                                                        className="w-full text-left px-4 py-2 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors border-b last:border-0 border-stone-100 dark:border-stone-800"
                                                    >
                                                        <p className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                                                            {c.mentor?.name || "No Mentor"}
                                                        </p>
                                                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                                                            ({c.name})
                                                        </p>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                                <button
                                    onClick={() => {
                                        if (selectedCohortForReview) {
                                            setShowRequestModal(true);
                                        }
                                    }}
                                    className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                                >
                                    <Plus className="h-4 w-4" />
                                    Request Review Session
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Stats strip */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                            {
                                label: "Total",
                                value: liveSessions.length,
                                icon: <Calendar className="h-5 w-5 text-stone-400" />,
                            },
                            {
                                label: "Upcoming",
                                value: liveSessions.filter((s) => s.status === "scheduled").length,
                                icon: <Clock className="h-5 w-5 text-blue-500" />,
                            },
                            {
                                label: "Completed",
                                value: liveSessions.filter((s) => s.status === "completed").length,
                                icon: <CheckCircle className="h-5 w-5 text-green-500" />,
                            },
                            {
                                label: "Live Now",
                                value: liveSessions.filter((s) => s.status === "in_progress").length,
                                icon: <Video className="h-5 w-5 text-purple-500" />,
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

                    {/* Session list */}
                    {liveLoading ? (
                        <div className="flex h-48 items-center justify-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
                        </div>
                    ) : filteredLive.length === 0 ? (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Calendar className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">No sessions found</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {Object.entries(grouped).map(([date, sessions]) => (
                                <div key={date}>
                                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400 dark:text-stone-500">
                                        {date}
                                    </p>
                                    <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
                                        {sessions.map((s, idx) => {
                                            // Time-based: feedback button visible once session end time has passed
                                            const isPastEnd = Date.now() >= new Date(s.scheduledAt).getTime() + s.duration * 60 * 1000;
                                            const isFeedbackAvailable = isPastEnd || s.status === "completed";
                                            // BT-273: Join button stays visible 1h past end (`canShowJoinButton`),
                                            // even though the badge derives to `completed` at the raw end instant.
                                            const showJoin = canShowJoinButton(s);
                                            // Derive effective status — if end time has passed, treat as completed
                                            // unless the row was explicitly cancelled. See app/lib/session-status.ts.
                                            const derivedStatus =
                                                s.status === "cancelled"
                                                    ? "cancelled"
                                                    : s.status === "requested"
                                                    ? "requested"
                                                    : s.status === "rejected"
                                                    ? "rejected"
                                                    : s.status === "postponed"
                                                    ? "postponed"
                                                    : isPastEnd
                                                    ? "completed"
                                                    : s.status;
                                            const cfg = getStatusConfig(derivedStatus, s.sessionType);
                                            const isLive = derivedStatus === "in_progress";
                                            const isUpcoming = derivedStatus === "scheduled";
                                            const isHighlighted = s.id === highlightSessionId;
                                            const displayTitle = getDisplayTitle(s);
                                            return (
                                                <div
                                                    key={s.id}
                                                    className={`${idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""} ${
                                                        isHighlighted
                                                            ? "bg-emerald-50/70 ring-1 ring-inset ring-emerald-400 dark:bg-emerald-900/10 dark:ring-emerald-500/40"
                                                            : ""
                                                    }`}
                                                >
                                                    <div className="flex items-start gap-4 px-4 py-4">
                                                        {/* Time column */}
                                                        <div className="w-16 shrink-0 text-center">
                                                            <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                                                                {formatTime(s.scheduledAt)}
                                                            </p>
                                                            <p className="text-xs text-stone-400">{s.duration} min</p>
                                                        </div>

                                                        {/* Live indicator bar */}
                                                        <div
                                                            className={`mt-1 self-stretch rounded-full ${
                                                                isHighlighted ? "w-1 bg-emerald-500" : "w-0.5"
                                                            } ${
                                                                isHighlighted
                                                                    ? ""
                                                                    : isLive
                                                                    ? "bg-green-500"
                                                                    : isUpcoming
                                                                    ? "bg-blue-400"
                                                                    : "bg-stone-200 dark:bg-stone-700"
                                                            }`}
                                                        />

                                                        {/* Content */}
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <p className="font-semibold text-stone-900 dark:text-stone-100">
                                                                    {displayTitle}
                                                                </p>
                                                                <span
                                                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${cfg.classes}`}
                                                                >
                                                                    {isLive && (
                                                                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
                                                                    )}
                                                                    {cfg.label}
                                                                </span>
                                                                {isHighlighted && (
                                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                                                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                                                                        {isLive ? "Live now" : "Up next"}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {/* BT-273: cohort name intentionally hidden — learners
                                                                shouldn't see which other batches share this session. */}
                                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                                                                {s.sessionType === "review" ? (
                                                                    s.mentor && <span>Mentor: {s.mentor.name}</span>
                                                                ) : (
                                                                    getCourseName(s) && <span>{getCourseName(s)}</span>
                                                                )}
                                                            </div>
                                                            {s.description && (
                                                                <p className="mt-1 text-xs text-stone-400 line-clamp-1">
                                                                    {s.description}
                                                                </p>
                                                            )}
                                                            {/* When a review session has been rescheduled, surface
                                                                the mentor's note so the learner knows what changed.
                                                                The new time + date appear in the row's time column. */}
                                                            {s.status === "postponed" && (
                                                                <p className="mt-1 text-xs text-orange-700 dark:text-orange-400">
                                                                    Rescheduled by your mentor.
                                                                    {s.statusNote ? ` Note: ${s.statusNote}` : " New time shown above."}
                                                                </p>
                                                            )}
                                                            {s.status === "rejected" && s.statusNote && (
                                                                <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                                                                    Reason: {s.statusNote}
                                                                </p>
                                                            )}
                                                        </div>

                                                        {/* Join button — visible until end + 1h grace (BT-273).
                                                            For review sessions in 'requested' status, no Join
                                                            yet (mentor must approve first). */}
                                                        {showJoin && s.status !== "requested" && (() => {
                                                            const cohortIdsForSession = getSessionCohortIds(s);
                                                            const isBlocked = cohortIdsForSession.some((id) => blockingCohortIds.has(id));
                                                            return (
                                                                <JoinButton
                                                                    meetingLink={s.meetingLink}
                                                                    hasPendingFeedback={isBlocked && derivedStatus !== "completed"}
                                                                    isLive={isLive}
                                                                    size="sm"
                                                                    sessionId={s.id}
                                                                    scheduledAt={s.scheduledAt}
                                                                    durationMinutes={s.duration}
                                                                    sessionType={s.sessionType}
                                                                />
                                                            );
                                                        })()}
 
                                                        {/* Feedback button — time-based: shows once session end time has passed */}
                                                        {isFeedbackAvailable && s.status !== "cancelled" && (
                                                            submittedFeedbackIds.has(s.id) ? (
                                                                <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-[11px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                                                    <CheckCircle className="h-3 w-3" />
                                                                    Feedback Given
                                                                </span>
                                                            ) : (
                                                                <button
                                                                    onClick={() => setFeedbackSession({ id: s.id, title: s.title })}
                                                                    className="flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-600"
                                                                >
                                                                    <Star className="h-3 w-3" />
                                                                    Give Feedback
                                                                </button>
                                                            )
                                                        )}

                                                        {/* Watch link — shown whenever a recording exists (not gated by status) */}
                                                        {s.recordingUrl && (
                                                            <a
                                                                href={s.recordingUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex shrink-0 items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-purple-700"
                                                            >
                                                                <Play className="h-3 w-3" />
                                                                Watch recording
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── RECORDED SESSIONS TAB ── */}
            {tab === "recorded" && (
                <div className="space-y-4">
                    {/* Cohort selector — only shown when enrolled in multiple cohorts */}
                    <div className="flex flex-wrap items-center gap-3">
                        {cohortsLoading ? (
                            <div className="h-9 w-48 animate-pulse rounded-lg bg-stone-100 dark:bg-stone-800" />
                        ) : cohorts.length > 1 ? (
                            <div className="relative">
                                <select
                                    value={selectedCohortId}
                                    onChange={(e) => setSelectedCohortId(e.target.value)}
                                    className="appearance-none rounded-lg border border-stone-200 bg-white py-2 pl-3 pr-8 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                >
                                    <option value="">Select a cohort</option>
                                    {cohorts.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} — {c.course.title}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            </div>
                        ) : cohorts.length === 1 ? (
                            <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900">
                                <Film className="h-4 w-4 text-stone-400" />
                                <span className="font-medium text-stone-700 dark:text-stone-300">
                                    {cohorts[0].name}
                                </span>
                                <span className="text-stone-400">—</span>
                                <span className="text-stone-500">{cohorts[0].course.title}</span>
                            </div>
                        ) : null}

                        {/* Search */}
                        {selectedCohortId && (
                            <div className="relative flex-1 min-w-[200px] max-w-sm">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                                <input
                                    type="text"
                                    value={recSearch}
                                    onChange={(e) => setRecSearch(e.target.value)}
                                    placeholder="Search recordings..."
                                    className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                            </div>
                        )}
                    </div>

                    {/* Empty: no cohort enrolled */}
                    {!cohortsLoading && cohorts.length === 0 && (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Film className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">You are not enrolled in any cohort</p>
                        </div>
                    )}

                    {/* Empty: cohort not selected (multiple cohorts) */}
                    {!cohortsLoading && cohorts.length > 1 && !selectedCohortId && (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Film className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">Select a cohort to view recordings</p>
                        </div>
                    )}

                    {/* Loading recordings */}
                    {selectedCohortId && recordingsLoading && (
                        <div className="flex h-48 items-center justify-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
                        </div>
                    )}

                    {/* Empty: no recordings for this cohort */}
                    {selectedCohortId && !recordingsLoading && filteredRecordings.length === 0 && (
                        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                            <Film className="mb-2 h-8 w-8 text-stone-300" />
                            <p className="text-sm text-stone-400">No recorded sessions yet for this cohort</p>
                        </div>
                    )}

                    {/* Recordings grid */}
                    {selectedCohortId && !recordingsLoading && filteredRecordings.length > 0 && (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredRecordings.map((rec) => (
                                <div
                                    key={rec.id}
                                    className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-shadow hover:shadow-md dark:border-stone-800 dark:bg-stone-950"
                                >
                                    {/* Thumbnail area */}
                                    <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-purple-50 to-stone-100 dark:from-purple-950/30 dark:to-stone-900">
                                        <Film className="h-12 w-12 text-purple-300 dark:text-purple-700" />
                                        {rec.videoUrl && (
                                            <button
                                                onClick={() => openRecording(rec)}
                                                className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20"
                                                aria-label={`Watch ${rec.title}`}
                                            >
                                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg opacity-0 transition-opacity group-hover:opacity-100 dark:bg-stone-900/90">
                                                    <Play className="h-5 w-5 translate-x-0.5 text-purple-600" />
                                                </span>
                                            </button>
                                        )}
                                    </div>

                                    {/* Info */}
                                    <div className="flex flex-1 flex-col p-4">
                                        <p className="line-clamp-2 font-semibold text-stone-900 dark:text-stone-100">
                                            {rec.title}
                                        </p>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                                            <span>{rec.course.title}</span>
                                            {rec.duration && (
                                                <>
                                                    <span className="text-stone-300 dark:text-stone-600">·</span>
                                                    <span className="flex items-center gap-0.5">
                                                        <Clock className="h-3 w-3" />
                                                        {rec.duration}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        {rec.description && (
                                            <p className="mt-1.5 line-clamp-2 text-xs text-stone-400">
                                                {rec.description}
                                            </p>
                                        )}
                                        <div className="mt-auto flex items-center justify-end pt-3">
                                            {/* BT-273: upload date intentionally hidden in learner view. */}
                                            {rec.videoUrl ? (
                                                <button
                                                    onClick={() => openRecording(rec)}
                                                    className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-purple-700"
                                                >
                                                    <Play className="h-3 w-3" />
                                                    Watch
                                                </button>
                                            ) : (
                                                <span className="rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-400 dark:bg-stone-800">
                                                    No video yet
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── VIDEO PLAYBACK ── */}
            {viewing && viewing.videoUrl && (
                <ContentViewer
                    content={{
                        id: viewing.id,
                        title: viewing.title,
                        type: "video",
                        url: viewing.videoUrl,
                    }}
                    onClose={() => setViewing(null)}
                    canDownload={false}
                />
            )}

            {/* ── SESSION FEEDBACK MODAL ── */}
            {feedbackSession && (
                <SessionFeedbackModal
                    sessionId={feedbackSession.id}
                    sessionTitle={feedbackSession.title}
                    onClose={() => setFeedbackSession(null)}
                    onSubmitted={(sessionId) => {
                        setPendingFeedbackIds((prev) => {
                            const next = new Set(prev);
                            next.delete(sessionId);
                            return next;
                        });
                        setSubmittedFeedbackIds((prev) => new Set([...prev, sessionId]));
                        fetchFeedbackStatus();
                    }}
                />
            )}

            {/* ── REQUEST REVIEW SESSION MODAL ── */}
            {selectedCohortForReview && (
                <RequestReviewSessionModal
                    isOpen={showRequestModal}
                    onClose={() => setShowRequestModal(false)}
                    cohortId={selectedCohortForReview.id}
                    cohortName={selectedCohortForReview.name}
                    mentor={selectedCohortForReview.mentor || null}
                    onSuccess={() => {
                        fetchLiveSessions();
                    }}
                />
            )}
        </div>
    );
}
