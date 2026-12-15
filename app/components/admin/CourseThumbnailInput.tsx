"use client";

import { useState } from "react";
import { CheckCircle2, Image as ImageIcon, Loader2, Upload, X } from "lucide-react";

const ACCEPTED_THUMBNAIL_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const ACCEPTED_THUMBNAIL_EXTENSIONS = [".jpg", ".jpeg", ".png"];

function isAcceptedThumbnail(file: File) {
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  return (
    ACCEPTED_THUMBNAIL_TYPES.includes(file.type) &&
    ACCEPTED_THUMBNAIL_EXTENSIONS.includes(extension)
  );
}

interface CourseThumbnailInputProps {
  value: string;
  onChange: (value: string) => void;
  onError: (message: string) => void;
  referenceId?: string;
}

export function CourseThumbnailInput({
  value,
  onChange,
  onError,
  referenceId,
}: CourseThumbnailInputProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    if (!isAcceptedThumbnail(file)) {
      onError("Invalid thumbnail file. Please upload a JPG, JPEG, or PNG image.");
      return;
    }

    try {
      setUploading(true);
      onError("");

      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "course_thumbnail");
      if (referenceId) {
        formData.append("referenceId", referenceId);
      }

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload thumbnail");
      }

      onChange(data.file.url);
      setUploadedFileName(data.file.originalName);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to upload thumbnail");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="md:col-span-2">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
            Upload via URL
          </label>
          <input
            type="url"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setUploadedFileName(null);
            }}
            className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
            placeholder="https://..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
            Upload via File
          </label>
          <label className="mt-1 flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 px-4 py-2 text-sm font-medium text-stone-600 transition-colors hover:border-blue-400 hover:bg-blue-50 dark:border-stone-700 dark:text-stone-300 dark:hover:border-blue-600 dark:hover:bg-blue-900/20">
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Choose JPG or PNG
              </>
            )}
            <input
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/jpg,image/png"
              disabled={uploading}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = "";
              }}
            />
          </label>
          {uploadedFileName && (
            <div className="mt-2 flex items-center gap-2 text-xs text-green-700 dark:text-green-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span className="truncate">{uploadedFileName}</span>
            </div>
          )}
        </div>
      </div>

      {value && (
        <div className="mt-3 flex items-start gap-3 rounded-lg border border-stone-200 p-3 dark:border-stone-700">
          <div className="h-20 w-32 overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800">
            {/* Admins can preview arbitrary external URLs, so keep this as a plain image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Course thumbnail preview" className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-300">
              <ImageIcon className="h-4 w-4" />
              Thumbnail preview
            </div>
            <p className="mt-1 truncate text-xs text-stone-500 dark:text-stone-400">
              {value}
            </p>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setUploadedFileName(null);
              }}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400"
            >
              <X className="h-3.5 w-3.5" />
              Remove thumbnail
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
