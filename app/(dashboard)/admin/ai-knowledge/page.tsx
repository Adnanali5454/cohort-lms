"use client";

import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Power, Sparkles } from "lucide-react";

interface KnowledgeEntry {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  isActive: boolean;
  displayOrder: number | null;
  createdAt: string;
  updatedAt: string;
}

interface FormState {
  id?: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  question: "",
  answer: "",
  category: "",
  displayOrder: "",
  isActive: true,
};

export default function AIKnowledgePage() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ai-knowledge");
      if (res.ok) {
        const data = await res.json();
        setEntries(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to load knowledge entries:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (entry: KnowledgeEntry) => {
    setForm({
      id: entry.id,
      question: entry.question,
      answer: entry.answer,
      category: entry.category ?? "",
      displayOrder: entry.displayOrder?.toString() ?? "",
      isActive: entry.isActive,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    try {
      const payload = {
        question: form.question.trim(),
        answer: form.answer.trim(),
        category: form.category.trim() || null,
        displayOrder: form.displayOrder ? Number(form.displayOrder) : null,
        isActive: form.isActive,
      };
      const url = form.id
        ? `/api/admin/ai-knowledge/${form.id}`
        : "/api/admin/ai-knowledge";
      const method = form.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setShowForm(false);
        setForm(EMPTY_FORM);
        await fetchEntries();
      } else {
        const body = await res.json().catch(() => ({}));
        alert(body.error || "Failed to save entry");
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (entry: KnowledgeEntry) => {
    try {
      await fetch(`/api/admin/ai-knowledge/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !entry.isActive }),
      });
      setEntries((prev) =>
        prev.map((e) =>
          e.id === entry.id ? { ...e, isActive: !entry.isActive } : e
        )
      );
    } catch (err) {
      console.error("Failed to toggle entry:", err);
    }
  };

  const handleDelete = async (entry: KnowledgeEntry) => {
    if (!confirm(`Delete this knowledge entry?\n\n"${entry.question}"`)) return;
    try {
      const res = await fetch(`/api/admin/ai-knowledge/${entry.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEntries((prev) => prev.filter((e) => e.id !== entry.id));
      }
    } catch (err) {
      console.error("Failed to delete entry:", err);
    }
  };

  const activeCount = entries.filter((e) => e.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900 dark:text-stone-100">
            <Sparkles className="h-6 w-6 text-purple-500" />
            AI Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Train the learner support bot. {activeCount} active{" "}
            {activeCount === 1 ? "entry" : "entries"}.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
        >
          <Plus className="h-4 w-4" />
          New Entry
        </button>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
        </div>
      ) : entries.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
          <Sparkles className="mb-2 h-8 w-8 text-stone-300" />
          <p className="text-sm text-stone-400">
            No knowledge entries yet — add the first one so the bot can answer.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className={`rounded-xl border bg-white p-4 dark:bg-stone-950 ${
                entry.isActive
                  ? "border-stone-200 dark:border-stone-800"
                  : "border-stone-200/50 opacity-60 dark:border-stone-800/50"
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.category && (
                      <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                        {entry.category}
                      </span>
                    )}
                    {!entry.isActive && (
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500 dark:bg-stone-800">
                        Inactive
                      </span>
                    )}
                    {entry.displayOrder != null && (
                      <span className="text-[11px] text-stone-400">
                        #{entry.displayOrder}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-semibold text-stone-900 dark:text-stone-100">
                    {entry.question}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-stone-600 dark:text-stone-400">
                    {entry.answer}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => toggleActive(entry)}
                    title={entry.isActive ? "Deactivate" : "Activate"}
                    className="rounded-lg p-2 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-300"
                  >
                    <Power className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => openEdit(entry)}
                    title="Edit"
                    className="rounded-lg p-2 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-300"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(entry)}
                    title="Delete"
                    className="rounded-lg p-2 text-stone-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900"
          >
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              {form.id ? "Edit knowledge entry" : "New knowledge entry"}
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              The bot uses this to recognise the question and reply with the answer.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Question
                </label>
                <input
                  type="text"
                  value={form.question}
                  onChange={(e) => setForm({ ...form, question: e.target.value })}
                  placeholder="e.g. I want to change my batch"
                  required
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Answer / Resolution
                </label>
                <textarea
                  value={form.answer}
                  onChange={(e) => setForm({ ...form, answer: e.target.value })}
                  placeholder="What should the bot say or do when this question comes up?"
                  rows={5}
                  required
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Fees, Attendance"
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Display order (optional)
                  </label>
                  <input
                    type="number"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                    placeholder="1, 2, 3..."
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4"
                />
                Active (bot will use this entry)
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                {saving ? "Saving..." : form.id ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
