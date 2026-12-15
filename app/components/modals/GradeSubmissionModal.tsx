"use client";

import { useState, useEffect } from "react";
import { X, ExternalLink } from "lucide-react";
import type { Submission } from "@/app/lib/store";

interface GradeSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (id: string, score: number, feedback: string) => void;
  submission: Submission | null;
  maxScore?: number;
}

export function GradeSubmissionModal({
  isOpen,
  onClose,
  onSubmit,
  submission,
  maxScore = 100,
}: GradeSubmissionModalProps) {
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (submission) {
      setScore(submission.score || 0);
      setFeedback(submission.feedback || "");
    } else {
      setScore(0);
      setFeedback("");
    }
    setErrors({});
  }, [submission, isOpen]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (score < 0) newErrors.score = "Score cannot be negative";
    if (score > maxScore) newErrors.score = `Score cannot exceed ${maxScore}`;
    if (!feedback.trim()) newErrors.feedback = "Feedback is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate() && submission) {
      onSubmit(submission.id, score, feedback);
      onClose();
    }
  };

  if (!isOpen || !submission) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Grade Submission
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Submission Info */}
        <div className="mb-6 rounded-lg border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-800/50">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {submission.learnerName}
            </span>
            <span className="text-xs text-stone-500">
              Submitted {new Date(submission.submittedAt).toLocaleDateString()}
            </span>
          </div>
          <p className="mb-2 text-sm text-stone-600 dark:text-stone-400">
            {submission.assignmentTitle}
          </p>
          {submission.submissionUrl && (
            <a
              href={submission.submissionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline dark:text-blue-400"
            >
              View Submission
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Score (out of {maxScore})
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max={maxScore}
                value={score}
                onChange={(e) => setScore(parseInt(e.target.value) || 0)}
                className={`w-24 rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                  errors.score
                    ? "border-red-500"
                    : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                }`}
              />
              <span className="text-sm text-stone-500">/ {maxScore}</span>
              <div className="ml-auto flex gap-1">
                {[25, 50, 75, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setScore(Math.round((preset / 100) * maxScore))}
                    className="rounded border border-stone-300 px-2 py-1 text-xs hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
            {errors.score && (
              <p className="mt-1 text-xs text-red-500">{errors.score}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Feedback
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.feedback
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="Provide constructive feedback for the learner..."
            />
            {errors.feedback && (
              <p className="mt-1 text-xs text-red-500">{errors.feedback}</p>
            )}
          </div>

          {/* Quick Feedback Templates */}
          <div>
            <p className="mb-2 text-xs font-medium text-stone-500 dark:text-stone-400">
              QUICK FEEDBACK
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                "Excellent work!",
                "Good effort, needs improvement.",
                "Please review the requirements.",
                "Well structured code.",
              ].map((template) => (
                <button
                  key={template}
                  type="button"
                  onClick={() => setFeedback((prev) => (prev ? `${prev} ${template}` : template))}
                  className="rounded border border-stone-300 px-2 py-1 text-xs hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  {template}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-neutral-100 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Submit Grade
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
