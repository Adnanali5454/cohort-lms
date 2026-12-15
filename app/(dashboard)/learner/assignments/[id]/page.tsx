"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Clock,
  Calendar,
  FileText,
  Link as LinkIcon,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface AssignmentData {
  assignment: {
    id: string;
    title: string;
    description: string | null;
    dueDate: string;
    maxScore: number;
    submissionType: string;
    status: string;
    attachmentUrls: string[];
    cohort: { id: string; name: string } | null;
    course: { id: string; title: string } | null;
    mentor: { id: string; name: string; avatarUrl: string | null } | null;
  };
  submission: {
    id: string;
    content: string | null;
    fileUrl: string | null;
    submittedAt: string;
    status: string;
    score: number | null;
    feedback: string | null;
    gradedAt: string | null;
  } | null;
  canSubmit: boolean;
  canResubmit: boolean;
}

export default function AssignmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const assignmentId = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [data, setData] = useState<AssignmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Form state
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    async function fetchAssignment() {
      try {
        const res = await fetch(`/api/learner/assignments/${assignmentId}`);
        if (res.ok) {
          const assignmentData = await res.json();
          setData(assignmentData);
          if (assignmentData.submission) {
            setContent(assignmentData.submission.content || "");
          }
        }
      } catch (error) {
        console.error("Failed to fetch assignment:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAssignment();
  }, [assignmentId]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/png",
        "image/jpeg",
      ];
      if (!allowedTypes.includes(file.type)) {
        alert("Invalid file type. Please upload PDF, DOC, DOCX, PNG, or JPG files.");
        return;
      }
      // Validate file size (25MB)
      if (file.size > 25 * 1024 * 1024) {
        alert("File too large. Maximum size is 25MB.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async () => {
    if (!data) return;

    setSubmitting(true);
    try {
      let fileUrl: string | null = null;

      // Upload file if selected
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("type", "assignment_submission");
        formData.append("referenceId", assignmentId);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error("Failed to upload file");
        }

        const uploadData = await uploadRes.json();
        fileUrl = uploadData.file.url;
      }

      // Submit assignment
      const submitRes = await fetch(`/api/learner/assignments/${assignmentId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content || null,
          fileUrl,
        }),
      });

      if (!submitRes.ok) {
        const error = await submitRes.json();
        throw new Error(error.error || "Failed to submit assignment");
      }

      // Refresh data
      const refreshRes = await fetch(`/api/learner/assignments/${assignmentId}`);
      if (refreshRes.ok) {
        const refreshedData = await refreshRes.json();
        setData(refreshedData);
      }

      setShowSubmitModal(false);
      setSelectedFile(null);
    } catch (error) {
      console.error("Submit error:", error);
      alert(error instanceof Error ? error.message : "Failed to submit assignment");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "graded":
        return "text-green-600 dark:text-green-400";
      case "submitted":
        return "text-blue-600 dark:text-blue-400";
      case "overdue":
        return "text-red-600 dark:text-red-400";
      default:
        return "text-yellow-600 dark:text-yellow-400";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-stone-500">Assignment not found</p>
      </div>
    );
  }

  const isPastDue = new Date() > new Date(data.assignment.dueDate);

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.push("/learner/assignments")}
        className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Assignments
      </button>

      {/* Assignment Header */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${
                    data.assignment.status === "graded"
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : data.assignment.status === "submitted"
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                      : data.assignment.status === "overdue"
                      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                  }`}
                >
                  {data.assignment.status}
                </span>
                {data.assignment.course && (
                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    {data.assignment.course.title}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {data.assignment.title}
              </h1>
            </div>
            {data.submission?.score !== null && data.submission && (
              <div className="text-right">
                <p className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
                  {data.submission.score}
                </p>
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  / {data.assignment.maxScore} points
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-stone-500 dark:text-stone-400">
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Due: {new Date(data.assignment.dueDate).toLocaleString()}
            </span>
            <span className="flex items-center gap-1">
              {data.assignment.submissionType === "file" ? (
                <FileText className="h-4 w-4" />
              ) : (
                <LinkIcon className="h-4 w-4" />
              )}
              {data.assignment.submissionType} submission
            </span>
            <span className="flex items-center gap-1">
              <ClipboardList className="h-4 w-4" />
              {data.assignment.maxScore} points
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Instructions
              </h2>
              <div className="prose prose-stone dark:prose-invert max-w-none">
                {data.assignment.description ? (
                  <p className="whitespace-pre-wrap text-stone-600 dark:text-stone-400">
                    {data.assignment.description}
                  </p>
                ) : (
                  <p className="text-stone-400 dark:text-stone-500">
                    No instructions provided.
                  </p>
                )}
              </div>

              {data.assignment.attachmentUrls?.length > 0 && (
                <div className="mt-4 border-t border-stone-100 pt-4 dark:border-stone-800">
                  <h3 className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">Attachments</h3>
                  <div className="flex flex-wrap gap-2">
                    {data.assignment.attachmentUrls.map((url, i) => {
                      const name = decodeURIComponent(url.split("/").pop() || `File ${i + 1}`);
                      return (
                        <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800">
                          <FileText className="h-3.5 w-3.5" />
                          {name.slice(0, 40)}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Submission Section */}
            {data.submission && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    Your Submission
                  </h2>
                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    Submitted {new Date(data.submission.submittedAt).toLocaleString()}
                  </span>
                </div>

                {data.submission.fileUrl && (
                  <div className="mb-4">
                    <a
                      href={data.submission.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-lg border border-stone-200 p-3 text-sm text-blue-600 hover:bg-stone-50 dark:border-stone-700 dark:text-blue-400 dark:hover:bg-stone-800"
                    >
                      <FileText className="h-4 w-4" />
                      View submitted file
                    </a>
                  </div>
                )}

                {data.submission.content && (
                  <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                    {data.assignment.submissionType === "link" ? (
                      <a
                        href={data.submission.content}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 underline hover:text-blue-700 dark:text-blue-400 break-all"
                      >
                        {data.submission.content}
                      </a>
                    ) : (
                      <p className="whitespace-pre-wrap text-sm text-stone-600 dark:text-stone-400">
                        {data.submission.content}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Feedback Section */}
            {data.submission?.feedback && (
              <div className="rounded-xl border border-green-200 bg-green-50 p-6 dark:border-green-900 dark:bg-green-900/20">
                <h2 className="mb-4 text-lg font-semibold text-green-900 dark:text-green-100">
                  Mentor Feedback
                </h2>
                <p className="whitespace-pre-wrap text-green-800 dark:text-green-200">
                  {data.submission.feedback}
                </p>
                {data.submission.gradedAt && (
                  <p className="mt-4 text-sm text-green-700 dark:text-green-300">
                    Graded on {new Date(data.submission.gradedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Submit Button */}
            {(data.canSubmit || data.canResubmit) && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <button
                  onClick={() => setShowSubmitModal(true)}
                  className="w-full rounded-lg bg-neutral-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  {data.canResubmit ? "Update Submission" : "Submit Assignment"}
                </button>
                {isPastDue && (
                  <p className="mt-2 text-center text-xs text-red-600 dark:text-red-400">
                    This assignment is past due
                  </p>
                )}
              </div>
            )}

            {/* Cohort Info */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="mb-4 font-semibold text-neutral-900 dark:text-neutral-100">
                Assignment Details
              </h3>
              <div className="space-y-3 text-sm">
                {data.assignment.course && (
                  <div className="flex justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Course</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {data.assignment.course.title}
                    </span>
                  </div>
                )}
                {data.assignment.cohort && (
                  <div className="flex justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Cohort</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {data.assignment.cohort.name}
                    </span>
                  </div>
                )}
                {data.assignment.mentor && (
                  <div className="flex justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Mentor</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {data.assignment.mentor.name}
                    </span>
                  </div>
                )}
              </div>
          </div>
        </div>
      </div>

      {/* Submit Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-lg rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Submit Assignment
              </h2>
              <button
                onClick={() => setShowSubmitModal(false)}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {data.assignment.submissionType === "file" ? (
              <div className="mb-6">
                <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Upload File
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 p-8 text-stone-500 transition-colors hover:border-stone-400 hover:text-stone-600 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600"
                >
                  <Upload className="h-6 w-6" />
                  <span>Click to upload or drag and drop</span>
                </button>
                {selectedFile && (
                  <div className="mt-3 flex items-center justify-between rounded-lg bg-stone-50 p-3 dark:bg-stone-800">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-stone-500" />
                      <span className="text-sm text-neutral-900 dark:text-neutral-100">
                        {selectedFile.name}
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedFile(null)}
                      className="text-stone-400 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                  Supported formats: PDF, DOC, DOCX, PNG, JPG (Max 25MB)
                </p>
              </div>
            ) : data.assignment.submissionType === "link" ? (
              <div className="mb-6">
                <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Submission Link
                </label>
                <input
                  type="url"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className="w-full rounded-lg border border-stone-300 px-4 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100"
                />
              </div>
            ) : (
              <div className="mb-6">
                <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Your Answer
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={6}
                  placeholder="Write your submission here..."
                  className="w-full rounded-lg border border-stone-300 px-4 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100"
                />
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={
                  submitting ||
                  (data.assignment.submissionType === "file" && !selectedFile) ||
                  (data.assignment.submissionType !== "file" && !content)
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
