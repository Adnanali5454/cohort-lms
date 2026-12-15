"use client";

import { useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Video,
    ClipboardList,
    FileQuestion,
    ExternalLink,
    Clock,
    Plus,
} from "lucide-react";
import { canShowJoinButton } from "@/app/lib/session-status";

// =============================================================================
// Types
// =============================================================================

export interface CalendarEvent {
    id: string;
    title: string;
    type: "session" | "assignment" | "assessment";
    date: string;
    time?: string;
    duration?: number;
    cohortName: string;
    courseName?: string;
    meetingLink?: string | null;
    status?: string;
    sessionType?: string;
}

interface CalendarViewProps {
    events: CalendarEvent[];
    onEventClick?: (event: CalendarEvent) => void;
    onDateClick?: (date: Date) => void;
    onMonthChange?: (date: Date) => void;
    loading?: boolean;
    /**
     * When true, the cohort/batch name is hidden in the day-detail event card.
     * Learners shouldn't see which other cohorts share a session (BT-273).
     */
    hideCohort?: boolean;
    renderSidebarExtra?: (selectedDate: Date) => React.ReactNode;
    /**
     * Optional page-supplied actions rendered inside each EventCard (in the
     * day-detail sidebar). Use this to plug in status-changing buttons like
     * Approve / Reject / Postpone / Cancel for review sessions on the mentor
     * side. Return null/undefined to hide actions for a given event.
     */
    renderEventActions?: (event: CalendarEvent) => React.ReactNode;
    /**
     * Called when a learner clicks the Join button on a session card in the
     * day-detail sidebar. Parent pages use this to record attendance before
     * the meeting link opens. Receives the session's CalendarEvent id.
     */
    onJoinSession?: (sessionId: string) => void;
}

// =============================================================================
// Helpers
// =============================================================================

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

function getDaysInMonth(year: number, month: number) {
    return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
    return new Date(year, month, 1).getDay();
}

function isSameDay(d1: Date, d2: Date) {
    return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
    );
}

function isToday(date: Date) {
    return isSameDay(date, new Date());
}

function formatTime(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

interface EventStyle {
    bg: string;
    border: string;
    dot: string;
    text: string;
    badge: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    icon: any;
}

const EVENT_STYLES: Record<string, EventStyle> = {
    session: {
        bg: "bg-purple-50 dark:bg-purple-900/20",
        border: "border-l-purple-500",
        dot: "bg-purple-500",
        text: "text-purple-700 dark:text-purple-300",
        badge: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
        icon: Video,
    },
    assignment: {
        bg: "bg-amber-50 dark:bg-amber-900/20",
        border: "border-l-amber-500",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-300",
        badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
        icon: ClipboardList,
    },
    assessment: {
        bg: "bg-blue-50 dark:bg-blue-900/20",
        border: "border-l-blue-500",
        dot: "bg-blue-500",
        text: "text-blue-700 dark:text-blue-300",
        badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
        icon: FileQuestion,
    },
};

// Per-status overrides for SESSION events. These trump the type-based style
// so a "requested" review session reads visually as amber instead of the
// default purple, and a cancelled session reads as red. Sessions that are
// still in their happy-path (scheduled / in_progress) keep the default purple.
const SESSION_STATUS_STYLES: Record<string, Partial<EventStyle>> = {
    requested: {
        bg: "bg-amber-50 dark:bg-amber-900/20",
        border: "border-l-amber-500",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-300",
        badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    },
    in_progress: {
        bg: "bg-green-50 dark:bg-green-900/20",
        border: "border-l-green-500",
        dot: "bg-green-500",
        text: "text-green-700 dark:text-green-300",
        badge: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    },
    completed: {
        bg: "bg-stone-50 dark:bg-stone-800/40",
        border: "border-l-stone-400",
        dot: "bg-stone-400",
        text: "text-stone-600 dark:text-stone-300",
        badge: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300",
    },
    cancelled: {
        bg: "bg-red-50 dark:bg-red-900/20",
        border: "border-l-red-500",
        dot: "bg-red-500",
        text: "text-red-700 dark:text-red-300",
        badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    },
    rejected: {
        bg: "bg-red-50 dark:bg-red-900/20",
        border: "border-l-red-500",
        dot: "bg-red-500",
        text: "text-red-700 dark:text-red-300",
        badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    },
    postponed: {
        bg: "bg-orange-50 dark:bg-orange-900/20",
        border: "border-l-orange-500",
        dot: "bg-orange-500",
        text: "text-orange-700 dark:text-orange-300",
        badge: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    },
};

const STATUS_LABEL: Record<string, string> = {
    requested: "Requested",
    scheduled: "Scheduled",
    in_progress: "Live",
    completed: "Completed",
    cancelled: "Cancelled",
    rejected: "Rejected",
    postponed: "Postponed",
};

function resolveEventStyle(event: CalendarEvent): EventStyle {
    const base = EVENT_STYLES[event.type] ?? EVENT_STYLES.session;
    if (event.type === "session" && event.status && SESSION_STATUS_STYLES[event.status]) {
        return { ...base, ...SESSION_STATUS_STYLES[event.status] };
    }
    return base;
}

// =============================================================================
// Sub-components
// =============================================================================

function EventBadge({ event, onClick }: { event: CalendarEvent; onClick?: () => void }) {
    const style = resolveEventStyle(event);
    return (
        <div
            onClick={(e) => {
                e.stopPropagation();
                onClick?.();
            }}
            className={`flex w-full cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium leading-tight transition-opacity hover:opacity-80 ${style.badge}`}
            title={event.title}
        >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
            <span className="truncate">{event.title}</span>
        </div>
    );
}

function EventCard({
    event,
    onClick,
    hideCohort,
    renderEventActions,
    onJoinSession,
}: {
    event: CalendarEvent;
    onClick?: () => void;
    hideCohort?: boolean;
    renderEventActions?: (event: CalendarEvent) => React.ReactNode;
    onJoinSession?: (sessionId: string) => void;
}) {
    const style = resolveEventStyle(event);
    const Icon = style.icon;
    const statusLabel = event.type === "session" && event.status
        ? STATUS_LABEL[event.status] || event.status
        : null;

    // BT-273: in learner view, suppress cohort/batch name for scheduled sessions.
    // Assignments and assessments still show cohort context (they belong to a single batch).
    const showCohort = !(hideCohort && event.type === "session");
    const subtitle = showCohort
        ? `${event.cohortName ?? ""}${event.courseName ? (event.cohortName ? " · " : "") + event.courseName : ""}`
        : event.courseName ?? "";

    return (
        <div
            onClick={onClick}
            className={`cursor-pointer rounded-lg border-l-4 ${style.border} ${style.bg} p-3 transition-all hover:shadow-md`}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 shrink-0 ${style.text}`} />
                        <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                            {event.title}
                        </h4>
                        {statusLabel && (
                            <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}
                            >
                                {statusLabel}
                            </span>
                        )}
                    </div>
                    {subtitle && (
                        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                            {subtitle}
                        </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                        {event.time && (
                            <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTime(event.time)}
                            </span>
                        )}
                        {event.duration && (
                            <span>{event.duration} min</span>
                        )}
                    </div>
                </div>
                {event.type === "session" && event.meetingLink && (() => {
                    // Hide Join button once `endTime + JOIN_BUTTON_GRACE_MS` has passed (BT-273).
                    const scheduledAt = event.time || event.date;
                    const duration = event.duration || 0;
                    const status = event.status === "cancelled" ? "cancelled" : "scheduled";
                    // eslint-disable-next-line react-hooks/purity
                    if (duration <= 0 || !canShowJoinButton({ scheduledAt, duration, status })) return null;
                    return (
                    <a
                        href={event.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onJoinSession) onJoinSession(event.id);
                        }}
                        className="flex shrink-0 items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-purple-700"
                    >
                        <ExternalLink className="h-3 w-3" />
                        Join
                    </a>
                    );
                })()}
            </div>
            {/* Page-level actions (approve / reject / postpone / cancel, etc.).
                Stop propagation so clicking a button doesn't also fire onClick on the card. */}
            {renderEventActions && (() => {
                const actions = renderEventActions(event);
                if (!actions) return null;
                return (
                    <div
                        className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-200/60 pt-3 dark:border-stone-700/40"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {actions}
                    </div>
                );
            })()}
        </div>
    );
}

// =============================================================================
// Main Component
// =============================================================================

export default function CalendarView({ events, onEventClick, onDateClick, onMonthChange, loading, hideCohort, renderSidebarExtra, renderEventActions, onJoinSession }: CalendarViewProps) {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    // Navigate months
    const prevMonth = () => {
        const newDate = new Date(year, month - 1, 1);
        setCurrentDate(newDate);
        onMonthChange?.(newDate);
    };
    const nextMonth = () => {
        const newDate = new Date(year, month + 1, 1);
        setCurrentDate(newDate);
        onMonthChange?.(newDate);
    };
    const goToToday = () => {
        const today = new Date();
        setCurrentDate(today);
        setSelectedDate(today);
        onMonthChange?.(today);
    };

    // Get events for a specific date
    const getEventsForDate = (date: Date) => {
        return events.filter((event) => isSameDay(new Date(event.date), date));
    };

    // Get events for selected date
    const selectedEvents = selectedDate ? getEventsForDate(selectedDate) : [];

    // Build calendar grid
    const calendarDays: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
        calendarDays.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        calendarDays.push(day);
    }

    // Fill remaining cells to complete the grid
    while (calendarDays.length % 7 !== 0) {
        calendarDays.push(null);
    }

    return (
        <div className="flex flex-col gap-6 lg:flex-row">
            {/* Calendar Grid */}
            <div className="flex-1">
                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950">
                    {/* Header */}
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                            {MONTHS[month]} {year}
                        </h2>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={goToToday}
                                className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                            >
                                Today
                            </button>
                            <button
                                onClick={prevMonth}
                                className="rounded-lg border border-stone-200 p-1.5 text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                                onClick={nextMonth}
                                className="rounded-lg border border-stone-200 p-1.5 text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex h-64 items-center justify-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
                        </div>
                    ) : (
                        <>
                            {/* Day headers */}
                            <div className="mb-1 grid grid-cols-7 gap-px">
                                {DAYS.map((day) => (
                                    <div
                                        key={day}
                                        className="py-2 text-center text-xs font-semibold text-stone-500 dark:text-stone-400"
                                    >
                                        {day}
                                    </div>
                                ))}
                            </div>

                            {/* Calendar cells */}
                            <div className="grid grid-cols-7 gap-px">
                                {calendarDays.map((day, index) => {
                                    if (day === null) {
                                        return (
                                            <div
                                                key={`empty-${index}`}
                                                className="min-h-[80px] rounded-lg bg-stone-50/50 p-1 dark:bg-stone-900/30"
                                            />
                                        );
                                    }

                                    const date = new Date(year, month, day);
                                    const dayEvents = getEventsForDate(date);
                                    const isSelected = selectedDate && isSameDay(date, selectedDate);
                                    const todayClass = isToday(date);

                                    return (
                                        <button
                                            key={day}
                                            onClick={() => setSelectedDate(date)}
                                            className={`group/cell relative min-h-[80px] rounded-lg p-1 text-left transition-all ${isSelected
                                                ? "bg-stone-100 ring-2 ring-stone-900 dark:bg-stone-800 dark:ring-stone-100"
                                                : "hover:bg-stone-50 dark:hover:bg-stone-900/50"
                                                }`}
                                        >
                                            <span
                                                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium ${todayClass
                                                    ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                                                    : "text-stone-700 dark:text-stone-300"
                                                    }`}
                                            >
                                                {day}
                                            </span>

                                            {/* Event dots/mini-badges */}
                                            <div className="mt-0.5 flex flex-col gap-0.5">
                                                {dayEvents.slice(0, 3).map((event) => (
                                                    <EventBadge
                                                        key={event.id}
                                                        event={event}
                                                        onClick={() => onEventClick?.(event)}
                                                    />
                                                ))}
                                                {dayEvents.length > 3 && (
                                                    <span className="px-1.5 text-[10px] font-medium text-stone-400">
                                                        +{dayEvents.length - 3} more
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>

                {/* Legend */}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-stone-500 dark:text-stone-400">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
                        Live Sessions
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                        Assignments
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                        Assessments
                    </span>
                </div>
            </div>

            {/* Selected Day Detail Panel */}
            <div className="w-full lg:w-80">
                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950">
                    <h3 className="mb-3 text-sm font-bold text-stone-900 dark:text-stone-100">
                        {selectedDate
                            ? selectedDate.toLocaleDateString("en-IN", {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                                year: "numeric",
                            })
                            : "Select a date"}
                    </h3>

                    {selectedEvents.length === 0 ? (
                        <div className="flex h-32 flex-col items-center justify-center rounded-lg bg-stone-50 dark:bg-stone-900/50">
                            <p className="text-sm text-stone-400 dark:text-stone-500">
                                No events on this day
                            </p>
                            {onDateClick && selectedDate && (
                                <button
                                    onClick={() => onDateClick(selectedDate)}
                                    className="mt-2 flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                                >
                                    <Plus className="h-3 w-3" />
                                    Schedule Session
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {selectedEvents.map((event) => (
                                <EventCard
                                    key={event.id}
                                    event={event}
                                    onClick={() => onEventClick?.(event)}
                                    hideCohort={hideCohort}
                                    renderEventActions={renderEventActions}
                                    onJoinSession={onJoinSession}
                                />
                            ))}
                        </div>
                    )}

                    {renderSidebarExtra && selectedDate && (
                        <div className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-800">
                            {renderSidebarExtra(selectedDate)}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
