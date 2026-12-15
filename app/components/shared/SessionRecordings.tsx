"use client";

import { useState, useEffect } from "react";
import {
  Video,
  Play,
  Download,
  RefreshCw,
  Clock,
  FileVideo,
  ExternalLink,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface Recording {
  id: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  createdTime: string;
  duration?: string;
  size?: string;
}

interface RecordingsResponse {
  recordings: Recording[];
  cached?: boolean;
  fetchedAt?: string;
  message?: string;
}

interface SessionRecordingsProps {
  sessionId: string;
  sessionTitle: string;
  sessionStatus: string;
}

export function SessionRecordings({
  sessionId,
  sessionTitle,
  sessionStatus,
}: SessionRecordingsProps) {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);

  const fetchRecordings = async (forceRefresh = false) => {
    const loadingState = forceRefresh ? setRefreshing : setLoading;
    loadingState(true);
    setError(null);
    setMessage(null);

    try {
      const url = forceRefresh
        ? `/api/sessions/${sessionId}/recordings/refresh`
        : `/api/sessions/${sessionId}/recordings`;

      const method = forceRefresh ? "POST" : "GET";
      const response = await fetch(url, { method });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch recordings");
      }

      const data: RecordingsResponse = await response.json();
      setRecordings(data.recordings || []);
      setMessage(data.message || null);
      if (data.fetchedAt) {
        setFetchedAt(new Date(data.fetchedAt));
      }
    } catch (err) {
      console.error("Error fetching recordings:", err);
      setError(err instanceof Error ? err.message : "Failed to load recordings");
    } finally {
      loadingState(false);
    }
  };

  useEffect(() => {
    // Only fetch recordings for completed or in-progress sessions
    if (sessionStatus === "completed" || sessionStatus === "in_progress") {
      fetchRecordings();
    }
  }, [sessionId, sessionStatus]);

  const handleRefresh = () => {
    fetchRecordings(true);
  };

  // Don't show recordings section for scheduled or cancelled sessions
  if (sessionStatus === "scheduled" || sessionStatus === "cancelled") {
    return null;
  }

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Video className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
            Session Recordings
          </h3>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
          <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
          <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {message && !error && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
          <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <p className="text-sm text-blue-800 dark:text-blue-200">{message}</p>
        </div>
      )}

      {!loading && !error && recordings.length === 0 && !message && (
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-8 text-center dark:border-stone-800 dark:bg-stone-900/50">
          <FileVideo className="mx-auto mb-3 h-12 w-12 text-stone-400" />
          <p className="text-sm text-stone-600 dark:text-stone-400">
            No recordings found for this session yet.
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-500">
            Recordings are typically available within a few hours after the
            session ends.
          </p>
        </div>
      )}

      {!loading && recordings.length > 0 && (
        <>
          {fetchedAt && (
            <p className="mb-4 text-xs text-stone-500 dark:text-stone-400">
              Last checked: {fetchedAt.toLocaleString()}
            </p>
          )}

          <div className="space-y-3">
            {recordings.map((recording) => (
              <div
                key={recording.id}
                className="flex items-center gap-4 rounded-lg border border-stone-200 bg-stone-50 p-4 transition-all hover:shadow-md dark:border-stone-700 dark:bg-stone-800/50"
              >
                {/* Thumbnail or Icon */}
                <div className="relative flex h-20 w-28 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
                  {recording.thumbnailUrl ? (
                    <img
                      src={recording.thumbnailUrl}
                      alt={recording.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Play className="h-10 w-10 text-white" />
                  )}
                </div>

                {/* Recording Info */}
                <div className="flex-1">
                  <h4 className="font-medium text-stone-900 dark:text-stone-100">
                    {recording.name}
                  </h4>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-stone-600 dark:text-stone-400">
                    {recording.duration && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {recording.duration}
                      </span>
                    )}
                    {recording.size && (
                      <span className="flex items-center gap-1">
                        <FileVideo className="h-3 w-3" />
                        {recording.size}
                      </span>
                    )}
                    <span className="text-stone-500 dark:text-stone-500">
                      {new Date(recording.createdTime).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <a
                    href={recording.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                  >
                    <Play className="h-4 w-4" />
                    Watch
                  </a>
                  <a
                    href={recording.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-stone-300 bg-white p-2 text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-700 dark:text-stone-300 dark:hover:bg-stone-600"
                    title="Open in new tab"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
