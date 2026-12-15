"use client";

import { useState, useEffect, useRef } from "react";
import { X, BookOpen, Users, Paperclip, Loader2, XCircle } from "lucide-react";

interface CourseOption {
  id: string;
  title: string;
}

interface CohortOption {
  id: string;
  name: string;
  courseName?: string;
}

interface AdminAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    cohortId?: string;
    cohortIds?: string[];
    courseId?: string;
    title: string;
    description: string;
    dueDate: string;
    maxScore: number;
    submissionType: string;
    attachmentUrls: string[];
  }) => void;
  assignment?: {
    id: string;
    title: string;
    description: string | null;
    dueDate: string;
    maxScore: number;
    submissionType: string;
    cohort?: { id: string; name: string } | null;
    course?: { id: string; title: string } | null;
  } | null;
  courses: CourseOption[];
  cohorts: CohortOption[];
}

export function AdminAssignmentModal({
  isOpen,
  onClose,
  onSubmit,
  assignment,
  courses,
  cohorts,
}: AdminAssignmentModalProps) {
  const [scopeType, setScopeType] = useState<"cohort" | "course">("cohort");
  const [formData, setFormData] = useState({
    cohortId: "",
    courseId: "",
    title: "",
    description: "",
    dueDate: "",
    maxScore: 100 as number | string,
    submissionType: "link",
  });
  const [selectedCohortIds, setSelectedCohortIds] = useState<string[]>([]);
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (assignment) {
      const hasCourse = !!assignment.course && !assignment.cohort;
      setScopeType(hasCourse ? "course" : "cohort");
      setFormData({
        cohortId: assignment.cohort?.id ?? "",
        courseId: assignment.course?.id ?? "",
        title: assignment.title,
        description: assignment.description ?? "",
        dueDate: assignment.dueDate
          ? new Date(assignment.dueDate).toISOString().split("T")[0]
          : "",
        maxScore: assignment.maxScore,
        submissionType: assignment.submissionType,
      });
    } else {
      setSelectedCohortIds([]);
      setAttachmentUrls([]);
      setScopeType("cohort");
      setFormData({
        cohortId: "",
        courseId: "",
        title: "",
        description: "",
        dueDate: "",
        maxScore: 100,
        submissionType: "link",
      });
    }
    setErrors({});
  }, [assignment, isOpen]);

  const handleFileUpload = async (files: FileList) => {
    setUploadingFiles(true);
    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const presignRes = await fetch(
          `/api/upload/presign?fileName=${encodeURIComponent(file.name)}&contentType=${encodeURIComponent(file.type)}&uploadType=content_file`
        );
        if (!presignRes.ok) continue;
        const { uploadUrl, finalUrl } = await presignRes.json();
        const fileUrl = finalUrl;
        const putRes = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
        if (putRes.ok) uploaded.push(fileUrl);
      } catch (e) {
        console.error("Upload failed", e);
      }
    }
    setAttachmentUrls((prev) => [...prev, ...uploaded]);
    setUploadingFiles(false);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (scopeType === "cohort" && !assignment && selectedCohortIds.length === 0)
      newErrors.scope = "Please select at least one cohort";
    if (scopeType === "cohort" && assignment && !formData.cohortId)
      newErrors.scope = "Please select a cohort";
    if (scopeType === "course" && !formData.courseId)
      newErrors.scope = "Please select a course";
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.dueDate) newErrors.dueDate = "Due date is required";
    const score =
      typeof formData.maxScore === "string"
        ? parseInt(formData.maxScore) || 0
        : formData.maxScore;
    if (score <= 0) newErrors.maxScore = "Max score must be greater than 0";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const score =
      typeof formData.maxScore === "string"
        ? parseInt(formData.maxScore) || 100
        : formData.maxScore;
    onSubmit({
      ...(scopeType === "cohort"
        ? assignment
          ? { cohortId: formData.cohortId }
          : { cohortIds: selectedCohortIds }
        : { courseId: formData.courseId }),
      title: formData.title,
      description: formData.description,
      dueDate: formData.dueDate,
      maxScore: score,
      submissionType: formData.submissionType,
      attachmentUrls,
    });
  };

  if (!isOpen) return null;

  const inputClass = (field: string) =>
    `w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
      errors[field]
        ? "border-red-500"
        : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {assignment ? "Edit Assignment" : "Create Assignment"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Scope Toggle */}
          {!assignment && (
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Assign To
              </label>
              <div className="flex rounded-lg border border-stone-300 p-1 dark:border-stone-700">
                <button
                  type="button"
                  onClick={() => setScopeType("cohort")}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    scopeType === "cohort"
                      ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                      : "text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Cohort
                </button>
                <button
                  type="button"
                  onClick={() => setScopeType("course")}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    scopeType === "course"
                      ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                      : "text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  Course
                </button>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                {scopeType === "cohort"
                  ? "Assign to a specific cohort (group of learners)"
                  : "Assign to all learners enrolled in a course"}
              </p>
            </div>
          )}

          {/* Cohort or Course selector */}
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {scopeType === "cohort" ? "Cohort" : "Course"}
            </label>
            {scopeType === "cohort" ? (
              assignment ? (
                <select
                  value={formData.cohortId}
                  onChange={(e) => setFormData({ ...formData, cohortId: e.target.value })}
                  disabled
                  className={inputClass("scope")}
                >
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}{c.courseName ? ` — ${c.courseName}` : ""}</option>
                  ))}
                </select>
              ) : (
                <div>
                  {/* Selected cohort chips */}
                  {selectedCohortIds.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {selectedCohortIds.map((id) => {
                        const c = cohorts.find((c) => c.id === id);
                        return c ? (
                          <span key={id} className="flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                            {c.name}
                            <button type="button" onClick={() => setSelectedCohortIds((prev) => prev.filter((x) => x !== id))}
                              className="rounded-full p-0.5 hover:bg-stone-200 dark:hover:bg-stone-700">
                              <XCircle className="h-3 w-3" />
                            </button>
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                  <select
                    value=""
                    onChange={(e) => {
                      const id = e.target.value;
                      if (id && !selectedCohortIds.includes(id))
                        setSelectedCohortIds((prev) => [...prev, id]);
                    }}
                    className={inputClass("scope")}
                  >
                    <option value="">Add cohort…</option>
                    {cohorts.filter((c) => !selectedCohortIds.includes(c.id)).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.courseName ? ` — ${c.courseName}` : ""}</option>
                    ))}
                  </select>
                </div>
              )
            ) : (
              <select
                value={formData.courseId}
                onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                disabled={!!assignment}
                className={inputClass("scope")}
              >
                <option value="">Select a course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            )}
            {errors.scope && (
              <p className="mt-1 text-xs text-red-500">{errors.scope}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Assignment Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className={inputClass("title")}
              placeholder="e.g., Build a REST API"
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
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={3}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              placeholder="Describe the assignment requirements"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) =>
                  setFormData({ ...formData, dueDate: e.target.value })
                }
                className={inputClass("dueDate")}
              />
              {errors.dueDate && (
                <p className="mt-1 text-xs text-red-500">{errors.dueDate}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Max Score
              </label>
              <input
                type="number"
                min="1"
                value={formData.maxScore}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    maxScore:
                      e.target.value === "" ? "" : parseInt(e.target.value),
                  })
                }
                className={inputClass("maxScore")}
              />
              {errors.maxScore && (
                <p className="mt-1 text-xs text-red-500">{errors.maxScore}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Submission Type
            </label>
            <select
              value={formData.submissionType}
              onChange={(e) =>
                setFormData({ ...formData, submissionType: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
            >
              <option value="link">Link (GitHub, CodeSandbox, etc.)</option>
              <option value="file">File Upload</option>
              <option value="text">Text Response</option>
            </select>
          </div>

          {/* File Attachments */}
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Question Attachments <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            {attachmentUrls.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {attachmentUrls.map((url, i) => {
                  const name = url.split("/").pop() || `File ${i + 1}`;
                  return (
                    <span key={i} className="flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      <Paperclip className="h-3 w-3" />
                      {decodeURIComponent(name).slice(0, 30)}
                      <button type="button" onClick={() => setAttachmentUrls((prev) => prev.filter((_, j) => j !== i))}
                        className="rounded-full p-0.5 hover:bg-blue-100 dark:hover:bg-blue-800">
                        <XCircle className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingFiles}
              className="flex items-center gap-2 rounded-lg border border-dashed border-stone-300 px-3 py-2 text-sm text-stone-600 hover:border-stone-400 hover:bg-stone-50 disabled:opacity-50 dark:border-stone-600 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              {uploadingFiles ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
              {uploadingFiles ? "Uploading..." : "Attach files (PDF, DOC, DOCX, PNG, JPG)"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg"
              onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
              className="hidden"
            />
          </div>

          <div className="flex gap-3 pt-2">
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
              {assignment ? "Update" : "Create"} Assignment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
