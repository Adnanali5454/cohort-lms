"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import {
  expandWindowsToSlots,
  subtractBookedSlots,
  type BookedRange,
} from "@/app/lib/review-slots";

interface AvailabilityJson {
  [weekday: string]: Array<{ start: string; end: string }>;
}

interface PostponeReviewSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string;
  /** Current session's scheduledAt (ISO) — shown in the header for context. */
  currentScheduledAt: string;
  /** Current session's duration in minutes — shown for context. */
  currentDuration: number;
  /** Learner name — for the "you're rescheduling X's session" header. */
  learnerName: string;
  onSuccess?: () => void;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export function PostponeReviewSessionModal({
  isOpen,
  onClose,
  sessionId,
  currentScheduledAt,
  currentDuration,
  learnerName,
  onSuccess,
}: PostponeReviewSessionModalProps) {
  const [availability, setAvailability] = useState<AvailabilityJson>({});
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{ start: string; end: string } | null>(null);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Existing review-session bookings for this mentor on the selected day —
  // used to strike out 30-min slots that are already taken by other learners.
  // Self-excludes the session being postponed (so mentor can pick its current
  // slot back if they change their mind).
  const [bookedRanges, setBookedRanges] = useState<Array<BookedRange & { id?: string }>>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());

  // Fetch the mentor's own availability when the modal opens.
  useEffect(() => {
    if (!isOpen) return;
    setSelectedDate(null);
    setSelectedSlot(null);
    setNote("");
    setError(null);
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());

    setLoadingAvailability(true);
    fetch("/api/profile/mentor/availability")
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((data) => {
        // Endpoint shape: { data: { availability: { monday: [...], ... } } }
        const avail = data?.data?.availability ?? data?.availability ?? data?.availabilityJson ?? {};
        setAvailability(avail || {});
      })
      .catch(() => setAvailability({}))
      .finally(() => setLoadingAvailability(false));
    setBookedRanges([]);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch mentor's bookings for the selected day so already-taken 30-min
  // chunks are subtracted from the picker.
  useEffect(() => {
    if (!isOpen || !selectedDate) {
      setBookedRanges([]);
      return;
    }
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const d = String(selectedDate.getDate()).padStart(2, "0");
    const dayStr = `${y}-${m}-${d}`;
    const params = new URLSearchParams({
      sessionType: "review",
      from: dayStr,
      to: dayStr,
      limit: "200",
    });
    setLoadingSlots(true);
    fetch(`/api/sessions?${params}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((body) => {
        const list = body?.data ?? [];
        // Only confirmed bookings consume a slot — requested/rejected/
        // cancelled/completed don't block. Matches the learner-side rule
        // ("requested doesn't lock the slot until the mentor approves").
        const ACTIVE = new Set(["scheduled", "in_progress", "postponed"]);
        setBookedRanges(
          list
            .filter((s: { status: string }) => ACTIVE.has(s.status))
            .map((s: { id: string; scheduledAt: string; duration: number }) => ({
              id: s.id,
              scheduledAt: s.scheduledAt,
              duration: s.duration,
            }))
        );
      })
      .catch(() => setBookedRanges([]))
      .finally(() => setLoadingSlots(false));
  }, [isOpen, selectedDate]);

  if (!isOpen) return null;

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  const handlePrevMonth = () => {
    if (currentYear === today.getFullYear() && currentMonth === today.getMonth()) return;
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
    setSelectedDate(null);
    setSelectedSlot(null);
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
    setSelectedDate(null);
    setSelectedSlot(null);
  };

  // Postpone can be to tomorrow onwards — same rule as new requests.
  const isDateUnselectable = (day: number) => {
    const d = new Date(currentYear, currentMonth, day, 23, 59, 59, 999);
    const tomorrow = new Date(today);
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return d < tomorrow;
  };

  const handleDateSelect = (day: number) => {
    setSelectedDate(new Date(currentYear, currentMonth, day));
    setSelectedSlot(null);
  };

  // Expand the mentor's availability windows for this weekday into 30-min
  // slots, then subtract any slots already taken by review-session bookings
  // on that day. Exclude the session being postponed from the subtraction
  // so the mentor can pick its existing slot back if they change their mind.
  const availableSlots = selectedDate
    ? subtractBookedSlots(
        expandWindowsToSlots(availability[WEEKDAYS[selectedDate.getDay()]] || [], 30),
        bookedRanges,
        selectedDate,
        sessionId,
        (r) => (r as { id?: string }).id
      )
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) {
      setError("Pick a new date and slot.");
      return;
    }
    const [startH, startM] = selectedSlot.start.split(":").map(Number);
    const [endH, endM] = selectedSlot.end.split(":").map(Number);
    const newScheduledAt = new Date(selectedDate);
    newScheduledAt.setHours(startH, startM, 0, 0);
    const durationMinutes = (endH * 60 + endM) - (startH * 60 + startM);

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledAt: newScheduledAt.toISOString(),
          duration: durationMinutes > 0 ? durationMinutes : currentDuration,
          status: "postponed",
          statusNote: note.trim() || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to postpone session");
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDateSelected = (day: number) =>
    selectedDate !== null &&
    selectedDate.getDate() === day &&
    selectedDate.getMonth() === currentMonth &&
    selectedDate.getFullYear() === currentYear;

  const currentDate = new Date(currentScheduledAt);
  const currentLabel = `${currentDate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · ${currentDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
        onClick={() => { if (!isSubmitting) onClose(); }}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
        <div className="mb-4 flex items-start justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              Postpone Session
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Rescheduling <span className="font-medium text-stone-700 dark:text-stone-300">{learnerName}</span>'s
              session (currently {currentLabel}).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {loadingAvailability ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
            </div>
          ) : (
            <>
              {/* Calendar */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-stone-800 dark:text-stone-200">
                  Pick a new date
                </label>
                <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800 bg-white dark:bg-stone-950/30">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {MONTHS[currentMonth]} {currentYear}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        disabled={currentYear === today.getFullYear() && currentMonth === today.getMonth()}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50 disabled:opacity-30 dark:border-stone-800 dark:text-stone-400 dark:hover:bg-stone-900"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50 dark:border-stone-800 dark:text-stone-400 dark:hover:bg-stone-900"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-400 dark:text-stone-500">
                    {DAYS.map((day) => (
                      <span key={day} className="py-1">{day}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: firstDayIndex }).map((_, idx) => (
                      <div key={`empty-${idx}`} />
                    ))}
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const day = idx + 1;
                      const unselectable = isDateUnselectable(day);
                      const selected = isDateSelected(day);
                      return (
                        <button
                          key={`day-${day}`}
                          type="button"
                          disabled={unselectable}
                          onClick={() => handleDateSelect(day)}
                          className={`h-9 w-9 mx-auto flex items-center justify-center rounded-lg text-xs font-medium transition-all ${
                            selected
                              ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 font-semibold"
                              : unselectable
                              ? "text-stone-300 dark:text-stone-700 cursor-not-allowed"
                              : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-900"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Slots */}
              {selectedDate && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-800 dark:text-stone-200">
                    Pick a new time slot (30 min each)
                  </label>
                  {loadingSlots ? (
                    <div className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-sm text-stone-400 dark:border-stone-800 dark:text-stone-500">
                      Loading available slots…
                    </div>
                  ) : availableSlots.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-sm text-stone-400 dark:border-stone-800 dark:text-stone-500">
                      No open slots on {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}.
                      Either your availability windows don't cover this day, or all 30-min chunks are already booked.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                      {availableSlots.map((slot) => {
                        const selected = selectedSlot?.start === slot.start && selectedSlot?.end === slot.end;
                        return (
                          <button
                            key={`${slot.start}-${slot.end}`}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-medium transition-all ${
                              selected
                                ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                                : "border-stone-200 bg-white hover:bg-stone-50 dark:border-stone-800 dark:bg-stone-950 dark:hover:bg-stone-900 text-stone-700 dark:text-stone-300"
                            }`}
                          >
                            <Clock className="h-3.5 w-3.5" />
                            {slot.start} – {slot.end}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Note */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200">
                  Note to the learner (optional)
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Apologies for the change — does this new slot work for you?"
                  rows={3}
                  maxLength={500}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none placeholder:text-stone-400 focus:border-stone-900 dark:border-stone-800 dark:bg-stone-950 dark:focus:border-stone-100 dark:text-stone-100"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              )}

              <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedDate || !selectedSlot}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Postponing..." : "Postpone Session"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
