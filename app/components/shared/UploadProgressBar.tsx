"use client";

import { useUpload } from "@/app/lib/store/upload-context";
import { X, CheckCircle, XCircle, Loader2, Upload } from "lucide-react";

export function UploadProgressBar() {
  const { activeUploads, cancelUpload, dismissUpload } = useUpload();

  if (activeUploads.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2">
      {activeUploads.map((upload) => (
        <div
          key={upload.id}
          className="rounded-lg border border-stone-200 bg-white p-3 shadow-lg dark:border-stone-700 dark:bg-stone-900"
        >
          <div className="flex items-center gap-2">
            <div className="shrink-0">
              {upload.status === "uploading" && (
                <Loader2 className="h-4 w-4 animate-spin text-purple-500" />
              )}
              {upload.status === "completed" && (
                <CheckCircle className="h-4 w-4 text-green-500" />
              )}
              {upload.status === "failed" && (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
              {upload.status === "cancelled" && (
                <Upload className="h-4 w-4 text-stone-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-stone-800 dark:text-stone-200">
                {upload.fileName}
              </p>
              {upload.status === "uploading" && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                    <div
                      className="h-full rounded-full bg-purple-500 transition-all duration-300"
                      style={{ width: `${upload.progress}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-xs text-stone-500">
                    {upload.progress}%
                  </span>
                </div>
              )}
              {upload.status === "completed" && (
                <p className="text-xs text-green-600 dark:text-green-400">
                  Upload complete
                </p>
              )}
              {upload.status === "failed" && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {upload.error || "Upload failed"}
                </p>
              )}
              {upload.status === "cancelled" && (
                <p className="text-xs text-stone-500">Cancelled</p>
              )}
            </div>
            <button
              onClick={() =>
                upload.status === "uploading"
                  ? cancelUpload(upload.id)
                  : dismissUpload(upload.id)
              }
              className="shrink-0 rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
              title={upload.status === "uploading" ? "Cancel" : "Dismiss"}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
