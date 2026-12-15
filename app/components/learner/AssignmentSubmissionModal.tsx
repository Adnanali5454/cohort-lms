"use client";

import { useState, useRef, useCallback } from "react";
import {
  X,
  Upload,
  FileText,
  Link as LinkIcon,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface AssignmentSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignment: {
    id: string;
    title: string;
    description: string | null;
    submissionType: "file" | "link" | "text";
    maxScore: number;
    dueDate: string;
  };
  onSubmit: (data: {
    type: "file" | "link" | "text";
    fileUrl?: string;
    linkUrl?: string;
    textContent?: string;
  }) => Promise<void>;
  existingSubmission?: {
    id: string;
    submittedAt: string;
    fileUrl: string | null;
    linkUrl: string | null;
    textContent: string | null;
    status: string;
    score: number | null;
    feedback: string | null;
  } | null;
}

const ALLOWED_FILE_TYPES = {
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "image/png": ".png",
  "image/jpeg": ".jpg",
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function AssignmentSubmissionModal({
  isOpen,
  onClose,
  assignment,
  onSubmit,
  existingSubmission,
}: AssignmentSubmissionModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [linkUrl, setLinkUrl] = useState(existingSubmission?.linkUrl || "");
  const [textContent, setTextContent] = useState(existingSubmission?.textContent || "");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(
    existingSubmission?.fileUrl || null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleFileSelect = useCallback((file: File) => {
    setError(null);

    // Validate file type
    if (!Object.keys(ALLOWED_FILE_TYPES).includes(file.type)) {
      setError("Invalid file type. Please upload a PDF, DOC, DOCX, PNG, or JPG file.");
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setError("File size exceeds 10MB limit.");
      return;
    }

    setSelectedFile(file);
    setUploadedFileUrl(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) {
        handleFileSelect(file);
      }
    },
    [handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const uploadFile = async () => {
    if (!selectedFile) return null;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("type", "assignment");
      formData.append("assignmentId", assignment.id);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      const { fileUrl } = await res.json();
      setUploadedFileUrl(fileUrl);
      return fileUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);

    try {
      let submissionData: {
        type: "file" | "link" | "text";
        fileUrl?: string;
        linkUrl?: string;
        textContent?: string;
      };

      if (assignment.submissionType === "file") {
        let fileUrl = uploadedFileUrl;
        if (selectedFile && !uploadedFileUrl) {
          fileUrl = await uploadFile();
        }
        if (!fileUrl) {
          setError("Please upload a file.");
          setSubmitting(false);
          return;
        }
        submissionData = { type: "file", fileUrl };
      } else if (assignment.submissionType === "link") {
        if (!linkUrl.trim()) {
          setError("Please enter a URL.");
          setSubmitting(false);
          return;
        }
        // Basic URL validation
        try {
          new URL(linkUrl);
        } catch {
          setError("Please enter a valid URL.");
          setSubmitting(false);
          return;
        }
        submissionData = { type: "link", linkUrl };
      } else {
        if (!textContent.trim()) {
          setError("Please enter your submission text.");
          setSubmitting(false);
          return;
        }
        submissionData = { type: "text", textContent };
      }

      await onSubmit(submissionData);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setUploadedFileUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (!isOpen) return null;

  const isOverdue = new Date(assignment.dueDate) < new Date();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white dark:bg-stone-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-stone-200 p-6 dark:border-stone-800">
          <div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              Submit Assignment
            </h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              {assignment.title}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5 text-stone-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Due Date Warning */}
          {isOverdue && (
            <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              <AlertCircle className="h-5 w-5" />
              <span className="text-sm font-medium">
                This assignment is overdue
              </span>
            </div>
          )}

          {/* Existing Submission Info */}
          {existingSubmission && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-medium">Previously submitted</span>
              </div>
              <p className="mt-1 text-sm text-blue-600 dark:text-blue-400">
                Submitted on {formatDate(existingSubmission.submittedAt)}
              </p>
              {existingSubmission.score !== null && (
                <p className="mt-1 text-sm font-medium text-blue-700 dark:text-blue-300">
                  Score: {existingSubmission.score}/{assignment.maxScore}
                </p>
              )}
              {existingSubmission.feedback && (
                <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                  Feedback: {existingSubmission.feedback}
                </p>
              )}
            </div>
          )}

          {/* Description */}
          {assignment.description && (
            <div className="mb-6">
              <h3 className="mb-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Instructions
              </h3>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {assignment.description}
              </p>
            </div>
          )}

          {/* File Upload */}
          {assignment.submissionType === "file" && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Upload File
              </h3>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                  selectedFile || uploadedFileUrl
                    ? "border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20"
                    : "border-stone-300 hover:border-stone-400 dark:border-stone-700 dark:hover:border-stone-600"
                }`}
              >
                {selectedFile || uploadedFileUrl ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText className="h-8 w-8 text-green-600 dark:text-green-400" />
                    <div className="text-left">
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {selectedFile?.name || "Uploaded file"}
                      </p>
                      {selectedFile && (
                        <p className="text-sm text-stone-500">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      )}
                    </div>
                    <button
                      onClick={removeFile}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="mx-auto h-10 w-10 text-stone-400" />
                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                      Drag and drop your file here, or{" "}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="font-medium text-neutral-900 hover:underline dark:text-neutral-100"
                      >
                        browse
                      </button>
                    </p>
                    <p className="mt-1 text-xs text-stone-500">
                      PDF, DOC, DOCX, PNG, JPG up to 10MB
                    </p>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                  }}
                />
              </div>
            </div>
          )}

          {/* Link Input */}
          {assignment.submissionType === "link" && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Submit Link
              </h3>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-stone-200 bg-white py-3 pl-10 pr-4 text-neutral-900 placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:focus:border-neutral-100"
                />
              </div>
              <p className="mt-2 text-xs text-stone-500">
                Enter the URL to your submission (Google Drive, GitHub, etc.)
              </p>
            </div>
          )}

          {/* Text Input */}
          {assignment.submissionType === "text" && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Your Submission
              </h3>
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                rows={8}
                placeholder="Type your submission here..."
                className="w-full rounded-lg border border-stone-200 bg-white p-4 text-neutral-900 placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:focus:border-neutral-100"
              />
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              <AlertCircle className="h-5 w-5" />
              <span className="text-sm">{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-200 p-6 dark:border-stone-800">
          <div className="text-sm text-stone-500 dark:text-stone-400">
            Due: {formatDate(assignment.dueDate)}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-lg border border-stone-200 px-4 py-2 font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || uploading}
              className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              {(submitting || uploading) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {uploading ? "Uploading..." : submitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AssignmentSubmissionModal;
