"use client";

import { useState, useRef } from "react";
import {
  Upload,
  Play,
  Trash2,
  RefreshCw,
  Loader2,
  Film,
  X,
  Link,
  ExternalLink,
} from "lucide-react";
import { useUpload } from "@/app/lib/store/upload-context";

interface RecordingUploadProps {
  sessionId: string;
  /** Override the full API path used for upload/link/delete. Defaults to /api/sessions/{sessionId}/recording */
  recordingApiBase?: string;
  /**
   * When provided, file uploads use the presigned S3 flow (browser → S3 directly)
   * instead of routing through the Next.js API. Required for large file support.
   * Example: /api/admin/recorded-sessions/{id}/recording/presign
   */
  presignApiBase?: string;
  existingRecordingUrl?: string | null;
  onUploadComplete?: (url: string) => void;
  onDelete?: () => void;
  onClose?: () => void;
}

const ALLOWED_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_SIZE = 3 * 1024 * 1024 * 1024; // 3GB

export function RecordingUpload({
  sessionId,
  recordingApiBase,
  presignApiBase,
  existingRecordingUrl,
  onUploadComplete,
  onDelete,
  onClose,
}: RecordingUploadProps) {
  const apiBase = recordingApiBase ?? `/api/sessions/${sessionId}/recording`;
  const [tab, setTab] = useState<"upload" | "link">("upload");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recordingUrl, setRecordingUrl] = useState(existingRecordingUrl || null);
  const [externalUrl, setExternalUrl] = useState("");
  const [savingLink, setSavingLink] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { startUpload, startPresignedUpload } = useUpload();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Invalid file type. Please upload MP4, WebM, or MOV files.");
      return;
    }

    if (file.size > MAX_SIZE) {
      setError("File too large. Maximum size is 3GB.");
      return;
    }

    // Use presigned S3 flow if available (supports large files up to 3GB),
    // otherwise fall back to the existing server-side upload route.
    if (presignApiBase) {
      startPresignedUpload(sessionId, file, presignApiBase, apiBase, (url) => {
        setRecordingUrl(url);
        onUploadComplete?.(url);
      });
    } else {
      startUpload(sessionId, file, (url) => {
        setRecordingUrl(url);
        onUploadComplete?.(url);
      }, recordingApiBase);
    }

    // Close modal immediately — progress shows in global bar
    onClose?.();

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSaveLink = async () => {
    if (!externalUrl.trim()) {
      setError("Please enter a URL");
      return;
    }

    try {
      new URL(externalUrl.trim());
    } catch {
      setError("Please enter a valid URL");
      return;
    }

    setSavingLink(true);
    setError(null);

    try {
      const res = await fetch(apiBase, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordingUrl: externalUrl.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save recording URL");
      }

      const data = await res.json();
      setRecordingUrl(data.recordingUrl);
      setExternalUrl("");
      onUploadComplete?.(data.recordingUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSavingLink(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this recording?")) return;

    setDeleting(true);
    setError(null);

    try {
      const res = await fetch(apiBase, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete recording");
      }

      setRecordingUrl(null);
      onDelete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-3">
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          <X className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {recordingUrl ? (
        /* Recording exists */
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-800/50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Film className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                Recording available
              </p>
              <p className="truncate text-xs text-stone-500">
                {recordingUrl}
              </p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <a
              href={recordingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-purple-700"
            >
              <Play className="h-3 w-3" />
              Play
            </a>
            <button
              type="button"
              onClick={() => {
                setRecordingUrl(null);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <RefreshCw className="h-3 w-3" />
              Replace
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
            >
              {deleting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Trash2 className="h-3 w-3" />
              )}
              Delete
            </button>
          </div>
        </div>
      ) : (
        /* No recording — show tabs */
        <div>
          {/* Tab buttons */}
          <div className="flex gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
            <button
              onClick={() => { setTab("upload"); setError(null); }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === "upload"
                  ? "bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100"
                  : "text-stone-500 hover:text-stone-700 dark:text-stone-400"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File
            </button>
            <button
              onClick={() => { setTab("link"); setError(null); }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === "link"
                  ? "bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100"
                  : "text-stone-500 hover:text-stone-700 dark:text-stone-400"
              }`}
            >
              <Link className="h-3.5 w-3.5" />
              Attach Link
            </button>
          </div>

          {/* Upload tab */}
          {tab === "upload" && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-stone-300 p-6 text-center transition-colors hover:border-purple-400 hover:bg-purple-50/50 dark:border-stone-600 dark:hover:border-purple-600 dark:hover:bg-purple-900/10"
            >
              <Upload className="h-8 w-8 text-stone-400" />
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Upload session recording
              </p>
              <p className="text-xs text-stone-400">
                MP4, WebM, or MOV up to 3GB
              </p>
            </button>
          )}

          {/* Link tab */}
          {tab === "link" && (
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Recording URL
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <ExternalLink className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="url"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://youtube.com/watch?v=..."
                      className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-purple-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>
                  <button
                    onClick={handleSaveLink}
                    disabled={savingLink || !externalUrl.trim()}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
                  >
                    {savingLink ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Save"
                    )}
                  </button>
                </div>
                <p className="mt-1 text-xs text-stone-400">
                  YouTube, Google Drive, Vimeo, or any video URL
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  );
}
