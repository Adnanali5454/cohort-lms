"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Plus, Trash2, Sparkles, Loader2 } from "lucide-react";
import { CourseThumbnailInput } from "@/app/components/admin/CourseThumbnailInput";

interface Module {
  title: string;
  description: string;
  order: number;
}

export default function CreateCoursePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatingModules, setGeneratingModules] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: "",
    type: "live",
    status: "draft",
    thumbnailUrl: "",
  });

  const [modules, setModules] = useState<Module[]>([]);

  const addModule = () => {
    setModules([
      ...modules,
      { title: "", description: "", order: modules.length + 1 },
    ]);
  };

  const removeModule = (index: number) => {
    setModules(modules.filter((_, i) => i !== index));
  };

  const updateModule = (index: number, field: keyof Module, value: string | number) => {
    const updated = [...modules];
    updated[index] = { ...updated[index], [field]: value };
    setModules(updated);
  };

  const handleGenerateModules = async () => {
    if (!formData.title.trim()) {
      setError("Please enter a course title first to generate modules");
      return;
    }

    try {
      setGeneratingModules(true);
      setError("");

      const res = await fetch("/api/admin/courses/generate-modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          moduleCount: 5,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to generate modules");
      }

      const data = await res.json();

      // Replace existing modules with generated ones
      setModules(
        data.modules.map((m: { title: string; description: string; order: number }) => ({
          title: m.title,
          description: m.description,
          order: m.order,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate modules");
    } finally {
      setGeneratingModules(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.title) {
      setError("Course title is required");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          modules: modules.filter((m) => m.title),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        router.push(`/admin/courses/${data.id}`);
      } else {
        const data = await res.json();
        setError(data.error || "Failed to create course");
      }
    } catch (err) {
      setError("Failed to create course");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Create New Course
        </h1>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Course Information
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Course Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="Enter course title"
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
                placeholder="Describe the course..."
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
                placeholder="e.g., 8 weeks"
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
            />
          </div>
        </div>

        {/* Modules */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Course Modules
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateModules}
                disabled={generatingModules || !formData.title.trim()}
                className="flex items-center gap-2 rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700 hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-purple-800 dark:text-purple-400 dark:hover:bg-purple-900/20"
                title={!formData.title.trim() ? "Enter a course title first" : "Generate modules with AI"}
              >
                {generatingModules ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {generatingModules ? "Generating..." : "AI Generate"}
              </button>
              <button
                type="button"
                onClick={addModule}
                className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
              >
                <Plus className="h-4 w-4" />
                Add Module
              </button>
            </div>
          </div>

          {modules.length === 0 ? (
            <div className="mt-4 text-center py-8 border-2 border-dashed border-stone-200 rounded-lg dark:border-stone-700">
              <Sparkles className="mx-auto h-8 w-8 text-purple-400" />
              <p className="mt-2 text-sm text-stone-500">
                No modules added yet.
              </p>
              <p className="text-xs text-stone-400">
                Click &quot;AI Generate&quot; to auto-create modules or add them manually.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {modules.map((module, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-stone-200 p-4 dark:border-stone-700"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-sm font-medium text-stone-500">
                      Module {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeModule(index)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 space-y-3">
                    <input
                      type="text"
                      value={module.title}
                      onChange={(e) =>
                        updateModule(index, "title", e.target.value)
                      }
                      className="w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                      placeholder="Module title"
                    />
                    <textarea
                      value={module.description}
                      onChange={(e) =>
                        updateModule(index, "description", e.target.value)
                      }
                      rows={2}
                      className="w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                      placeholder="Module description"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
          >
            <Save className="h-4 w-4" />
            {loading ? "Creating..." : "Create Course"}
          </button>
        </div>
      </form>
    </div>
  );
}
