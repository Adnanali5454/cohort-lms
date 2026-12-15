"use client";

import React, { useState, useEffect } from "react";
import { X, Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, User } from "lucide-react";
import { useAppStore } from "@/app/lib/store";
import {
  expandWindowsToSlots,
  subtractBookedSlots,
  type BookedRange,
} from "@/app/lib/review-slots";

interface Mentor {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  mentorProfile?: {
    availabilityJson: any;
  } | null;
}

interface RequestReviewSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  cohortId: string;
  cohortName: string;
  mentor: Mentor | null;
  onSuccess?: () => void;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export function RequestReviewSessionModal({
  isOpen,
  onClose,
  cohortId,
  cohortName,
  mentor,
  onSuccess
}: RequestReviewSessionModalProps) {
  const { showToast } = useAppStore();
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{ start: string; end: string } | null>(null);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Booked time ranges for this mentor — pulled lazily when the learner
  // picks a date, so the picker only shows 30-min slots that aren't taken.
  const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Month navigation state
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());

  // Reset selection on open/close
  useEffect(() => {
    if (isOpen) {
      setSelectedDate(null);
      setSelectedSlot(null);
      setNote("");
      setBookedRanges([]);
      setCurrentYear(today.getFullYear());
      setCurrentMonth(today.getMonth());
    }
  }, [isOpen]);

  // Fetch mentor's existing bookings for the selected date so we can
  // strike out 30-min slots that are already taken.
  useEffect(() => {
    if (!isOpen || !selectedDate || !mentor) {
      setBookedRanges([]);
      return;
    }
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const d = String(selectedDate.getDate()).padStart(2, "0");
    const dayStr = `${y}-${m}-${d}`;
    const params = new URLSearchParams({
      sessionType: "review",
      mentorId: mentor.id,
      from: dayStr,
      to: dayStr,
      limit: "200",
    });
    setLoadingSlots(true);
    fetch(`/api/sessions?${params}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((body) => {
        // Endpoint returns paginatedResponse → { data: [...], pagination }.
        const list = body?.data ?? [];
        setBookedRanges(
          list.map((s: { scheduledAt: string; duration: number }) => ({
            scheduledAt: s.scheduledAt,
            duration: s.duration,
          }))
        );
      })
      .catch(() => setBookedRanges([]))
      .finally(() => setLoadingSlots(false));
  }, [isOpen, selectedDate, mentor]);

  if (!isOpen || !mentor) return null;

  // Calendar Helpers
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

  const handleDateSelect = (day: number) => {
    const d = new Date(currentYear, currentMonth, day);
    setSelectedDate(d);
    setSelectedSlot(null);
  };

  // Expand the mentor's availability windows for the selected weekday into
  // 30-minute bookable slots, then subtract any slots that overlap with
  // their existing review-session bookings on that day.
  let availableSlots: Array<{ start: string; end: string }> = [];
  if (selectedDate) {
    const dayName = WEEKDAYS[selectedDate.getDay()];
    const availability = mentor.mentorProfile?.availabilityJson || {};
    const windows = availability[dayName] || [];
    const allSlots = expandWindowsToSlots(windows, 30);
    availableSlots = subtractBookedSlots(allSlots, bookedRanges, selectedDate);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) {
      showToast({ type: "error", title: "Selection Required", message: "Please select a date and slot" });
      return;
    }

    // Construct the scheduledAt date object.
    // selectedSlot.start is "HH:MM" (24h). Compute duration from end - start.
    const [startH, startM] = selectedSlot.start.split(":").map(Number);
    const [endH, endM] = selectedSlot.end.split(":").map(Number);
    const scheduledAt = new Date(selectedDate);
    scheduledAt.setHours(startH, startM, 0, 0);
    const durationMinutes = (endH * 60 + endM) - (startH * 60 + startM);

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // Title is ignored server-side for review sessions; passed only to
          // satisfy the required-fields check. Real title is derived at render.
          title: "Review session",
          description: note.trim() || `Review session for cohort ${cohortName}`,
          scheduledAt: scheduledAt.toISOString(),
          duration: durationMinutes > 0 ? durationMinutes : 60,
          sessionType: "review",
          mentorId: mentor.id,
          cohortId: cohortId,
          sendScheduleEmail: true,
          sendReminder: true,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to submit request");
      }

      showToast({ type: "success", title: "Session Requested", message: "Review session requested successfully" });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      showToast({ type: "error", title: "Request Failed", message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDateSelected = (day: number) => {
    return (
      selectedDate !== null &&
      selectedDate.getDate() === day &&
      selectedDate.getMonth() === currentMonth &&
      selectedDate.getFullYear() === currentYear
    );
  };

  // Review sessions can only be requested for tomorrow or later — same-day
  // requests are disallowed. So "isPast" here covers any day before tomorrow.
  const isDateInPast = (day: number) => {
    const d = new Date(currentYear, currentMonth, day, 23, 59, 59, 999);
    const tomorrow = new Date(today);
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return d < tomorrow;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl transition-all dark:bg-stone-900 border border-stone-200 dark:border-stone-850">
        
        {/* Header */}
        <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-stone-800 dark:text-stone-200" />
              Request Review Session
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Pick an available slot from tomorrow onwards.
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

        {/* Mentor Info */}
        <div className="mb-5 flex items-center gap-3.5 rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 dark:border-stone-800 dark:bg-stone-950/20">
          {mentor.avatarUrl ? (
            <img
              src={mentor.avatarUrl}
              alt={mentor.name}
              className="h-10 w-10 rounded-full object-cover border border-stone-200 dark:border-stone-800"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              <User className="h-5 w-5" />
            </div>
          )}
          <div>
            <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              {mentor.name}
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Your Mentor &middot; {mentor.email}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Calendar Picker */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-stone-800 dark:text-stone-200">
              Select Date
            </label>
            <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800 bg-white dark:bg-stone-950/30">
              {/* Calendar Header */}
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {MONTHS[currentMonth]} {currentYear}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    disabled={currentYear === today.getFullYear() && currentMonth === today.getMonth()}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50 disabled:opacity-30 disabled:hover:bg-transparent dark:border-stone-800 dark:text-stone-400 dark:hover:bg-stone-900"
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

              {/* Days label */}
              <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-400 dark:text-stone-500">
                {DAYS.map((day) => (
                  <span key={day} className="py-1">{day}</span>
                ))}
              </div>

              {/* Days grid */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayIndex }).map((_, idx) => (
                  <div key={`empty-${idx}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const isPast = isDateInPast(day);
                  const isSelected = isDateSelected(day);

                  return (
                    <button
                      key={`day-${day}`}
                      type="button"
                      disabled={isPast}
                      onClick={() => handleDateSelect(day)}
                      className={`h-9 w-9 mx-auto flex items-center justify-center rounded-lg text-xs font-medium transition-all ${
                        isSelected
                          ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 font-semibold"
                          : isPast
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

          {/* Time Slot Picker */}
          {selectedDate && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-stone-800 dark:text-stone-200">
                Select Time Slot (30 min each)
              </label>
              {loadingSlots ? (
                <div className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-sm text-stone-400 dark:border-stone-800 dark:text-stone-500">
                  Loading available slots…
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-sm text-stone-400 dark:border-stone-800 dark:text-stone-500">
                  No open slots on {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}. Try a different date.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlot?.start === slot.start && selectedSlot?.end === slot.end;
                    return (
                      <button
                        key={`${slot.start}-${slot.end}`}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-medium transition-all ${
                          isSelected
                            ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                            : "border-stone-200 bg-white hover:bg-stone-50 dark:border-stone-850 dark:bg-stone-950 dark:hover:bg-stone-900 text-stone-700 dark:text-stone-300"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {slot.start} - {slot.end}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Note Input */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200">
              Optional Note
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tell your mentor what topics or assignments you'd like to review during this session..."
              rows={3}
              maxLength={500}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors placeholder:text-stone-400 focus:border-stone-900 dark:border-stone-800 dark:bg-stone-950 dark:focus:border-stone-100 dark:text-stone-100"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-2 border-t border-stone-100 dark:border-stone-850">
            <button
              type="submit"
              disabled={isSubmitting || !selectedDate || !selectedSlot}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Request Review Session
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
