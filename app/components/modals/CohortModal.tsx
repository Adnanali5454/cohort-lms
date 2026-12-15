"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { Cohort, Course, User } from "@/app/lib/store";

interface CohortModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Cohort, "id" | "averageProgress" | "averageAttendance" | "learnerCount">) => void;
  cohort?: Cohort | null;
  courses: Course[];
  mentors: User[];
  title?: string;
}

export function CohortModal({
  isOpen,
  onClose,
  onSubmit,
  cohort,
  courses,
  mentors,
  title = "Add Cohort",
}: CohortModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    courseId: "",
    courseName: "",
    mentorId: "",
    mentorName: "",
    startDate: "",
    endDate: "",
    status: "upcoming" as Cohort["status"],
    maxLearners: 30,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (cohort) {
      setFormData({
        name: cohort.name,
        courseId: cohort.courseId,
        courseName: cohort.courseName,
        mentorId: cohort.mentorId,
        mentorName: cohort.mentorName,
        startDate: cohort.startDate,
        endDate: cohort.endDate,
        status: cohort.status,
        maxLearners: cohort.maxLearners,
      });
    } else {
      setFormData({
        name: "",
        courseId: courses[0]?.id || "",
        courseName: courses[0]?.title || "",
        mentorId: mentors[0]?.id || "",
        mentorName: mentors[0]?.name || "",
        startDate: "",
        endDate: "",
        status: "upcoming",
        maxLearners: 30,
      });
    }
    setErrors({});
  }, [cohort, isOpen, courses, mentors]);

  const handleCourseChange = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    setFormData({
      ...formData,
      courseId,
      courseName: course?.title || "",
    });
  };

  const handleMentorChange = (mentorId: string) => {
    const mentor = mentors.find((m) => m.id === mentorId);
    setFormData({
      ...formData,
      mentorId,
      mentorName: mentor?.name || "",
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.courseId) newErrors.courseId = "Course is required";
    if (!formData.mentorId) newErrors.mentorId = "Mentor is required";
    if (!formData.startDate) newErrors.startDate = "Start date is required";
    if (!formData.endDate) newErrors.endDate = "End date is required";
    if (formData.startDate && formData.endDate && formData.startDate >= formData.endDate) {
      newErrors.endDate = "End date must be after start date";
    }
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
              Cohort Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.name
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="e.g., FSWD Batch 2024-A"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-500">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Course
            </label>
            <select
              value={formData.courseId}
              onChange={(e) => handleCourseChange(e.target.value)}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.courseId
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
            {errors.courseId && (
              <p className="mt-1 text-xs text-red-500">{errors.courseId}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Mentor
            </label>
            <select
              value={formData.mentorId}
              onChange={(e) => handleMentorChange(e.target.value)}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.mentorId
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
            >
              <option value="">Select a mentor</option>
              {mentors.map((mentor) => (
                <option key={mentor.id} value={mentor.id}>
                  {mentor.name}
                </option>
              ))}
            </select>
            {errors.mentorId && (
              <p className="mt-1 text-xs text-red-500">{errors.mentorId}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Start Date
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                  errors.startDate
                    ? "border-red-500"
                    : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                }`}
              />
              {errors.startDate && (
                <p className="mt-1 text-xs text-red-500">{errors.startDate}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                End Date
              </label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                  errors.endDate
                    ? "border-red-500"
                    : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                }`}
              />
              {errors.endDate && (
                <p className="mt-1 text-xs text-red-500">{errors.endDate}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Max Learners
              </label>
              <input
                type="number"
                min="1"
                value={formData.maxLearners}
                onChange={(e) =>
                  setFormData({ ...formData, maxLearners: parseInt(e.target.value) || 30 })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as Cohort["status"] })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              >
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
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
              {cohort ? "Update" : "Create"} Cohort
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
