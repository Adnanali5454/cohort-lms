"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar as CalendarIcon, Sparkles } from "lucide-react";
import CalendarView, { CalendarEvent } from "@/app/components/shared/CalendarView";

export default function LearnerCalendarPage() {
    const router = useRouter();
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const fetchEvents = useCallback(async () => {
        setLoading(true);
        try {
            const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
            const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);

            const res = await fetch(
                `/api/calendar?start=${start.toISOString()}&end=${end.toISOString()}`,
                { 
                  cache: "no-store",
                  headers: { "Cache-Control": "no-cache" }
                }
            );
            if (res.ok) {
                const data = await res.json();
                setEvents(data.events || []);
            }
        } catch (error) {
            console.error("Failed to fetch calendar events:", error);
        } finally {
            setLoading(false);
        }
    }, [currentMonth]);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    const handleEventClick = (event: CalendarEvent) => {
        if (event.type === "session" && event.meetingLink) {
            // Record attendance before opening the link (fire-and-forget).
            fetch("/api/learner/attendance", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sessionId: event.id }),
            }).catch(() => {});
            window.open(event.meetingLink, "_blank");
        } else if (event.type === "assignment") {
            router.push(`/learner/assignments`);
        } else if (event.type === "assessment") {
            router.push(`/learner/assessments`);
        } else if (event.type === "session") {
            if (event.sessionType === "review") {
                router.push(`/learner/sessions?tab=review`);
            } else {
                router.push(`/learner/cohorts`);
            }
        }
    };

    const handleJoinSession = (sessionId: string) => {
        // Fired by the dedicated Join button in the CalendarView sidebar card.
        // The <a> tag opens the link natively; we only need to record attendance.
        fetch("/api/learner/attendance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
        }).catch(() => {});
    };

    return (
        <div className="space-y-6">
            {/* Animated Page Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
                        Calendar
                    </h1>
                    <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                    >
                        <CalendarIcon className="h-7 w-7 text-purple-500" />
                    </motion.div>
                </div>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                    Your upcoming sessions, assignment deadlines, and assessments
                </p>
            </motion.div>

            {/* Calendar with entry animation */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
            >
                <CalendarView
                    events={events}
                    onEventClick={handleEventClick}
                    onJoinSession={handleJoinSession}
                    loading={loading}
                    hideCohort
                />
            </motion.div>
        </div>
    );
}
