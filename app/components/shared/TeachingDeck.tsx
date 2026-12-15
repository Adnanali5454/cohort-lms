"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Edit3,
  File,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Music,
  Plus,
  Presentation,
  Trash2,
  Upload,
  Video,
  Youtube,
  X,
} from "lucide-react";
import { RowActionsMenu } from "@/app/components/shared/RowActionsMenu";

// =============================================================================
// Types
// =============================================================================

interface Material {
  id: string;
  title: string;
  type: string;
  url: string | null;
  duration: string | null;
  fileSize: number | null;
  mimeType: string | null;
  order: number;
  isDownloadable: boolean;
}

interface Section {
  id: string;
  title: string;
  description: string | null;
  order: number;
  materials: Material[];
}

// =============================================================================
// Material type config (mirrors the Courses → Modules material picker)
// =============================================================================

const MATERIAL_TYPES = [
  { type: "video", label: "Video", icon: Video, color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30" },
  { type: "audio", label: "Audio", icon: Music, color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30" },
  { type: "pdf", label: "PDF", icon: FileText, color: "text-red-600 bg-red-100 dark:bg-red-900/30" },
  { type: "youtube", label: "YouTube", icon: Youtube, color: "text-red-500 bg-red-50 dark:bg-red-900/20" },
  { type: "image", label: "Image", icon: ImageIcon, color: "text-green-600 bg-green-100 dark:bg-green-900/30" },
  { type: "doc", label: "Document", icon: File, color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
  { type: "slide", label: "Slide", icon: Presentation, color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
  { type: "link", label: "Link", icon: Link2, color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30" },
];

const UPLOAD_ACCEPT: Record<string, string> = {
  video: "video/mp4,video/webm,video/quicktime",
  audio: "audio/mpeg,audio/wav,audio/ogg",
  pdf: "application/pdf",
  image: "image/png,image/jpeg,image/jpg,image/gif,image/webp,image/svg+xml",
  doc: "application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  slide: "application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const UPLOADABLE_TYPES = new Set(["video", "audio", "pdf", "image", "doc", "slide"]);

function getMaterialConfig(type: string) {
  return MATERIAL_TYPES.find((m) => m.type === type) || MATERIAL_TYPES[7];
}

function formatFileSize(bytes: number | null) {
  if (!bytes) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// =============================================================================
// Component
// =============================================================================

export function TeachingDeck() {
  const { data: session } = useSession();
  // Delete is Admin-only (BT-341). The API enforces this too; this just hides
  // the control for mentors.
  const canDelete = session?.user?.role === "admin";

  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // Section modal
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [sectionForm, setSectionForm] = useState({ title: "", description: "" });
  const [savingSection, setSavingSection] = useState(false);
  const [deletingSectionId, setDeletingSectionId] = useState<string | null>(null);

  // Material modal
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [materialSectionId, setMaterialSectionId] = useState<string | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [materialType, setMaterialType] = useState<string>("");
  const [materialForm, setMaterialForm] = useState({ title: "", url: "", duration: "" });
  const [materialDownloadable, setMaterialDownloadable] = useState(true);
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [deletingMaterialId, setDeletingMaterialId] = useState<string | null>(null);

  // Upload state
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedFileSize, setUploadedFileSize] = useState<number | null>(null);
  const [uploadedMimeType, setUploadedMimeType] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/teaching-deck/sections");
      if (!res.ok) throw new Error("Failed to load teaching materials");
      const data = await res.json();
      setSections(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  const toggleSection = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Section CRUD ──────────────────────────────────────────────────────────

  const openAddSection = () => {
    setEditingSection(null);
    setSectionForm({ title: "", description: "" });
    setShowSectionModal(true);
  };

  const openEditSection = (s: Section) => {
    setEditingSection(s);
    setSectionForm({ title: s.title, description: s.description || "" });
    setShowSectionModal(true);
  };

  const handleSaveSection = async () => {
    if (!sectionForm.title.trim()) {
      setError("Section title is required");
      return;
    }
    try {
      setSavingSection(true);
      setError("");
      const url = editingSection
        ? `/api/teaching-deck/sections/${editingSection.id}`
        : "/api/teaching-deck/sections";
      const res = await fetch(url, {
        method: editingSection ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sectionForm),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error((d as { error?: string }).error || "Failed to save section");
      }
      setShowSectionModal(false);
      await fetchSections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save section");
    } finally {
      setSavingSection(false);
    }
  };

  const handleDeleteSection = async (id: string) => {
    if (!confirm("Delete this section and all its materials? This cannot be undone.")) return;
    try {
      setDeletingSectionId(id);
      const res = await fetch(`/api/teaching-deck/sections/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error((d as { error?: string }).error || "Failed to delete section");
      }
      await fetchSections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete section");
    } finally {
      setDeletingSectionId(null);
    }
  };

  // ── Material CRUD ─────────────────────────────────────────────────────────

  const openAddMaterial = (sectionId: string) => {
    setMaterialSectionId(sectionId);
    setEditingMaterial(null);
    setMaterialType("");
    setMaterialForm({ title: "", url: "", duration: "" });
    setMaterialDownloadable(true);
    setUploadedFileSize(null);
    setUploadedMimeType(null);
    setShowMaterialModal(true);
  };

  const openEditMaterial = (m: Material, sectionId: string) => {
    setMaterialSectionId(sectionId);
    setEditingMaterial(m);
    setMaterialType(m.type);
    setMaterialForm({ title: m.title, url: m.url || "", duration: m.duration || "" });
    setMaterialDownloadable(m.isDownloadable !== false);
    setUploadedFileSize(m.fileSize ?? null);
    setUploadedMimeType(m.mimeType ?? null);
    setShowMaterialModal(true);
  };

  // Presigned S3 upload — same three-step flow as Courses → Modules.
  const handleFileUpload = async (file: File) => {
    try {
      setUploadingFile(true);
      setError("");
      const presignRes = await fetch(
        `/api/upload/presign?fileName=${encodeURIComponent(file.name)}&contentType=${encodeURIComponent(file.type)}&uploadType=content_file`
      );
      if (!presignRes.ok) {
        const d = await presignRes.json();
        throw new Error((d as { error?: string }).error || "Failed to get upload URL");
      }
      const { uploadUrl, s3Key, finalUrl } = (await presignRes.json()) as {
        uploadUrl: string;
        s3Key: string;
        finalUrl: string;
      };
      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) throw new Error(`Upload to storage failed (HTTP ${putRes.status})`);
      const confirmRes = await fetch("/api/upload/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          s3Key,
          finalUrl,
          originalName: file.name,
          contentType: file.type,
          size: file.size,
          uploadType: "content_file",
        }),
      });
      if (!confirmRes.ok) {
        const d = await confirmRes.json();
        throw new Error((d as { error?: string }).error || "Failed to save file");
      }
      const data = (await confirmRes.json()) as {
        file: { url: string; originalName: string; size: number; mimeType: string };
      };
      setMaterialForm((prev) => ({
        ...prev,
        url: data.file.url,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
      }));
      setUploadedFileSize(data.file.size);
      setUploadedMimeType(data.file.mimeType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload file");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSaveMaterial = async () => {
    if (!materialType) {
      setError("Pick a material type");
      return;
    }
    if (!materialForm.title.trim()) {
      setError("Material title is required");
      return;
    }
    if (!materialForm.url.trim()) {
      setError(UPLOADABLE_TYPES.has(materialType) ? "Upload a file or paste a URL" : "A URL is required");
      return;
    }
    try {
      setSavingMaterial(true);
      setError("");
      const payload = {
        title: materialForm.title,
        type: materialType,
        url: materialForm.url || null,
        duration: materialForm.duration || null,
        fileSize: uploadedFileSize || null,
        mimeType: uploadedMimeType || null,
        isDownloadable: materialDownloadable,
      };
      const url = editingMaterial
        ? `/api/teaching-deck/materials/${editingMaterial.id}`
        : `/api/teaching-deck/sections/${materialSectionId}/materials`;
      const res = await fetch(url, {
        method: editingMaterial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error((d as { error?: string }).error || "Failed to save material");
      }
      setShowMaterialModal(false);
      await fetchSections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save material");
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    try {
      setDeletingMaterialId(id);
      const res = await fetch(`/api/teaching-deck/materials/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error((d as { error?: string }).error || "Failed to delete material");
      }
      await fetchSections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete material");
    } finally {
      setDeletingMaterialId(null);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  const totalMaterials = sections.reduce((acc, s) => acc + s.materials.length, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">Teaching Deck</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Shared teaching materials for admins and mentors.
          </p>
        </div>
        <button
          onClick={openAddSection}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
        >
          <Plus className="h-4 w-4" />
          Add Section
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-950">
        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">Teaching Materials</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {sections.length} Section{sections.length !== 1 ? "s" : ""} · {totalMaterials} material
          {totalMaterials !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Sections */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
        </div>
      ) : sections.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
          <BookOpen className="mb-2 h-8 w-8 text-stone-300" />
          <p className="text-sm text-stone-400">No teaching materials yet. Add your first section.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {[...sections]
            .sort((a, b) => a.order - b.order)
            .map((section) => {
              const isOpen = expanded.has(section.id);
              const materials = [...section.materials].sort((a, b) => a.order - b.order);
              return (
                <div
                  key={section.id}
                  className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950"
                >
                  {/* Section header */}
                  <div className="flex items-center justify-between p-4">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="shrink-0 rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-5 w-5 text-stone-500" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-stone-500" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-stone-900 dark:text-stone-100">
                          {section.title}
                        </p>
                        {section.description && (
                          <p className="line-clamp-1 text-xs text-stone-500">{section.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                        {materials.length} material{materials.length !== 1 ? "s" : ""}
                      </span>
                      <button
                        onClick={() => openAddMaterial(section.id)}
                        className="flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                      >
                        <Plus className="h-3 w-3" />
                        Add Material
                      </button>
                      <button
                        onClick={() => openEditSection(section)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDeleteSection(section.id)}
                          disabled={deletingSectionId === section.id}
                          className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-900/20"
                        >
                          {deletingSectionId === section.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Materials */}
                  {isOpen && (
                    <div className="border-t border-stone-100 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-900/50">
                      {materials.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-stone-400">
                          <BookOpen className="h-4 w-4" />
                          No materials added yet
                        </div>
                      ) : (
                        <div className="divide-y divide-stone-100 dark:divide-stone-800">
                          {materials.map((m, mi) => {
                            const config = getMaterialConfig(m.type);
                            const Icon = config.icon;
                            return (
                              <div
                                key={m.id}
                                className="group flex items-center justify-between px-4 py-3 hover:bg-stone-100/50 dark:hover:bg-stone-800/50"
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <span className="w-5 shrink-0 text-right text-xs text-stone-400">
                                    {String(mi + 1).padStart(2, "0")}
                                  </span>
                                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.color}`}>
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-stone-800 dark:text-stone-200">
                                      {m.title}
                                    </p>
                                    <div className="flex items-center gap-2 text-[11px] text-stone-400">
                                      <span className="capitalize">{config.label}</span>
                                      {m.isDownloadable === false && (
                                        <>
                                          <span>·</span>
                                          <span className="text-orange-500">🔒 No download</span>
                                        </>
                                      )}
                                      {m.duration && (
                                        <>
                                          <span>·</span>
                                          <span>{m.duration}</span>
                                        </>
                                      )}
                                      {m.fileSize && (
                                        <>
                                          <span>·</span>
                                          <span>{formatFileSize(m.fileSize)}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="shrink-0">
                                  <RowActionsMenu buttonClassName="rounded-lg p-1 text-stone-400 opacity-0 transition-opacity hover:bg-stone-200 group-hover:opacity-100 dark:hover:bg-stone-700">
                                    {(close) => (
                                      <>
                                        {m.url && (
                                          <a
                                            href={m.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={close}
                                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800"
                                          >
                                            <Link2 className="h-3 w-3" />
                                            Open
                                          </a>
                                        )}
                                        <button
                                          onClick={() => {
                                            openEditMaterial(m, section.id);
                                            close();
                                          }}
                                          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800"
                                        >
                                          <Edit3 className="h-3 w-3" />
                                          Edit
                                        </button>
                                        {canDelete && (
                                          <button
                                            onClick={() => {
                                              handleDeleteMaterial(m.id);
                                              close();
                                            }}
                                            disabled={deletingMaterialId === m.id}
                                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10"
                                          >
                                            {deletingMaterialId === m.id ? (
                                              <Loader2 className="h-3 w-3 animate-spin" />
                                            ) : (
                                              <Trash2 className="h-3 w-3" />
                                            )}
                                            Delete
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </RowActionsMenu>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {/* ── Section modal ── */}
      {showSectionModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                {editingSection ? "Edit Section" : "Add Section"}
              </h2>
              <button onClick={() => setShowSectionModal(false)}>
                <X className="h-5 w-5 text-stone-400" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Title</label>
                <input
                  value={sectionForm.title}
                  onChange={(e) => setSectionForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  placeholder="e.g. Onboarding Resources"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Description <span className="text-stone-400">(optional)</span>
                </label>
                <textarea
                  value={sectionForm.description}
                  onChange={(e) => setSectionForm((p) => ({ ...p, description: e.target.value }))}
                  rows={3}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowSectionModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSection}
                disabled={savingSection}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
              >
                {savingSection && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingSection ? "Save" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Material modal ── */}
      {showMaterialModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                {editingMaterial ? "Edit Material" : "Add Material"}
              </h2>
              <button onClick={() => setShowMaterialModal(false)}>
                <X className="h-5 w-5 text-stone-400" />
              </button>
            </div>

            {/* Type picker */}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-stone-300">Type</label>
              <div className="grid grid-cols-4 gap-2">
                {MATERIAL_TYPES.map((t) => {
                  const Icon = t.icon;
                  const active = materialType === t.type;
                  return (
                    <button
                      key={t.type}
                      onClick={() => setMaterialType(t.type)}
                      className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs ${
                        active
                          ? "border-stone-900 bg-stone-50 dark:border-stone-100 dark:bg-stone-800"
                          : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                      }`}
                    >
                      <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${t.color}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {materialType && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Title</label>
                  <input
                    value={materialForm.title}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>

                {UPLOADABLE_TYPES.has(materialType) ? (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">File</label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={UPLOAD_ACCEPT[materialType]}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f);
                      }}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingFile}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 px-4 py-3 text-sm text-stone-500 hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:hover:bg-stone-800"
                    >
                      {uploadingFile ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      {materialForm.url ? "Replace file" : "Upload file"}
                    </button>
                    {materialForm.url && (
                      <p className="mt-1 truncate text-xs text-stone-400">{materialForm.url}</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">URL</label>
                    <input
                      value={materialForm.url}
                      onChange={(e) => setMaterialForm((p) => ({ ...p, url: e.target.value }))}
                      placeholder="https://"
                      className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>
                )}

                {UPLOADABLE_TYPES.has(materialType) && (
                  <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
                    <input
                      type="checkbox"
                      checked={materialDownloadable}
                      onChange={(e) => setMaterialDownloadable(e.target.checked)}
                    />
                    Allow download
                  </label>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowMaterialModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMaterial}
                disabled={savingMaterial || uploadingFile}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
              >
                {savingMaterial && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingMaterial ? "Save" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
