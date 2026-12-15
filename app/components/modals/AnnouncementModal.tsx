"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";

interface CohortOption {
  id: string;
  name: string;
}

interface AnnouncementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { cohortId: string; title: string; content: string; authorId: string; authorName: string }) => void;
  cohorts: CohortOption[];
  defaultCohortId?: string;
  authorId: string;
  authorName: string;
  title?: string;
}

export function AnnouncementModal({
  isOpen,
  onClose,
  onSubmit,
  cohorts,
  defaultCohortId,
  authorId,
  authorName,
  title = "Create Announcement",
}: AnnouncementModalProps) {
  const [formData, setFormData] = useState({
    cohortId: "",
    title: "",
    content: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setFormData({
      cohortId: defaultCohortId || cohorts[0]?.id || "",
      title: "",
      content: "",
    });
    setErrors({});
  }, [isOpen, cohorts, defaultCohortId]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.cohortId) newErrors.cohortId = "Cohort is required";
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.content.trim()) newErrors.content = "Content is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({
        ...formData,
        authorId,
        authorName,
      });
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Cohort
            </label>
            <select
              value={formData.cohortId}
              onChange={(e) => setFormData({ ...formData, cohortId: e.target.value })}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.cohortId
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
            >
              <option value="">Select a cohort</option>
              {cohorts.map((cohort) => (
                <option key={cohort.id} value={cohort.id}>
                  {cohort.name}
                </option>
              ))}
            </select>
            {errors.cohortId && (
              <p className="mt-1 text-xs text-red-500">{errors.cohortId}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Announcement Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.title
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="e.g., Holiday Schedule Update"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-500">{errors.title}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Content
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={4}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.content
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="Write your announcement message..."
            />
            {errors.content && (
              <p className="mt-1 text-xs text-red-500">{errors.content}</p>
            )}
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
              Post Announcement
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
