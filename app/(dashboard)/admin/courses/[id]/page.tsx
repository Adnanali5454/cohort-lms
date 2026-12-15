"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { SortableModuleItem } from "@/app/components/admin/SortableModuleItem";
import { CourseThumbnailInput } from "@/app/components/admin/CourseThumbnailInput";
import { RowActionsMenu } from "@/app/components/shared/RowActionsMenu";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Users,
  BookOpen,
  GraduationCap,
  Edit3,
  GripVertical,
  X,
  Sparkles,
  Loader2,
  ChevronDown,
  ChevronRight,
  Video,
  FileText,
  Image,
  Music,
  Link2,
  File,
  Presentation,
  Youtube,
  Upload,
  CheckCircle2,
  Filter,
  ExternalLink,
  FolderOpen,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface ContentItem {
  id: string;
  title: string;
  type: string;
  url: string | null;
  duration: string | null;
  fileSize: number | null;
  mimeType: string | null;
  order: number;
  audience?: string;
  isDownloadable?: boolean;
}

interface Module {
  id?: string;
  title: string;
  description: string;
  order: number;
  duration?: string;
  contents?: ContentItem[];
}

interface Cohort {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  learnerCount: number;
  status: string;
}

interface Course {
  id: string;
  title: string;
  description: string | null;
  duration: string;
  type: string;
  status: string;
  thumbnailUrl: string | null;
  modules: Module[];
  cohorts: Cohort[];
}

// =============================================================================
// Material type config
// =============================================================================

const MATERIAL_TYPES = [
  { type: "video", label: "Video", icon: Video, color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30" },
  { type: "audio", label: "Audio", icon: Music, color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30" },
  { type: "pdf", label: "PDF", icon: FileText, color: "text-red-600 bg-red-100 dark:bg-red-900/30" },
  { type: "youtube", label: "YouTube", icon: Youtube, color: "text-red-500 bg-red-50 dark:bg-red-900/20" },
  { type: "image", label: "Image", icon: Image, color: "text-green-600 bg-green-100 dark:bg-green-900/30" },
  { type: "doc", label: "Document", icon: File, color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
  { type: "slide", label: "Slide", icon: Presentation, color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
  { type: "link", label: "Link", icon: Link2, color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30" },
];

// Accepted file types per material type for the upload input
const UPLOAD_ACCEPT: Record<string, string> = {
  video: "video/mp4,video/webm,video/quicktime",
  audio: "audio/mpeg,audio/wav,audio/ogg",
  pdf: "application/pdf",
  image: "image/png,image/jpeg,image/jpg,image/gif,image/webp,image/svg+xml",
  doc: "application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  slide: "application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

// Types that support file upload (youtube and link are URL-only)
const UPLOADABLE_TYPES = new Set(["video", "audio", "pdf", "image", "doc", "slide"]);

function getMaterialConfig(type: string) {
  return MATERIAL_TYPES.find((m) => m.type === type) || MATERIAL_TYPES[7]; // fallback to link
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

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("details");

  // Module management
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [moduleForm, setModuleForm] = useState({ title: "", description: "", duration: "" });
  const [savingModule, setSavingModule] = useState(false);
  const [deletingModuleId, setDeletingModuleId] = useState<string | null>(null);
  const [generatingModules, setGeneratingModules] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  // Material management
  const [showMaterialTypeModal, setShowMaterialTypeModal] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [selectedMaterialType, setSelectedMaterialType] = useState<string>("");
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);
  const [materialForm, setMaterialForm] = useState({ title: "", url: "", duration: "" });
  const [materialAudience, setMaterialAudience] = useState<string>("all");
  const [materialDownloadable, setMaterialDownloadable] = useState(true);
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [deletingContentId, setDeletingContentId] = useState<string | null>(null);

  // File upload state
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileSize, setUploadedFileSize] = useState<number | null>(null);
  const [uploadedMimeType, setUploadedMimeType] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Media tab filter
  const [mediaFilter, setMediaFilter] = useState("all");

  // Module reordering
  const [reorderSaving, setReorderSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: "",
    type: "",
    status: "",
    thumbnailUrl: "",
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (params.id) {
      fetchCourse();
    }
  }, [params.id]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/courses/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch course");
      const data = await res.json();
      setCourse(data);
      setFormData({
        title: data.title,
        description: data.description || "",
        duration: data.duration || "",
        type: data.type,
        status: data.status,
        thumbnailUrl: data.thumbnailUrl || "",
      });
    } catch (err) {
      setError("Failed to load course");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      const res = await fetch(`/api/admin/courses/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update course");
      }

      await fetchCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this course? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/courses/${params.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.push("/admin/courses");
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete course");
      }
    } catch (err) {
      setError("Failed to delete course");
    }
  };

  // ==========================================================================
  // Module CRUD
  // ==========================================================================

  const handleAddModule = () => {
    setEditingModule(null);
    setModuleForm({ title: "", description: "", duration: "" });
    setShowModuleModal(true);
  };

  const handleEditModule = (module: Module) => {
    setEditingModule(module);
    setModuleForm({
      title: module.title,
      description: module.description || "",
      duration: module.duration || "",
    });
    setShowModuleModal(true);
  };

  const handleSaveModule = async () => {
    if (!moduleForm.title.trim()) {
      setError("Module title is required");
      return;
    }

    try {
      setSavingModule(true);
      setError("");

      if (editingModule?.id) {
        const res = await fetch(`/api/admin/modules/${editingModule.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(moduleForm),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to update module");
        }
      } else {
        const res = await fetch(`/api/admin/courses/${params.id}/modules`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(moduleForm),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to create module");
        }
      }

      setShowModuleModal(false);
      await fetchCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save module");
    } finally {
      setSavingModule(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!confirm("Are you sure you want to delete this module and all its materials?")) {
      return;
    }

    try {
      setDeletingModuleId(moduleId);
      const res = await fetch(`/api/admin/modules/${moduleId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete module");
      }

      await fetchCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete module");
    } finally {
      setDeletingModuleId(null);
    }
  };

  const handleGenerateModules = async () => {
    if (!course) return;

    if (course.modules.length > 0) {
      if (!confirm("This will add AI-generated modules to your existing modules. Continue?")) {
        return;
      }
    }

    try {
      setGeneratingModules(true);
      setError("");

      const res = await fetch("/api/admin/courses/generate-modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: course.title,
          description: course.description,
          moduleCount: 5,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to generate modules");
      }

      const data = await res.json();

      for (const module of data.modules) {
        await fetch(`/api/admin/courses/${params.id}/modules`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: module.title,
            description: module.description,
          }),
        });
      }

      await fetchCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate modules");
    } finally {
      setGeneratingModules(false);
    }
  };

  // ==========================================================================
  // Module Reordering
  // ==========================================================================

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !course) return;

    const sortedModules = [...course.modules].sort((a, b) => a.order - b.order);
    const oldIndex = sortedModules.findIndex((m) => m.id === active.id);
    const newIndex = sortedModules.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reorderedModules = arrayMove(sortedModules, oldIndex, newIndex);

    // Optimistic update
    setCourse((prev) => (prev ? { ...prev, modules: reorderedModules } : prev));

    setReorderSaving(true);
    try {
      const moduleIds = reorderedModules.map((m) => m.id!);
      const res = await fetch("/api/admin/modules/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: params.id, moduleIds }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save order");
      }

      showToast("Module order saved", "success");
      await fetchCourse();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save order",
        "error"
      );
      await fetchCourse(); // revert to server state
    } finally {
      setReorderSaving(false);
    }
  };

  // ==========================================================================
  // Material / Content CRUD
  // ==========================================================================

  const openAddMaterial = (moduleId: string) => {
    setSelectedModuleId(moduleId);
    setEditingContent(null);
    setShowMaterialTypeModal(true);
  };

  const selectMaterialType = (type: string) => {
    setSelectedMaterialType(type);
    setShowMaterialTypeModal(false);
    setMaterialForm({ title: "", url: "", duration: "" });
    setMaterialAudience("all");
    setMaterialDownloadable(true);
    setUploadedFileName(null);
    setUploadedFileSize(null);
    setUploadedMimeType(null);
    setShowMaterialForm(true);
  };

  const openEditMaterial = (content: ContentItem, moduleId: string) => {
    setSelectedModuleId(moduleId);
    setEditingContent(content);
    setSelectedMaterialType(content.type);
    setMaterialForm({
      title: content.title,
      url: content.url || "",
      duration: content.duration || "",
    });
    setMaterialAudience(content.audience || "all");
    setMaterialDownloadable(content.isDownloadable !== false);
    setShowMaterialForm(true);
  };

  // File upload handler — uses presigned S3 upload to bypass Next.js 10MB body limit
  const handleFileUpload = async (file: File) => {
    try {
      setUploadingFile(true);
      setError("");

      // Step 1: Get a presigned S3 PUT URL from the server
      const presignRes = await fetch(
        `/api/upload/presign?fileName=${encodeURIComponent(file.name)}&contentType=${encodeURIComponent(file.type)}&uploadType=content_file`
      );
      if (!presignRes.ok) {
        const d = await presignRes.json();
        throw new Error((d as { error?: string }).error || "Failed to get upload URL");
      }
      const { uploadUrl, s3Key, finalUrl } = await presignRes.json() as {
        uploadUrl: string;
        s3Key: string;
        finalUrl: string;
      };

      // Step 2: Upload file bytes directly to S3 (no Next.js in the path)
      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Upload to storage failed (HTTP ${putRes.status})`);
      }

      // Step 3: Confirm upload — save metadata to DB and get back the file record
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
      const data = await confirmRes.json() as { file: { url: string; originalName: string; size: number; mimeType: string } };

      // Auto-populate form fields
      setMaterialForm((prev) => ({
        ...prev,
        url: data.file.url,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
      }));
      setUploadedFileName(data.file.originalName);
      setUploadedFileSize(data.file.size);
      setUploadedMimeType(data.file.mimeType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload file");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleRemoveUploadedFile = () => {
    setUploadedFileName(null);
    setUploadedFileSize(null);
    setUploadedMimeType(null);
    setMaterialForm((prev) => ({ ...prev, url: "" }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleSaveMaterial = async () => {
    if (!materialForm.title.trim()) {
      setError("Material title is required");
      return;
    }

    try {
      setSavingMaterial(true);
      setError("");

      const payload = {
        title: materialForm.title,
        type: selectedMaterialType,
        url: materialForm.url || null,
        duration: materialForm.duration || null,
        fileSize: uploadedFileSize || null,
        mimeType: uploadedMimeType || null,
        audience: materialAudience,
        isDownloadable: materialDownloadable,
      };

      if (editingContent) {
        // Update
        const res = await fetch(`/api/admin/contents/${editingContent.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to update material");
        }
      } else {
        // Create
        const res = await fetch(`/api/admin/modules/${selectedModuleId}/contents`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to add material");
        }
      }

      setShowMaterialForm(false);
      setEditingContent(null);
      setUploadedFileName(null);
      setUploadedFileSize(null);
      setUploadedMimeType(null);
      await fetchCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save material");
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (contentId: string) => {
    if (!confirm("Delete this material?")) return;

    try {
      setDeletingContentId(contentId);
      const res = await fetch(`/api/admin/contents/${contentId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete material");
      }

      await fetchCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete material");
    } finally {
      setDeletingContentId(null);
    }
  };

  // ==========================================================================
  // Helpers
  // ==========================================================================

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "draft":
        return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "archived":
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const totalMaterials = course?.modules.reduce(
    (sum, m) => sum + (m.contents?.length || 0),
    0
  ) || 0;

  // ==========================================================================
  // Render
  // ==========================================================================

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-64 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Course not found
        </h2>
        <button
          onClick={() => router.back()}
          className="mt-4 text-blue-600 hover:underline"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
              {course.title}
            </h1>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(course.status)}`}
            >
              {course.status}
            </span>
          </div>
        </div>
        <button
          onClick={handleDelete}
          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20"
        >
          Delete Course
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-lg px-4 py-3 text-sm font-medium shadow-lg transition-all ${
            toast.type === "success"
              ? "bg-green-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="flex gap-4">
          {["details", "modules", "media", "cohorts"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`border-b-2 px-4 py-2 text-sm font-medium capitalize transition-colors ${activeTab === tab
                ? "border-stone-900 text-stone-900 dark:border-white dark:text-white"
                : "border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
                }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* ================================================================ */}
      {/* Details Tab */}
      {/* ================================================================ */}
      {activeTab === "details" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Course Details
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Title
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={4}
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Duration
              </label>
              <input
                type="text"
                value={formData.duration}
                onChange={(e) =>
                  setFormData({ ...formData, duration: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="live">Live / Instructor-Led</option>
                <option value="recorded">Recorded / Self-Paced</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <CourseThumbnailInput
              value={formData.thumbnailUrl}
              onChange={(thumbnailUrl) =>
                setFormData({ ...formData, thumbnailUrl })
              }
              onError={setError}
              referenceId={course.id}
            />
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* Modules Tab - with materials */}
      {/* ================================================================ */}
      {activeTab === "modules" && (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <div>
              <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
                Curriculum
              </h2>
              <p className="text-sm text-stone-500">
                {course.modules.length} Sections · {totalMaterials} materials
                {reorderSaving && (
                  <span className="ml-2 text-xs text-stone-400">
                    <Loader2 className="inline h-3 w-3 animate-spin" /> Saving order…
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleGenerateModules}
                disabled={generatingModules}
                className="flex items-center gap-2 rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700 hover:bg-purple-50 disabled:opacity-50 dark:border-purple-800 dark:text-purple-400 dark:hover:bg-purple-900/20"
              >
                {generatingModules ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {generatingModules ? "Generating..." : "AI Generate"}
              </button>
              <button
                onClick={handleAddModule}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-3 py-2 text-sm font-semibold text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                <Plus className="h-4 w-4" />
                Add Section
              </button>
            </div>
          </div>

          {/* Module list */}
          {course.modules.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
              <BookOpen className="mb-2 h-10 w-10 text-stone-300" />
              <p className="text-sm font-medium text-stone-500">No modules yet</p>
              <p className="text-xs text-stone-400">
                Add modules manually or use AI to generate them
              </p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={[...course.modules]
                  .sort((a, b) => a.order - b.order)
                  .map((m) => m.id!)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3">
                  {[...course.modules]
                    .sort((a, b) => a.order - b.order)
                    .map((module, index) => {
                      const isExpanded = module.id ? expandedModules.has(module.id) : false;
                      const contents = module.contents || [];
                      const contentCount = contents.length;

                      return (
                        <SortableModuleItem key={module.id || String(index)} id={module.id!}>
                          {(dragHandle) => (
                            <div
                              className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950"
                            >
                              {/* Module header */}
                              <div className="flex items-center justify-between p-4">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  {dragHandle}
                                  <button
                                    onClick={() => module.id && toggleModule(module.id)}
                                    className="shrink-0 rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                                  >
                            {isExpanded ? (
                              <ChevronDown className="h-5 w-5 text-stone-500" />
                            ) : (
                              <ChevronRight className="h-5 w-5 text-stone-500" />
                            )}
                          </button>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-bold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                            {String(module.order).padStart(2, "0")}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                              {module.title}
                            </p>
                            {module.description && (
                              <p className="text-xs text-stone-500 line-clamp-1">
                                {module.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                            {contentCount} material{contentCount !== 1 ? "s" : ""}
                          </span>
                          <button
                            onClick={() => module.id && openAddMaterial(module.id)}
                            className="flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                          >
                            <Plus className="h-3 w-3" />
                            Add Material
                          </button>
                          <button
                            onClick={() => handleEditModule(module)}
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => module.id && handleDeleteModule(module.id)}
                            disabled={deletingModuleId === module.id}
                            className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-900/20"
                          >
                            {deletingModuleId === module.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Expanded content list */}
                      {isExpanded && (
                        <div className="border-t border-stone-100 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-900/50">
                          {contents.length === 0 ? (
                            <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-stone-400">
                              <BookOpen className="h-4 w-4" />
                              No materials added yet
                            </div>
                          ) : (
                            <div className="divide-y divide-stone-100 dark:divide-stone-800">
                              {contents
                                .sort((a, b) => a.order - b.order)
                                .map((content, ci) => {
                                  const config = getMaterialConfig(content.type);
                                  const Icon = config.icon;
                                  return (
                                    <div
                                      key={content.id}
                                      className="group flex items-center justify-between px-4 py-3 hover:bg-stone-100/50 dark:hover:bg-stone-800/50"
                                    >
                                      <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <span className="text-xs text-stone-400 w-5 text-right shrink-0">
                                          {String(ci + 1).padStart(2, "0")}
                                        </span>
                                        <div
                                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.color}`}
                                        >
                                          <Icon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                          <p className="text-sm font-medium text-stone-800 dark:text-stone-200 truncate">
                                            {content.title}
                                          </p>
                                          <div className="flex items-center gap-2 text-[11px] text-stone-400">
                                            <span className="capitalize">{config.label}</span>
                                            {content.audience && content.audience !== "all" && (
                                              <>
                                                <span>·</span>
                                                <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ${content.audience === "mentor"
                                                    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                                    : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                                  }`}>
                                                  {content.audience === "mentor" ? "Teaching" : "Study"}
                                                </span>
                                              </>
                                            )}
                                            {content.isDownloadable === false && (
                                              <>
                                                <span>·</span>
                                                <span className="text-orange-500">🔒 No download</span>
                                              </>
                                            )}
                                            {content.duration && (
                                              <>
                                                <span>·</span>
                                                <span>{content.duration}</span>
                                              </>
                                            )}
                                            {content.fileSize && (
                                              <>
                                                <span>·</span>
                                                <span>{formatFileSize(content.fileSize)}</span>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Content actions */}
                                      <div className="shrink-0">
                                        <RowActionsMenu buttonClassName="rounded-lg p-1 text-stone-400 opacity-0 transition-opacity hover:bg-stone-200 group-hover:opacity-100 dark:hover:bg-stone-700">
                                          {(close) => (
                                            <>
                                              {content.url && (
                                                <a
                                                  href={content.url}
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
                                                  openEditMaterial(content, module.id!);
                                                  close();
                                                }}
                                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800"
                                              >
                                                <Edit3 className="h-3 w-3" />
                                                Edit
                                              </button>
                                              <button
                                                onClick={() => {
                                                  handleDeleteMaterial(content.id);
                                                  close();
                                                }}
                                                disabled={
                                                  deletingContentId === content.id
                                                }
                                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10"
                                              >
                                                {deletingContentId === content.id ? (
                                                  <Loader2 className="h-3 w-3 animate-spin" />
                                                ) : (
                                                  <Trash2 className="h-3 w-3" />
                                                )}
                                                Delete
                                              </button>
                                            </>
                                          )}
                                        </RowActionsMenu>
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          )}

                          {/* Quick add from expanded view */}
                          <div className="border-t border-stone-100 px-4 py-2 dark:border-stone-800">
                            <button
                              onClick={() => module.id && openAddMaterial(module.id)}
                              className="flex items-center gap-1.5 py-1 text-xs font-medium text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
                            >
                              <Plus className="h-3 w-3" />
                              Add Material
                            </button>
                          </div>
                        </div>
                      )}
                            </div>
                          )}
                        </SortableModuleItem>
                      );
                    })}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* Media Tab */}
      {/* ================================================================ */}
      {activeTab === "media" && (() => {
        // Aggregate all content items from all modules
        const allMedia = course.modules
          .flatMap((m) =>
            (m.contents || []).map((c) => ({
              ...c,
              moduleName: m.title,
              moduleOrder: m.order,
            }))
          )
          .filter((c) => c.url);

        const filteredMedia =
          mediaFilter === "all"
            ? allMedia
            : allMedia.filter((c) => c.type === mediaFilter);

        const filterOptions = [
          { key: "all", label: "All", count: allMedia.length },
          { key: "video", label: "Videos", count: allMedia.filter((c) => c.type === "video").length },
          { key: "image", label: "Images", count: allMedia.filter((c) => c.type === "image").length },
          { key: "pdf", label: "PDFs", count: allMedia.filter((c) => c.type === "pdf").length },
          { key: "audio", label: "Audio", count: allMedia.filter((c) => c.type === "audio").length },
          { key: "doc", label: "Documents", count: allMedia.filter((c) => c.type === "doc").length },
          { key: "slide", label: "Slides", count: allMedia.filter((c) => c.type === "slide").length },
          { key: "youtube", label: "YouTube", count: allMedia.filter((c) => c.type === "youtube").length },
          { key: "link", label: "Links", count: allMedia.filter((c) => c.type === "link").length },
        ].filter((f) => f.key === "all" || f.count > 0);

        return (
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div>
                <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
                  Media Library
                </h2>
                <p className="text-sm text-stone-500">
                  {allMedia.length} file{allMedia.length !== 1 ? "s" : ""} uploaded across all modules
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Filter className="mr-1 h-4 w-4 text-stone-400" />
                {filterOptions.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setMediaFilter(f.key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${mediaFilter === f.key
                      ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900"
                      : "text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                      }`}
                  >
                    {f.label}
                    <span className="ml-1 opacity-60">{f.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Grid */}
            {filteredMedia.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                <FolderOpen className="mb-2 h-10 w-10 text-stone-300" />
                <p className="text-sm font-medium text-stone-500">
                  {allMedia.length === 0
                    ? "No media uploaded yet"
                    : "No media matches this filter"}
                </p>
                <p className="text-xs text-stone-400">
                  Upload files when adding materials to modules
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredMedia.map((item) => {
                  const config = getMaterialConfig(item.type);
                  const Icon = config.icon;
                  return (
                    <a
                      key={item.id}
                      href={item.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group overflow-hidden rounded-xl border border-stone-200 bg-white transition-all hover:shadow-md hover:border-stone-300 dark:border-stone-800 dark:bg-stone-950 dark:hover:border-stone-600"
                    >
                      {/* Preview area */}
                      <div className={`flex h-28 items-center justify-center ${config.color.split(" ").slice(1).join(" ")}`}>
                        <Icon className="h-10 w-10 opacity-60" />
                      </div>
                      {/* Info */}
                      <div className="p-3">
                        <p className="text-sm font-medium text-stone-800 dark:text-stone-200 truncate">
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-[11px] text-stone-400 truncate">
                            {item.moduleName}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.fileSize && (
                              <span className="text-[11px] text-stone-400">
                                {formatFileSize(item.fileSize)}
                              </span>
                            )}
                            <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ${config.color}`}>
                              {config.label}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-stone-400 opacity-0 transition-opacity group-hover:opacity-100">
                          <ExternalLink className="h-3 w-3" />
                          Open file
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ================================================================ */}
      {/* Cohorts Tab */}
      {/* ================================================================ */}
      {activeTab === "cohorts" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Cohorts ({course.cohorts.length})
            </h2>
            <Link
              href={`/admin/cohorts/new?courseId=${course.id}`}
              className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <Plus className="h-4 w-4" />
              Add Cohort
            </Link>
          </div>

          {course.cohorts.length === 0 ? (
            <div className="mt-6 text-center py-8">
              <GraduationCap className="mx-auto h-12 w-12 text-stone-400" />
              <p className="mt-2 text-stone-500">No cohorts yet</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {course.cohorts.map((cohort) => (
                <Link
                  key={cohort.id}
                  href={`/admin/cohorts/${cohort.id}`}
                  className="flex items-center justify-between rounded-lg border border-stone-200 p-4 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {cohort.name}
                    </p>
                    <p className="text-sm text-stone-500">
                      {new Date(cohort.startDate).toLocaleDateString()} -{" "}
                      {new Date(cohort.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 text-sm text-stone-500">
                      <Users className="h-4 w-4" />
                      {cohort.learnerCount}
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(cohort.status)}`}
                    >
                      {cohort.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* Module Modal */}
      {/* ================================================================ */}
      {showModuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                {editingModule ? "Edit Module" : "Add Module"}
              </h3>
              <button
                onClick={() => setShowModuleModal(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Title *
                </label>
                <input
                  type="text"
                  value={moduleForm.title}
                  onChange={(e) =>
                    setModuleForm({ ...moduleForm, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="e.g., Introduction to React"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Description
                </label>
                <textarea
                  value={moduleForm.description}
                  onChange={(e) =>
                    setModuleForm({ ...moduleForm, description: e.target.value })
                  }
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="What will learners learn in this module?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Duration
                </label>
                <input
                  type="text"
                  value={moduleForm.duration}
                  onChange={(e) =>
                    setModuleForm({ ...moduleForm, duration: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="e.g., 2 hours"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowModuleModal(false)}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveModule}
                disabled={savingModule}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {savingModule ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {savingModule ? "Saving..." : "Save Module"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* Material Type Selector Modal */}
      {/* ================================================================ */}
      {showMaterialTypeModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-black/50">
          <div className="mx-4 w-full max-w-lg rounded-t-xl sm:rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                  Add Material
                </h3>
                <p className="text-sm text-stone-500">
                  Select material type
                </p>
              </div>
              <button
                onClick={() => setShowMaterialTypeModal(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-3">
              {MATERIAL_TYPES.map((mat) => {
                const Icon = mat.icon;
                return (
                  <button
                    key={mat.type}
                    onClick={() => selectMaterialType(mat.type)}
                    className="flex flex-col items-center gap-2 rounded-xl border border-stone-200 p-4 transition-all hover:border-stone-400 hover:shadow-sm dark:border-stone-700 dark:hover:border-stone-500"
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${mat.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                      {mat.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowMaterialTypeModal(false)}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* Material Form Modal */}
      {/* ================================================================ */}
      {showMaterialForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {(() => {
                  const config = getMaterialConfig(selectedMaterialType);
                  const Icon = config.icon;
                  return (
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${config.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  );
                })()}
                <div>
                  <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                    {editingContent ? "Edit" : "Add"} {getMaterialConfig(selectedMaterialType).label}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowMaterialForm(false);
                  setEditingContent(null);
                }}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Title *
                </label>
                <input
                  type="text"
                  value={materialForm.title}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder={`e.g., ${getMaterialConfig(selectedMaterialType).label} title`}
                />
              </div>

              {/* File Upload Zone — only for uploadable types */}
              {UPLOADABLE_TYPES.has(selectedMaterialType) && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Upload File
                  </label>
                  {uploadedFileName ? (
                    // Uploaded file preview
                    <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 dark:border-green-800 dark:bg-green-900/20">
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-green-800 dark:text-green-300 truncate">
                            {uploadedFileName}
                          </p>
                          {uploadedFileSize && (
                            <p className="text-xs text-green-600 dark:text-green-400">
                              {formatFileSize(uploadedFileSize)}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveUploadedFile}
                        className="shrink-0 rounded-lg p-1 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : uploadingFile ? (
                    // Upload in progress
                    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-blue-300 bg-blue-50/50 px-4 py-8 dark:border-blue-700 dark:bg-blue-900/10">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                      <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        Uploading...
                      </p>
                    </div>
                  ) : (
                    // Drop zone
                    <div
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onClick={() => {
                        const input = document.getElementById("material-file-input") as HTMLInputElement;
                        input?.click();
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 transition-colors ${isDragging
                        ? "border-blue-400 bg-blue-50 dark:border-blue-600 dark:bg-blue-900/20"
                        : "border-stone-300 bg-stone-50/50 hover:border-stone-400 hover:bg-stone-100/50 dark:border-stone-700 dark:bg-stone-800/30 dark:hover:border-stone-600"
                        }`}
                    >
                      <Upload className="h-8 w-8 text-stone-400" />
                      <div className="text-center">
                        <p className="text-sm font-medium text-stone-600 dark:text-stone-300">
                          Drop file here or{" "}
                          <span className="text-blue-600 dark:text-blue-400">browse</span>
                        </p>
                        <p className="mt-0.5 text-xs text-stone-400">
                          Max 500 MB
                        </p>
                      </div>
                      <input
                        id="material-file-input"
                        type="file"
                        className="hidden"
                        accept={UPLOAD_ACCEPT[selectedMaterialType] || "*/*"}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* URL field */}
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  {selectedMaterialType === "link"
                    ? "URL *"
                    : selectedMaterialType === "youtube"
                      ? "YouTube URL *"
                      : uploadedFileName
                        ? "File URL (auto-filled)"
                        : "Or paste URL directly"}
                </label>
                <input
                  type="url"
                  value={materialForm.url}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, url: e.target.value })
                  }
                  disabled={!!uploadedFileName}
                  className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none disabled:bg-stone-100 disabled:text-stone-500 dark:border-stone-700 dark:bg-stone-800 dark:disabled:bg-stone-800/60"
                  placeholder={
                    selectedMaterialType === "youtube"
                      ? "https://www.youtube.com/watch?v=..."
                      : selectedMaterialType === "link"
                        ? "https://example.com"
                        : "https://storage.example.com/file.pdf"
                  }
                />
                {!UPLOADABLE_TYPES.has(selectedMaterialType) && (
                  <p className="mt-1 text-xs text-stone-400">
                    Paste the URL for this material
                  </p>
                )}
              </div>

              {(selectedMaterialType === "video" ||
                selectedMaterialType === "audio" ||
                selectedMaterialType === "youtube") && (
                  <div>
                    <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                      Duration
                    </label>
                    <input
                      type="text"
                      value={materialForm.duration}
                      onChange={(e) =>
                        setMaterialForm({
                          ...materialForm,
                          duration: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                      placeholder="e.g., 15 min"
                    />
                  </div>
                )}

              {/* Audience Picker */}
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                  Audience
                </label>
                <div className="flex gap-2">
                  {[
                    { value: "all", label: "Everyone", desc: "Mentors & Learners" },
                    { value: "mentor", label: "Teaching Material", desc: "Mentors only" },
                    { value: "learner", label: "Study Material", desc: "Learners only" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setMaterialAudience(opt.value);
                        if (opt.value === "mentor") setMaterialDownloadable(false);
                        else setMaterialDownloadable(true);
                      }}
                      className={`flex-1 rounded-lg border px-3 py-2 text-left transition-colors ${materialAudience === opt.value
                          ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/20"
                          : "border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600"
                        }`}
                    >
                      <div className="text-sm font-medium text-stone-800 dark:text-stone-200">
                        {opt.label}
                      </div>
                      <div className="text-[11px] text-stone-400">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Downloadable Toggle */}
              <div className="flex items-center justify-between rounded-lg border border-stone-200 px-4 py-3 dark:border-stone-700">
                <div>
                  <div className="text-sm font-medium text-stone-700 dark:text-stone-300">
                    Allow Download
                  </div>
                  <div className="text-[11px] text-stone-400">
                    {materialAudience === "mentor"
                      ? "Teaching materials are non-downloadable by default"
                      : "Users can download this material"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMaterialDownloadable(!materialDownloadable)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${materialDownloadable
                      ? "bg-blue-600"
                      : "bg-stone-300 dark:bg-stone-600"
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${materialDownloadable ? "translate-x-6" : "translate-x-1"
                      }`}
                  />
                </button>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowMaterialForm(false);
                  setEditingContent(null);
                }}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMaterial}
                disabled={savingMaterial}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {savingMaterial ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {savingMaterial ? "Saving..." : editingContent ? "Update" : "Add Material"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
