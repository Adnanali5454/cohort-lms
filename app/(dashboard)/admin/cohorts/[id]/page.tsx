"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Users,
  UserPlus,
  Calendar,
  UserCog,
  Search,
  X,
  Check,
  Loader2,
  Trash2,
} from "lucide-react";
import { ConfirmModal } from "@/app/components/modals";
import { useAppStore } from "@/app/lib/store";

interface Learner {
  id: string;
  name: string;
  email: string;
  progress: number;
  score: number;
  status: string;
}

interface Cohort {
  id: string;
  name: string;
  course: { id: string; title: string };
  mentor: { id: string; name: string; email: string } | null;
  startDate: string;
  endDate: string;
  status: string;
  maxLearners: number;
  learners: Learner[];
}

interface Mentor {
  id: string;
  name: string;
  email: string;
}

export default function CohortDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useAppStore();
  const [cohort, setCohort] = useState<Cohort | null>(null);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [enrollEmail, setEnrollEmail] = useState("");
  const [learnerSearch, setLearnerSearch] = useState("");
  const [searchResults, setSearchResults] = useState<{ id: string; name: string; email: string }[]>([]);
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    startDate: "",
    endDate: "",
    status: "",
    maxLearners: 30,
    mentorId: "",
  });

  useEffect(() => {
    if (params.id) {
      fetchCohort();
      fetchMentors();
    }
  }, [params.id]);

  const fetchCohort = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/cohorts/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch cohort");
      const data = await res.json();
      setCohort(data);
      setFormData({
        name: data.name,
        startDate: data.startDate.split("T")[0],
        endDate: data.endDate.split("T")[0],
        status: data.status,
        maxLearners: data.maxLearners,
        mentorId: data.mentor?.id || "",
      });
    } catch {
      setError("Failed to load cohort");
    } finally {
      setLoading(false);
    }
  };

  const fetchMentors = async () => {
    try {
      const res = await fetch("/api/admin/mentors");
      const data = await res.json();
      setMentors(data.data || []);
    } catch (err) {
      console.error("Failed to fetch mentors:", err);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      const res = await fetch(`/api/admin/cohorts/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update cohort");
      }

      await fetchCohort();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleAssignMentor = async () => {
    if (!formData.mentorId) return;

    try {
      setSaving(true);
      const res = await fetch(`/api/admin/cohorts/${params.id}/assign-mentor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentorId: formData.mentorId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to assign mentor");
      }

      await fetchCohort();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign mentor");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCohort = async () => {
    try {
      setDeleting(true);
      setError("");

      const res = await fetch(`/api/admin/cohorts/${params.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete cohort");
      }

      showToast({
        type: "success",
        title: "Cohort Deleted",
        message: data.message || "The cohort has been deleted.",
      });
      router.replace("/admin/cohorts");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete cohort";
      setError(message);
      showToast({
        type: "error",
        title: "Delete Failed",
        message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const searchLearners = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      setSearchLoading(true);
      const res = await fetch(`/api/admin/users?role=learner&status=active&search=${encodeURIComponent(query)}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        const learners = data.data || [];
        // Filter out already enrolled learners
        const enrolledIds = new Set(cohort?.learners.map((l) => l.id) || []);
        setSearchResults(learners.filter((l: { id: string }) => !enrolledIds.has(l.id)));
      }
    } catch {
      // ignore
    } finally {
      setSearchLoading(false);
    }
  }, [cohort]);

  useEffect(() => {
    const timer = setTimeout(() => searchLearners(learnerSearch), 300);
    return () => clearTimeout(timer);
  }, [learnerSearch, searchLearners]);

  const toggleLearnerSelection = (id: string) => {
    setSelectedLearnerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleEnrollLearners = async () => {
    setEnrollError("");

    // If IDs are selected, use those; otherwise try email
    if (selectedLearnerIds.length > 0) {
      try {
        setEnrolling(true);
        const res = await fetch(`/api/admin/cohorts/${params.id}/enroll`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ learnerIds: selectedLearnerIds }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to enroll learners");
        }
        closeEnrollModal();
        await fetchCohort();
      } catch (err) {
        setEnrollError(err instanceof Error ? err.message : "Failed to enroll learners");
      } finally {
        setEnrolling(false);
      }
    } else if (enrollEmail) {
      try {
        setEnrolling(true);
        const res = await fetch(`/api/admin/cohorts/${params.id}/enroll`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: enrollEmail }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to enroll learner");
        }
        closeEnrollModal();
        await fetchCohort();
      } catch (err) {
        setEnrollError(err instanceof Error ? err.message : "Failed to enroll learner");
      } finally {
        setEnrolling(false);
      }
    } else {
      setEnrollError("Search and select learners, or enter an email address");
    }
  };

  const closeEnrollModal = () => {
    setShowEnrollModal(false);
    setEnrollEmail("");
    setLearnerSearch("");
    setSearchResults([]);
    setSelectedLearnerIds([]);
    setEnrollError("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "upcoming":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "completed":
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-64 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Cohort not found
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
              {cohort.name}
            </h1>
            <p className="text-sm text-stone-500">{cohort.course.title}</p>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${getStatusColor(cohort.status)}`}
        >
          {cohort.status}
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="flex gap-4">
          {["overview", "learners", "settings"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`border-b-2 px-4 py-2 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? "border-stone-900 text-stone-900 dark:border-white dark:text-white"
                  : "border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Stats */}
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">
                  {cohort.learners.length}
                </p>
                <p className="text-sm text-stone-500">Enrolled Learners</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
                <Calendar className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-stone-900 dark:text-white">
                  {new Date(cohort.startDate).toLocaleDateString()}
                </p>
                <p className="text-sm text-stone-500">Start Date</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
                <UserCog className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-stone-900 dark:text-white">
                  {cohort.mentor?.name || "Not assigned"}
                </p>
                <p className="text-sm text-stone-500">Mentor</p>
              </div>
            </div>
          </div>

          {/* Mentor Assignment */}
          <div className="lg:col-span-3 rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Assign Mentor
            </h2>
            <div className="mt-4 flex gap-4">
              <select
                value={formData.mentorId}
                onChange={(e) =>
                  setFormData({ ...formData, mentorId: e.target.value })
                }
                className="flex-1 rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="">Select a mentor</option>
                {mentors.map((mentor) => (
                  <option key={mentor.id} value={mentor.id}>
                    {mentor.name} ({mentor.email})
                  </option>
                ))}
              </select>
              <button
                onClick={handleAssignMentor}
                disabled={!formData.mentorId || saving}
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "learners" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Learners ({cohort.learners.length} / {cohort.maxLearners})
            </h2>
            <button
              onClick={() => setShowEnrollModal(true)}
              className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <UserPlus className="h-4 w-4" />
              Enroll Learner
            </button>
          </div>

          {cohort.learners.length === 0 ? (
            <div className="mt-6 text-center py-8">
              <Users className="mx-auto h-12 w-12 text-stone-400" />
              <p className="mt-2 text-stone-500">No learners enrolled yet</p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-stone-200 dark:border-stone-700">
                    <th className="px-4 py-2 text-left text-sm font-medium text-stone-500">
                      Learner
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-stone-500">
                      Progress
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-stone-500">
                      Score
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-stone-500">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cohort.learners.map((learner) => (
                    <tr
                      key={learner.id}
                      className="border-b border-stone-100 dark:border-stone-800"
                    >
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-stone-900 dark:text-white">
                            {learner.name}
                          </p>
                          <p className="text-sm text-stone-500">{learner.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 rounded-full bg-stone-100 dark:bg-stone-800">
                            <div
                              className="h-2 rounded-full bg-blue-500"
                              style={{ width: `${learner.progress}%` }}
                            />
                          </div>
                          <span className="text-sm text-stone-600 dark:text-stone-400">
                            {learner.progress.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-stone-900 dark:text-white">
                        {learner.score.toFixed(0)}%
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            learner.status === "active"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
                          }`}
                        >
                          {learner.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "settings" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Cohort Settings
          </h2>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Cohort Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Start Date
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                End Date
              </label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Max Learners
              </label>
              <input
                type="number"
                value={formData.maxLearners}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    maxLearners: parseInt(e.target.value) || 30,
                  })
                }
                min={1}
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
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
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving || deleting}
              className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>

          <div className="mt-6 border-t border-stone-200 pt-6 dark:border-stone-800">
            <div className="flex flex-col gap-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-red-900 dark:text-red-200">
                  Delete Cohort
                </h3>
                <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                  Permanently remove this cohort and its cohort-specific records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {deleting ? "Deleting..." : "Delete Cohort"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enroll Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                Enroll Learners
              </h3>
              <button
                onClick={closeEnrollModal}
                className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            {enrollError && (
              <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">
                {enrollError}
              </div>
            )}

            {/* Search for learners */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Search Learners
              </label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={learnerSearch}
                  onChange={(e) => setLearnerSearch(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 py-2 pl-10 pr-4 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="Search by name or email..."
                />
              </div>

              {/* Search Results */}
              {searchLoading && (
                <div className="mt-2 flex items-center gap-2 text-sm text-stone-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching...
                </div>
              )}
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-stone-200 dark:border-stone-700">
                  {searchResults.map((learner) => (
                    <button
                      key={learner.id}
                      onClick={() => toggleLearnerSelection(learner.id)}
                      className={`flex w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                        selectedLearnerIds.includes(learner.id)
                          ? "bg-blue-50 dark:bg-blue-900/20"
                          : "hover:bg-stone-50 dark:hover:bg-stone-800"
                      }`}
                    >
                      <div className={`flex h-5 w-5 items-center justify-center rounded border ${
                        selectedLearnerIds.includes(learner.id)
                          ? "border-blue-500 bg-blue-500 text-white"
                          : "border-stone-300 dark:border-stone-600"
                      }`}>
                        {selectedLearnerIds.includes(learner.id) && (
                          <Check className="h-3 w-3" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 dark:text-white truncate">
                          {learner.name}
                        </p>
                        <p className="text-xs text-stone-500 truncate">{learner.email}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {learnerSearch.length >= 2 && !searchLoading && searchResults.length === 0 && (
                <p className="mt-2 text-sm text-stone-500">No learners found</p>
              )}
            </div>

            {selectedLearnerIds.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  {selectedLearnerIds.length} learner{selectedLearnerIds.length > 1 ? "s" : ""} selected
                </p>
              </div>
            )}

            {/* Divider */}
            <div className="my-4 flex items-center gap-3">
              <div className="flex-1 border-t border-stone-200 dark:border-stone-700" />
              <span className="text-xs text-stone-400">or enroll by email</span>
              <div className="flex-1 border-t border-stone-200 dark:border-stone-700" />
            </div>

            {/* Direct email enrollment */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Learner Email
              </label>
              <input
                type="email"
                value={enrollEmail}
                onChange={(e) => setEnrollEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="learner@example.com"
                disabled={selectedLearnerIds.length > 0}
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={closeEnrollModal}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleEnrollLearners}
                disabled={enrolling || (selectedLearnerIds.length === 0 && !enrollEmail)}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {enrolling && <Loader2 className="h-4 w-4 animate-spin" />}
                {enrolling ? "Enrolling..." : selectedLearnerIds.length > 0
                  ? `Enroll ${selectedLearnerIds.length} Learner${selectedLearnerIds.length > 1 ? "s" : ""}`
                  : "Enroll"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteCohort}
        title="Delete Cohort"
        message="Confirm if you want to delete this Cohort? Remember, This cohort will be deleted permanently."
        confirmText="Yes"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
