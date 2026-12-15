"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import CalendarView, { CalendarEvent } from "@/app/components/shared/CalendarView";

export default function MentorCalendarPage() {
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
            window.open(event.meetingLink, "_blank");
        } else if (event.type === "assignment") {
            router.push(`/mentor/assignments`);
        } else if (event.type === "session") {
            if (event.sessionType === "review") {
                router.push(`/mentor/sessions?tab=review`);
            } else {
                router.push(`/mentor/sessions`);
            }
        }
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                    Calendar
                </h1>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    View all your scheduled sessions, assignments, and assessments
                </p>
            </div>

            <CalendarView
                events={events}
                onEventClick={handleEventClick}
                onMonthChange={setCurrentMonth}
                loading={loading}
            />
        </div>
    );
}
