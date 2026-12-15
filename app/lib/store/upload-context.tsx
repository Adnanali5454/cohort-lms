"use client";

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";

export interface ActiveUpload {
  id: string;
  fileName: string;
  progress: number;
  status: "uploading" | "completed" | "failed" | "cancelled";
  sessionId: string;
  error?: string;
}

interface UploadContextValue {
  activeUploads: ActiveUpload[];
  startUpload: (sessionId: string, file: File, onComplete?: (url: string) => void, uploadUrl?: string) => string;
  /** Presigned upload: browser → S3 directly, then PATCH saveApiBase to persist the URL in DB. */
  startPresignedUpload: (sessionId: string, file: File, presignApiBase: string, saveApiBase: string, onComplete?: (url: string) => void) => string;
  cancelUpload: (id: string) => void;
  dismissUpload: (id: string) => void;
}

const UploadContext = createContext<UploadContextValue | null>(null);

export function UploadProvider({ children }: { children: ReactNode }) {
  const [activeUploads, setActiveUploads] = useState<ActiveUpload[]>([]);
  const xhrRefs = useRef<Map<string, XMLHttpRequest>>(new Map());

  const updateUpload = useCallback((id: string, updates: Partial<ActiveUpload>) => {
    setActiveUploads((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updates } : u))
    );
  }, []);

  const startUpload = useCallback(
    (sessionId: string, file: File, onComplete?: (url: string) => void, uploadUrl?: string) => {
      const id = `upload_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const upload: ActiveUpload = {
        id,
        fileName: file.name,
        progress: 0,
        status: "uploading",
        sessionId,
      };

      setActiveUploads((prev) => [...prev, upload]);

      const formData = new FormData();
      formData.append("file", file);

      const xhr = new XMLHttpRequest();
      xhrRefs.current.set(id, xhr);

      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) {
          updateUpload(id, { progress: Math.round((e.loaded / e.total) * 100) });
        }
      });

      xhr.addEventListener("load", () => {
        xhrRefs.current.delete(id);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            updateUpload(id, { status: "completed", progress: 100 });
            onComplete?.(data.recordingUrl);
          } catch {
            updateUpload(id, { status: "failed", error: "Invalid response" });
          }
        } else {
          let errorMsg = "Upload failed";
          try {
            const data = JSON.parse(xhr.responseText);
            errorMsg = data.error || errorMsg;
          } catch { /* ignore */ }
          updateUpload(id, { status: "failed", error: errorMsg });
        }
      });

      xhr.addEventListener("error", () => {
        xhrRefs.current.delete(id);
        updateUpload(id, { status: "failed", error: "Network error" });
      });

      xhr.addEventListener("abort", () => {
        xhrRefs.current.delete(id);
        updateUpload(id, { status: "cancelled" });
      });

      xhr.open("POST", uploadUrl || `/api/sessions/${sessionId}/recording`);
      xhr.send(formData);

      return id;
    },
    [updateUpload]
  );

  const startPresignedUpload = useCallback(
    (sessionId: string, file: File, presignApiBase: string, saveApiBase: string, onComplete?: (url: string) => void): string => {
      const id = `upload_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

      setActiveUploads((prev) => [
        ...prev,
        { id, fileName: file.name, progress: 0, status: 'uploading', sessionId },
      ])

      ;(async () => {
        try {
          // Step 1: Get presigned S3 PUT URL from our API
          const presignRes = await fetch(
            `${presignApiBase}?fileName=${encodeURIComponent(file.name)}&contentType=${encodeURIComponent(file.type)}`
          )
          if (!presignRes.ok) {
            const d = await presignRes.json().catch(() => ({}))
            throw new Error((d as { error?: string }).error || 'Failed to get upload URL')
          }
          const { uploadUrl, finalUrl } = (await presignRes.json()) as {
            uploadUrl: string
            finalUrl: string
          }

          // Step 2: PUT file bytes directly to S3 — no server in the upload path
          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest()
            xhrRefs.current.set(id, xhr)

            xhr.upload.addEventListener('progress', (e) => {
              if (e.lengthComputable) {
                updateUpload(id, { progress: Math.round((e.loaded / e.total) * 100) })
              }
            })
            xhr.addEventListener('load', () => {
              xhrRefs.current.delete(id)
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve()
              } else {
                reject(new Error(`S3 upload failed (HTTP ${xhr.status})`))
              }
            })
            xhr.addEventListener('error', () => {
              xhrRefs.current.delete(id)
              reject(new Error('Network error during upload'))
            })
            xhr.addEventListener('abort', () => {
              xhrRefs.current.delete(id)
              reject(new Error('cancelled'))
            })

            xhr.open('PUT', uploadUrl)
            xhr.setRequestHeader('Content-Type', file.type)
            xhr.send(file) // raw bytes — not FormData
          })

          // Step 3: Persist the S3 URL in the DB via the existing PATCH endpoint
          const saveRes = await fetch(saveApiBase, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ recordingUrl: finalUrl }),
          })
          if (!saveRes.ok) {
            const d = await saveRes.json().catch(() => ({}))
            throw new Error((d as { error?: string }).error || 'Failed to save recording URL')
          }

          updateUpload(id, { status: 'completed', progress: 100 })
          onComplete?.(finalUrl)
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed'
          if (msg === 'cancelled') {
            updateUpload(id, { status: 'cancelled' })
          } else {
            updateUpload(id, { status: 'failed', error: msg })
          }
        }
      })()

      return id
    },
    [updateUpload]
  )

  const cancelUpload = useCallback((id: string) => {
    const xhr = xhrRefs.current.get(id);
    if (xhr) {
      xhr.abort();
      xhrRefs.current.delete(id);
    }
    updateUpload(id, { status: "cancelled" });
  }, [updateUpload]);

  const dismissUpload = useCallback((id: string) => {
    const xhr = xhrRefs.current.get(id);
    if (xhr) {
      xhr.abort();
      xhrRefs.current.delete(id);
    }
    setActiveUploads((prev) => prev.filter((u) => u.id !== id));
  }, []);

  return (
    <UploadContext.Provider value={{ activeUploads, startUpload, startPresignedUpload, cancelUpload, dismissUpload }}>
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error("useUpload must be used within UploadProvider");
  return ctx;
}
