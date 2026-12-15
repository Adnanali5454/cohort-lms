"use client";

import { useState } from "react";
import { X, MessageSquare } from "lucide-react";

interface Props {
  sessionId: string;
  sessionTitle: string;
  onClose: () => void;
  onSubmitted: (sessionId: string) => void;
}

function RatingRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">{label}</p>
      <div className="flex flex-wrap items-center gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
              n <= value
                ? "bg-indigo-600 text-white"
                : "bg-stone-100 text-stone-500 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700"
            }`}
          >
            {n}
          </button>
        ))}
        <span className="ml-2 text-xs text-stone-400">{value > 0 ? `${value}/10` : ""}</span>
      </div>
    </div>
  );
}

export function MentorSessionFeedbackModal({ sessionId, sessionTitle, onClose, onSubmitted }: Props) {
  const [sessionRating, setSessionRating] = useState(0);
  const [engagement, setEngagement] = useState(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isValid = sessionRating > 0 && engagement > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "session",
          targetId: sessionId,
          rating: sessionRating,
          comment: notes.trim() || undefined,
          // Mentor-specific keys so this never mixes into the learner-based
          // CSAT / NSAT / mentor-rating aggregates.
          answers: {
            mentorSessionRating: sessionRating,
            mentorEngagement: engagement,
            mentorNotes: notes.trim() || null,
          },
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to submit feedback");
      }
      onSubmitted(sessionId);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl dark:bg-stone-900">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-stone-200 bg-white px-6 py-4 dark:border-stone-700 dark:bg-stone-900">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-indigo-500" />
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                Session Feedback
              </h2>
            </div>
            <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400 line-clamp-1">
              {sessionTitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-4 shrink-0 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-5">
          <RatingRow
            label="1. Overall, how did this session go? *"
            value={sessionRating}
            onChange={setSessionRating}
          />
          <RatingRow
            label="2. How engaged were the learners? *"
            value={engagement}
            onChange={setEngagement}
          />
          <div>
            <p className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">
              3. Notes / blockers <span className="font-normal text-stone-400">(optional)</span>
            </p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Anything worth flagging about this session…"
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-indigo-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            />
          </div>

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid || submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit Feedback"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
