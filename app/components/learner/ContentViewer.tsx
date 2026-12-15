"use client";

import { useState } from "react";
import { X, ExternalLink, Download, FileText, Video as VideoIcon } from "lucide-react";

interface ContentViewerProps {
  content: {
    id: string;
    title: string;
    type: "video" | "pdf" | "link" | "image";
    url: string;
  };
  onClose: () => void;
  onComplete?: () => void;
  /** Controls whether download buttons are shown. Defaults to true. Set to false for learners. */
  canDownload?: boolean;
}

export function ContentViewer({ content, onClose, onComplete, canDownload = true }: ContentViewerProps) {
  const [hasViewed, setHasViewed] = useState(false);

  const handleMarkComplete = async () => {
    if (onComplete) {
      onComplete();
    }
    setHasViewed(true);
  };

  const getFileExtension = (url: string) => {
    return url.split(".").pop()?.toLowerCase() || "";
  };

  const renderContent = () => {
    const ext = getFileExtension(content.url);

    // Video content
    if (content.type === "video" || ["mp4", "webm", "ogg", "mov"].includes(ext)) {
      return (
        <div className="flex h-full items-center justify-center bg-black">
          <video
            src={content.url}
            controls
            autoPlay
            className="h-full w-full"
            onEnded={handleMarkComplete}
            {...(!canDownload && {
              controlsList: "nodownload",
              onContextMenu: (e: React.MouseEvent<HTMLVideoElement>) => e.preventDefault(),
            })}
          >
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }

    // PDF content
    if (content.type === "pdf" || ext === "pdf") {
      return (
        <div className="h-full w-full">
          <iframe
            src={`${content.url}#toolbar=${canDownload ? 1 : 0}`}
            className="h-full w-full border-0"
            title={content.title}
            onLoad={handleMarkComplete}
          />
        </div>
      );
    }

    // Image content
    if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) {
      return (
        <div className="flex h-full items-center justify-center bg-stone-100 dark:bg-stone-900">
          <img
            src={content.url}
            alt={content.title}
            className="max-h-full max-w-full object-contain"
            onLoad={handleMarkComplete}
          />
        </div>
      );
    }

    // For other files or links, show a message with actions
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <FileText className="mb-4 h-16 w-16 text-stone-400" />
        <h3 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          {content.title}
        </h3>
        <p className="mb-6 text-sm text-stone-500 dark:text-stone-400">
          This content cannot be previewed in the browser.
        </p>
        <div className="flex gap-3">
          {canDownload && (
            <a
              href={content.url}
              download
              className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <Download className="h-4 w-4" />
              Download
            </a>
          )}
          <a
            href={content.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            onClick={handleMarkComplete}
          >
            <ExternalLink className="h-4 w-4" />
            Open in New Tab
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-stone-950">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 dark:border-stone-800">
        <div className="flex items-center gap-3">
          {content.type === "video" ? (
            <VideoIcon className="h-5 w-5 text-stone-500" />
          ) : content.type === "pdf" ? (
            <FileText className="h-5 w-5 text-stone-500" />
          ) : (
            <FileText className="h-5 w-5 text-stone-500" />
          )}
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {content.title}
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400 capitalize">
              {content.type} content
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Download button for video/pdf */}
          {canDownload && (content.type === "video" || content.type === "pdf") && (
            <a
              href={content.url}
              download
              className="rounded-lg border border-stone-300 p-2 text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              title="Download"
            >
              <Download className="h-5 w-5" />
            </a>
          )}

          {/* Open in new tab */}
          <a
            href={content.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-stone-300 p-2 text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            title="Open in new tab"
          >
            <ExternalLink className="h-5 w-5" />
          </a>

          {/* Close button */}
          <button
            onClick={onClose}
            className="rounded-lg border border-stone-300 p-2 text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden">{renderContent()}</div>

      {/* Footer with completion status */}
      {hasViewed && (
        <div className="border-t border-green-200 bg-green-50 px-6 py-3 dark:border-green-900/50 dark:bg-green-950/20">
          <p className="text-sm text-green-700 dark:text-green-300">
            ✓ Content viewed - progress will be saved
          </p>
        </div>
      )}
    </div>
  );
}
