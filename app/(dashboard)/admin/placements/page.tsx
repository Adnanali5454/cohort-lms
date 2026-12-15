"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Briefcase,
  Plus,
  Search,
  Building2,
  Calendar,
  DollarSign,
  Edit2,
  Trash2,
  Loader2,
  X,
  Upload,
  Video,
  Image as ImageIcon,
  FileText,
  ExternalLink,
  Eye,
  EyeOff,
  Linkedin,
} from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: string;
  enrolledCohorts: Array<{
    cohortId: string;
    cohortName: string;
    courseId: string;
    courseName: string;
  }>;
}

interface Course {
  id: string;
  title: string;
}

interface Cohort {
  id: string;
  name: string;
  courseId: string;
}

interface Placement {
  id: string;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  course: { id: string; title: string };
  cohortId: string | null;
  cohortName: string;
  company: string;
  role: string;
  ctc: string | null;
  placementDate: string;
  description: string | null;
  testimonialPhotoUrl: string | null;
  testimonialVideoUrl: string | null;
  linkedinUrl: string | null;
  isPublished: boolean;
  createdAt: string;
}

export default function AdminPlacementsPage() {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingPlacement, setEditingPlacement] = useState<Placement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  // User search state
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<User[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const userSearchRef = useRef<HTMLDivElement>(null);

  // Courses and cohorts for filters and form
  const [courses, setCourses] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [formCohorts, setFormCohorts] = useState<Cohort[]>([]);

  const [formData, setFormData] = useState({
    userId: "",
    courseId: "",
    cohortId: "",
    company: "",
    role: "",
    ctc: "",
    placementDate: "",
    description: "",
    testimonialPhotoUrl: "",
    testimonialVideoUrl: "",
    linkedinUrl: "",
    isPublished: false,
  });

  // File upload states
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userSearchRef.current && !userSearchRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch courses on mount
  useEffect(() => {
    fetchCourses();
  }, []);

  // Fetch cohorts when course filter changes
  useEffect(() => {
    if (courseFilter) {
      fetchCohorts(courseFilter);
    } else {
      setCohorts([]);
    }
  }, [courseFilter]);

  // Fetch placements
  useEffect(() => {
    fetchPlacements();
  }, [searchQuery, courseFilter, pagination.page]);

  // Search users with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (userSearchQuery.length >= 2) {
        searchUsers(userSearchQuery);
      } else {
        setUserSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchQuery]);

  const fetchCourses = async () => {
    try {
      const res = await fetch("/api/admin/courses");
      const data = await res.json();
      setCourses(data.data || []);
    } catch (error) {
      console.error("Failed to fetch courses:", error);
    }
  };

  const fetchCohorts = async (courseId: string) => {
    try {
      const res = await fetch(`/api/admin/cohorts?courseId=${courseId}`);
      const data = await res.json();
      setCohorts(data.data || []);
    } catch (error) {
      console.error("Failed to fetch cohorts:", error);
    }
  };

  const fetchPlacements = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (searchQuery) params.set("search", searchQuery);
      if (courseFilter) params.set("courseId", courseFilter);

      const res = await fetch(`/api/admin/placements?${params}`);
      const data = await res.json();
      setPlacements(data.data || []);
      setPagination((prev) => ({
        ...prev,
        total: data.pagination?.total || 0,
        totalPages: data.pagination?.totalPages || 0,
      }));
    } catch (error) {
      console.error("Failed to fetch placements:", error);
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    try {
      setSearchingUsers(true);
      const res = await fetch(`/api/admin/users/search?q=${encodeURIComponent(query)}&role=learner`);
      const data = await res.json();
      setUserSearchResults(data.data || []);
      setShowUserDropdown(true);
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setSearchingUsers(false);
    }
  };

  const selectUser = (user: User) => {
    setSelectedUser(user);
    setFormData((prev) => ({ ...prev, userId: user.id }));
    setUserSearchQuery(user.name);
    setShowUserDropdown(false);

    // If user has only one enrolled cohort, auto-select it
    if (user.enrolledCohorts.length === 1) {
      const cohort = user.enrolledCohorts[0];
      setFormData((prev) => ({
        ...prev,
        userId: user.id,
        courseId: cohort.courseId,
        cohortId: cohort.cohortId,
      }));
      setFormCohorts([{ id: cohort.cohortId, name: cohort.cohortName, courseId: cohort.courseId }]);
    } else if (user.enrolledCohorts.length > 0) {
      // Map enrolled cohorts to form cohorts
      setFormCohorts(
        user.enrolledCohorts.map((c) => ({
          id: c.cohortId,
          name: c.cohortName,
          courseId: c.courseId,
        }))
      );
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const url = editingPlacement
        ? `/api/admin/placements/${editingPlacement.id}`
        : "/api/admin/placements";
      const method = editingPlacement ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        company: formData.company,
        role: formData.role,
        ctc: formData.ctc || null,
        placementDate: formData.placementDate,
        description: formData.description || null,
        testimonialPhotoUrl: formData.testimonialPhotoUrl || null,
        testimonialVideoUrl: formData.testimonialVideoUrl || null,
        linkedinUrl: formData.linkedinUrl || null,
        isPublished: formData.isPublished,
      };

      if (!editingPlacement) {
        payload.userId = formData.userId;
        payload.courseId = formData.courseId;
        payload.cohortId = formData.cohortId || null;
      } else {
        payload.cohortId = formData.cohortId || null;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingPlacement(null);
        resetForm();
        fetchPlacements();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to save placement");
      }
    } catch (error) {
      console.error("Failed to save placement:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this placement record?")) return;

    try {
      await fetch(`/api/admin/placements/${id}`, { method: "DELETE" });
      fetchPlacements();
    } catch (error) {
      console.error("Failed to delete placement:", error);
    }
  };

  const handleFileUpload = async (
    file: File,
    type: "photo" | "video",
    setUploading: (v: boolean) => void
  ) => {
    try {
      setUploading(true);
      const formDataFile = new FormData();
      formDataFile.append("file", file);
      formDataFile.append("type", type === "photo" ? "testimonial_photo" : "testimonial_video");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formDataFile,
      });

      if (res.ok) {
        const data = await res.json();
        if (type === "photo") {
          setFormData((prev) => ({ ...prev, testimonialPhotoUrl: data.url }));
        } else {
          setFormData((prev) => ({ ...prev, testimonialVideoUrl: data.url }));
        }
      } else {
        alert("Failed to upload file");
      }
    } catch (error) {
      console.error("Failed to upload file:", error);
      alert("Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      userId: "",
      courseId: "",
      cohortId: "",
      company: "",
      role: "",
      ctc: "",
      placementDate: "",
      description: "",
      testimonialPhotoUrl: "",
      testimonialVideoUrl: "",
      linkedinUrl: "",
      isPublished: false,
    });
    setSelectedUser(null);
    setUserSearchQuery("");
    setFormCohorts([]);
  };

  const openEditModal = useCallback(
    (placement: Placement) => {
      setEditingPlacement(placement);
      setSelectedUser({
        id: placement.user.id,
        name: placement.user.name,
        email: placement.user.email,
        avatarUrl: placement.user.avatarUrl,
        role: "learner",
        enrolledCohorts: [],
      });
      setUserSearchQuery(placement.user.name);
      setFormData({
        userId: placement.user.id,
        courseId: placement.course.id,
        cohortId: placement.cohortId || "",
        company: placement.company,
        role: placement.role,
        ctc: placement.ctc || "",
        placementDate: placement.placementDate.split("T")[0],
        description: placement.description || "",
        testimonialPhotoUrl: placement.testimonialPhotoUrl || "",
        testimonialVideoUrl: placement.testimonialVideoUrl || "",
        linkedinUrl: placement.linkedinUrl || "",
        isPublished: placement.isPublished,
      });

      // Fetch cohorts for the course
      fetchCohorts(placement.course.id).then(() => {
        setFormCohorts(cohorts.filter((c) => c.courseId === placement.course.id));
      });

      setShowModal(true);
    },
    [cohorts]
  );

  const togglePublished = async (placement: Placement) => {
    try {
      const res = await fetch(`/api/admin/placements/${placement.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !placement.isPublished }),
      });

      if (res.ok) {
        fetchPlacements();
      }
    } catch (error) {
      console.error("Failed to toggle publish status:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Placements
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Track learner job placements and success stories
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingPlacement(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Add Placement
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            placeholder="Search by learner or company..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value);
            setPagination((prev) => ({ ...prev, page: 1 }));
          }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Courses</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
      </div>

      {/* Placements List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : placements.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Briefcase className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No placements found
          </h3>
          <p className="mt-2 text-stone-500">
            {searchQuery || courseFilter
              ? "Try adjusting your filters"
              : "Add placement records to track learner career outcomes"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {placements.map((placement) => (
            <div
              key={placement.id}
              className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold overflow-hidden">
                    {placement.user.avatarUrl ? (
                      <img
                        src={placement.user.avatarUrl}
                        alt={placement.user.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      placement.user.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-stone-900 dark:text-white">
                      {placement.user.name}
                    </h3>
                    <p className="text-sm text-stone-500">{placement.user.email}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-stone-600 dark:text-stone-400">
                      <span className="flex items-center gap-1">
                        <Building2 className="h-4 w-4" />
                        {placement.company}
                      </span>
                      <span className="text-stone-300">•</span>
                      <span>{placement.role}</span>
                      {placement.ctc && (
                        <>
                          <span className="text-stone-300">•</span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4" />
                            {placement.ctc}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-sm text-stone-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(placement.placementDate).toLocaleDateString()}
                      </span>
                      {placement.cohortName && (
                        <>
                          <span className="text-stone-300">•</span>
                          <span>{placement.cohortName}</span>
                        </>
                      )}
                    </div>
                    {placement.description && (
                      <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                        {placement.description}
                      </p>
                    )}
                    {/* Media indicators */}
                    <div className="mt-2 flex items-center gap-2">
                      {placement.testimonialPhotoUrl && (
                        <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                          <ImageIcon className="h-3 w-3" />
                          Photo
                        </span>
                      )}
                      {placement.testimonialVideoUrl && (
                        <span className="flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400">
                          <Video className="h-3 w-3" />
                          Video
                        </span>
                      )}
                      {placement.linkedinUrl && (
                        <a
                          href={placement.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline dark:text-blue-400"
                        >
                          <Linkedin className="h-3 w-3" />
                          LinkedIn
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePublished(placement)}
                    className={`rounded-lg p-2 ${
                      placement.isPublished
                        ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                    }`}
                    title={placement.isPublished ? "Published" : "Not published"}
                  >
                    {placement.isPublished ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    onClick={() => openEditModal(placement)}
                    className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <Edit2 className="h-4 w-4 text-stone-500" />
                  </button>
                  <button
                    onClick={() => handleDelete(placement.id)}
                    className="rounded-lg p-2 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            disabled={pagination.page === 1}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
            }
            disabled={pagination.page === pagination.totalPages}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Next
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 dark:bg-stone-900 my-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                {editingPlacement ? "Edit Placement" : "Add Placement"}
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingPlacement(null);
                  resetForm();
                }}
                className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Student Search */}
              <div ref={userSearchRef} className="relative">
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Student Name *
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => {
                      setUserSearchQuery(e.target.value);
                      if (!editingPlacement) {
                        setSelectedUser(null);
                        setFormData((prev) => ({ ...prev, userId: "" }));
                      }
                    }}
                    disabled={!!editingPlacement}
                    placeholder="Search student by name or email..."
                    className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800"
                  />
                  {searchingUsers && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-stone-400" />
                  )}
                </div>
                {showUserDropdown && userSearchResults.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full rounded-lg border border-stone-200 bg-white shadow-lg dark:border-stone-700 dark:bg-stone-800 max-h-60 overflow-y-auto">
                    {userSearchResults.map((user) => (
                      <button
                        key={user.id}
                        onClick={() => selectUser(user)}
                        className="flex w-full items-center gap-3 px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-700 text-left"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-sm font-medium overflow-hidden">
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            user.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-stone-900 dark:text-white">
                            {user.name}
                          </p>
                          <p className="text-sm text-stone-500">{user.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Course and Cohort Selection */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Course *
                  </label>
                  <select
                    value={formData.courseId}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        courseId: e.target.value,
                        cohortId: "",
                      }));
                      if (e.target.value) {
                        fetchCohorts(e.target.value).then(() => {
                          setFormCohorts(cohorts.filter((c) => c.courseId === e.target.value));
                        });
                      } else {
                        setFormCohorts([]);
                      }
                    }}
                    disabled={!!editingPlacement}
                    className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800"
                  >
                    <option value="">Select Course</option>
                    {selectedUser && selectedUser.enrolledCohorts.length > 0 ? (
                      // Show courses from user's enrollments
                      [...new Map(selectedUser.enrolledCohorts.map((c) => [c.courseId, c])).values()].map(
                        (cohort) => (
                          <option key={cohort.courseId} value={cohort.courseId}>
                            {cohort.courseName}
                          </option>
                        )
                      )
                    ) : (
                      // Show all courses
                      courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.title}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Cohort
                  </label>
                  <select
                    value={formData.cohortId}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, cohortId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  >
                    <option value="">Select Cohort</option>
                    {(selectedUser && selectedUser.enrolledCohorts.length > 0
                      ? selectedUser.enrolledCohorts
                          .filter((c) => c.courseId === formData.courseId)
                          .map((c) => ({ id: c.cohortId, name: c.cohortName, courseId: c.courseId }))
                      : formCohorts.filter((c) => c.courseId === formData.courseId)
                    ).map((cohort) => (
                      <option key={cohort.id} value={cohort.id}>
                        {cohort.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Company and Role */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Company *
                  </label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, company: e.target.value }))
                    }
                    className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                    placeholder="Company name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Role / Position *
                  </label>
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, role: e.target.value }))
                    }
                    className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                    placeholder="Job title"
                  />
                </div>
              </div>

              {/* CTC and Date */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    CTC / Salary
                  </label>
                  <input
                    type="text"
                    value={formData.ctc}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, ctc: e.target.value }))
                    }
                    className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                    placeholder="e.g., 12 LPA"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Placement Date *
                  </label>
                  <input
                    type="date"
                    value={formData.placementDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, placementDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Success Story / Testimonial
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  rows={3}
                  className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="Share the learner's success story..."
                />
              </div>

              {/* LinkedIn URL */}
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                  LinkedIn Profile URL
                </label>
                <input
                  type="url"
                  value={formData.linkedinUrl}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, linkedinUrl: e.target.value }))
                  }
                  className="w-full rounded-lg border border-stone-200 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="https://linkedin.com/in/..."
                />
              </div>

              {/* Testimonial Media */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Photo Upload */}
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Testimonial Photo
                  </label>
                  {formData.testimonialPhotoUrl ? (
                    <div className="relative rounded-lg border border-stone-200 dark:border-stone-700 overflow-hidden">
                      <img
                        src={formData.testimonialPhotoUrl}
                        alt="Testimonial"
                        className="w-full h-32 object-cover"
                      />
                      <button
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, testimonialPhotoUrl: "" }))
                        }
                        className="absolute top-2 right-2 rounded-full bg-red-500 p-1 text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-stone-300 rounded-lg cursor-pointer hover:border-stone-400 dark:border-stone-600 dark:hover:border-stone-500">
                      {uploadingPhoto ? (
                        <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
                      ) : (
                        <>
                          <ImageIcon className="h-8 w-8 text-stone-400" />
                          <span className="mt-2 text-sm text-stone-500">Upload Photo</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleFileUpload(file, "photo", setUploadingPhoto);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* Video Upload */}
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Testimonial Video
                  </label>
                  {formData.testimonialVideoUrl ? (
                    <div className="relative rounded-lg border border-stone-200 dark:border-stone-700 overflow-hidden">
                      <video
                        src={formData.testimonialVideoUrl}
                        className="w-full h-32 object-cover"
                      />
                      <button
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, testimonialVideoUrl: "" }))
                        }
                        className="absolute top-2 right-2 rounded-full bg-red-500 p-1 text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-stone-300 rounded-lg cursor-pointer hover:border-stone-400 dark:border-stone-600 dark:hover:border-stone-500">
                      {uploadingVideo ? (
                        <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
                      ) : (
                        <>
                          <Video className="h-8 w-8 text-stone-400" />
                          <span className="mt-2 text-sm text-stone-500">Upload Video</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleFileUpload(file, "video", setUploadingVideo);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Publish Toggle */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, isPublished: !prev.isPublished }))
                  }
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    formData.isPublished ? "bg-green-500" : "bg-stone-200 dark:bg-stone-700"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.isPublished ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
                <span className="text-sm text-stone-700 dark:text-stone-300">
                  Publish this placement (visible on public pages)
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingPlacement(null);
                  resetForm();
                }}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={
                  submitting ||
                  !formData.userId ||
                  !formData.courseId ||
                  !formData.company ||
                  !formData.role ||
                  !formData.placementDate
                }
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {submitting
                  ? "Saving..."
                  : editingPlacement
                    ? "Update"
                    : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
