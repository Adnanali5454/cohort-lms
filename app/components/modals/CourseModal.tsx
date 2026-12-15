"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { Course } from "@/app/lib/store";

interface CourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Course, "id" | "createdAt" | "activeCohorts" | "totalLearners">) => void;
  course?: Course | null;
  title?: string;
}

export function CourseModal({
  isOpen,
  onClose,
  onSubmit,
  course,
  title = "Add Course",
}: CourseModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: "",
    type: "live" as Course["type"],
    moduleCount: 0,
    assignmentCount: 0,
    assessmentCount: 0,
    certificateEnabled: true,
    status: "draft" as Course["status"],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (course) {
      setFormData({
        title: course.title,
        description: course.description,
        duration: course.duration,
        type: course.type,
        moduleCount: course.moduleCount,
        assignmentCount: course.assignmentCount,
        assessmentCount: course.assessmentCount,
        certificateEnabled: course.certificateEnabled,
        status: course.status,
      });
    } else {
      setFormData({
        title: "",
        description: "",
        duration: "",
        type: "live",
        moduleCount: 0,
        assignmentCount: 0,
        assessmentCount: 0,
        certificateEnabled: true,
        status: "draft",
      });
    }
    setErrors({});
  }, [course, isOpen]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.description.trim()) newErrors.description = "Description is required";
    if (!formData.duration.trim()) newErrors.duration = "Duration is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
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
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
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
              Course Title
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
              placeholder="e.g., Full Stack Web Development"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-500">{errors.title}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.description
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="Describe what learners will gain from this course"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-500">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Duration
              </label>
              <input
                type="text"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                  errors.duration
                    ? "border-red-500"
                    : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                }`}
                placeholder="e.g., 12 weeks"
              />
              {errors.duration && (
                <p className="mt-1 text-xs text-red-500">{errors.duration}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value as Course["type"] })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              >
                <option value="live">Live</option>
                <option value="hybrid">Hybrid</option>
                <option value="recorded">Recorded</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Modules
              </label>
              <input
                type="number"
                min="0"
                value={formData.moduleCount}
                onChange={(e) =>
                  setFormData({ ...formData, moduleCount: parseInt(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Assignments
              </label>
              <input
                type="number"
                min="0"
                value={formData.assignmentCount}
                onChange={(e) =>
                  setFormData({ ...formData, assignmentCount: parseInt(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Assessments
              </label>
              <input
                type="number"
                min="0"
                value={formData.assessmentCount}
                onChange={(e) =>
                  setFormData({ ...formData, assessmentCount: parseInt(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as Course["status"] })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                <input
                  type="checkbox"
                  checked={formData.certificateEnabled}
                  onChange={(e) =>
                    setFormData({ ...formData, certificateEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300"
                />
                Enable Certificate
              </label>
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
              {course ? "Update" : "Create"} Course
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
