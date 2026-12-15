"use client";

import { useState } from "react";
import { X, Star } from "lucide-react";

interface Props {
  sessionId: string;
  sessionTitle: string;
  onClose: () => void;
  onSubmitted: (sessionId: string) => void;
}

interface Answers {
  npsClass: number;
  npsLms: number;
  facultyApproachable: number;
  mentorClarity: number;
  suggestions: string;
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
      <div className="flex items-center gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
              n <= value
                ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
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

export function SessionFeedbackModal({ sessionId, sessionTitle, onClose, onSubmitted }: Props) {
  const [answers, setAnswers] = useState<Answers>({
    npsClass: 0,
    npsLms: 0,
    facultyApproachable: 0,
    mentorClarity: 0,
    suggestions: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Q1–Q4 mandatory; Q5 optional
  const isValid =
    answers.npsClass > 0 &&
    answers.npsLms > 0 &&
    answers.facultyApproachable > 0 &&
    answers.mentorClarity > 0;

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
          rating: answers.npsClass,
          comment: answers.suggestions.trim() || undefined,
          answers: {
            npsClass: answers.npsClass,
            npsLms: answers.npsLms,
            facultyApproachable: answers.facultyApproachable,
            mentorClarity: answers.mentorClarity,
            suggestions: answers.suggestions.trim() || null,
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
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-stone-200 bg-white px-6 py-4 dark:border-stone-700 dark:bg-stone-900">
          <div>
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500" />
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-5">
          {/* Q1 */}
          <RatingRow
            label="1. How likely are you to recommend this UI/UX Design class to a friend or colleague? *"
            value={answers.npsClass}
            onChange={(v) => setAnswers((a) => ({ ...a, npsClass: v }))}
          />

          {/* Q2 */}
          <RatingRow
            label="2. How likely are you to recommend the learning experience on this platform (LMS, sessions, support)? *"
            value={answers.npsLms}
            onChange={(v) => setAnswers((a) => ({ ...a, npsLms: v }))}
          />

          {/* Q3 */}
          <RatingRow
            label="3. How approachable was the faculty when you needed help? *"
            value={answers.facultyApproachable}
            onChange={(v) => setAnswers((a) => ({ ...a, facultyApproachable: v }))}
          />

          {/* Q4 */}
          <RatingRow
            label="4. How clearly did the mentor explain the concepts in today's session? *"
            value={answers.mentorClarity}
            onChange={(v) => setAnswers((a) => ({ ...a, mentorClarity: v }))}
          />

          {/* Q5 — optional */}
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-stone-300">
              5. Any suggestions or feedback to help us improve future sessions?
            </label>
            <textarea
              value={answers.suggestions}
              onChange={(e) => setAnswers((a) => ({ ...a, suggestions: e.target.value }))}
              rows={3}
              placeholder="Share your thoughts..."
              className="w-full resize-none rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:border-stone-400 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={!isValid || submitting}
              className="flex-1 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              {submitting ? "Submitting..." : "Submit Feedback"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
