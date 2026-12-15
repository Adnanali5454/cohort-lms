"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import PhoneInput from "@/app/components/shared/PhoneInput";
import {
  Users,
  Search,
  Plus,
  Upload,
  Download,
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  Loader2,
  AlertCircle,
  CheckCircle,
  Calendar,
  GraduationCap,
  TrendingUp,
  Eye,
} from "lucide-react";

interface Enrollment {
  cohortId: string;
  cohortName: string;
  courseId: string;
  courseName: string;
  progress: number;
  score: number;
  status: string;
  enrolledAt: string;
  totalFeesPaid: number | null;
  isFeesFullyPaid: boolean;
}

interface Learner {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
  lastLogin: string | null;
  enrollmentCount: number;
  submissionCount: number;
  certificateCount: number;
  avgProgress: number;
  avgScore: number;
  atRiskCount: number;
  enrollments: Enrollment[];
  enrollment?: Enrollment; // Single enrollment when filtering by cohort
}

interface Course {
  id: string;
  title: string;
}

interface Cohort {
  id: string;
  name: string;
  course: { id: string; title: string };
}

interface ImportResult {
  success: boolean;
  email: string;
  name: string;
  error?: string;
  generatedPassword?: string;
  rowNumber?: number;
}

export default function AdminLearnersPage() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedCohorts, setSelectedCohorts] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [showFilters, setShowFilters] = useState(false);

  // Filter Dropdown UI States
  const [showCourseFilterDropdown, setShowCourseFilterDropdown] = useState(false);
  const [showCohortFilterDropdown, setShowCohortFilterDropdown] = useState(false);
  const [showStatusFilterDropdown, setShowStatusFilterDropdown] = useState(false);

  const [courseSearch, setCourseSearch] = useState("");
  const [cohortSearch, setCohortSearch] = useState("");

  const courseDropdownRef = useRef<HTMLDivElement>(null);
  const cohortDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  const toggleCourse = (courseId: string) => {
    setSelectedCourses((prev) => {
      const next = prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId];
      
      // Clean up selected cohorts that don't match the new course selections
      if (next.length > 0) {
        setSelectedCohorts((cohortPrev) =>
          cohortPrev.filter((cohortId) => {
            const cohort = cohorts.find((c) => c.id === cohortId);
            return cohort && next.includes(cohort.course.id);
          })
        );
      }
      return next;
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const toggleCohort = (cohortId: string) => {
    setSelectedCohorts((prev) =>
      prev.includes(cohortId)
        ? prev.filter((id) => id !== cohortId)
        : [...prev, cohortId]
    );
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const toggleStatus = (statusValue: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(statusValue)
        ? prev.filter((v) => v !== statusValue)
        : [...prev, statusValue]
    );
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (courseDropdownRef.current && !courseDropdownRef.current.contains(e.target as Node)) {
        setShowCourseFilterDropdown(false);
      }
      if (cohortDropdownRef.current && !cohortDropdownRef.current.contains(e.target as Node)) {
        setShowCohortFilterDropdown(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setShowStatusFilterDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Dropdown data
  const [courses, setCourses] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Add Learner Form
  const [newLearner, setNewLearner] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    cohortId: "",
    totalFeesPaid: "",
    isFeesFullyPaid: false,
  });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [addSuccess, setAddSuccess] = useState<{
    learner: { name: string; email: string };
    generatedPassword?: string;
    enrollment?: { cohortName: string; courseName: string };
  } | null>(null);

  // Import State
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importCohortId, setImportCohortId] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importResults, setImportResults] = useState<{
    summary: {
      total: number;
      successful: number;
      failed: number;
      enrolledInCohort: number;
      cohortName: string | null;
    };
    results: ImportResult[];
  } | null>(null);

  // Fetch dropdown data
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [coursesRes, cohortsRes] = await Promise.all([
          fetch("/api/admin/courses?limit=100"),
          fetch("/api/admin/cohorts?limit=100"),
        ]);
        const coursesData = await coursesRes.json();
        const cohortsData = await cohortsRes.json();
        setCourses(coursesData.data || []);
        setCohorts(cohortsData.data || []);
      } catch (error) {
        console.error("Failed to fetch dropdown data:", error);
      }
    };
    fetchDropdownData();
  }, []);

  // Fetch learners
  const fetchLearners = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sortBy,
        sortOrder,
      });
      if (searchQuery) params.set("search", searchQuery);
      if (selectedCourses.length > 0) params.set("courseId", selectedCourses.join(","));
      if (selectedCohorts.length > 0) params.set("cohortId", selectedCohorts.join(","));
      if (selectedStatuses.length > 0) params.set("status", selectedStatuses.join(","));
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/admin/learners?${params}`);
      const data = await res.json();
      setLearners(data.data || []);
      setPagination((prev) => ({
        ...prev,
        total: data.pagination?.total || 0,
        totalPages: data.pagination?.totalPages || 0,
      }));
    } catch (error) {
      console.error("Failed to fetch learners:", error);
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.limit,
    searchQuery,
    selectedCourses,
    selectedCohorts,
    selectedStatuses,
    dateFrom,
    dateTo,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    fetchLearners();
  }, [fetchLearners]);

  // Handle sort
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Add learner
  const handleAddLearner = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newLearner.phone && !/^[0-9]{10}$/.test(newLearner.phone)) {
      setPhoneError("Phone number must be exactly 10 digits");
      return;
    }
    setPhoneError("");
    setAddLoading(true);
    setAddError("");
    setAddSuccess(null);

    try {
      const res = await fetch("/api/admin/learners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newLearner.name,
          email: newLearner.email,
          phone: newLearner.phone ? `+91${newLearner.phone}` : null,
          password: newLearner.password || null,
          cohortId: newLearner.cohortId || null,
          totalFeesPaid: newLearner.totalFeesPaid !== "" ? Number(newLearner.totalFeesPaid) : null,
          isFeesFullyPaid: newLearner.isFeesFullyPaid,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create learner");
      }

      setAddSuccess({
        learner: { name: data.name, email: data.email },
        generatedPassword: data.generatedPassword,
        enrollment: data.enrollment,
      });
      setNewLearner({ name: "", email: "", phone: "", password: "", cohortId: "", totalFeesPaid: "", isFeesFullyPaid: false });
      fetchLearners();
    } catch (error) {
      setAddError(error instanceof Error ? error.message : "Failed to create learner");
    } finally {
      setAddLoading(false);
    }
  };

  // Parse Excel/CSV file
  const parseFile = async (file: File): Promise<{ email: string; name: string; phone?: string; password?: string; cohort?: string; totalFeesPaidStr?: string; feesStatus?: string; rowNumber: number }[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const lines = text.split("\n").filter((line) => line.trim());

        if (lines.length < 2) {
          reject(new Error("File must have headers and at least one data row"));
          return;
        }

        const headers = lines[0].toLowerCase().split(",").map((h) => h.trim());
        const emailIdx = headers.findIndex((h) => h.includes("email"));
        const nameIdx = headers.findIndex((h) => h.includes("name"));
        const phoneIdx = headers.findIndex((h) => h.includes("phone"));
        const passwordIdx = headers.findIndex((h) => h.includes("password"));
        const cohortIdx = headers.findIndex((h) => h.includes("cohort"));
        const feesPaidIdx = headers.findIndex((h) => h.includes("fees paid"));
        const feesStatusIdx = headers.findIndex((h) => h.includes("fees status"));

        if (emailIdx === -1 || nameIdx === -1) {
          reject(new Error("CSV must have 'email' and 'name' columns"));
          return;
        }

        const learners = lines.slice(1).map((line, idx) => {
          const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          return {
            email: cols[emailIdx] || "",
            name: cols[nameIdx] || "",
            phone: phoneIdx !== -1 ? cols[phoneIdx] || undefined : undefined,
            password: passwordIdx !== -1 ? cols[passwordIdx] || undefined : undefined,
            cohort: cohortIdx !== -1 ? cols[cohortIdx] || undefined : undefined,
            totalFeesPaidStr: feesPaidIdx !== -1 ? cols[feesPaidIdx] || undefined : undefined,
            feesStatus: feesStatusIdx !== -1 ? cols[feesStatusIdx] || undefined : undefined,
            rowNumber: idx + 2, // Row 2 = first data row (row 1 = header)
          };
        }).filter((l) => l.email.trim() !== "" || l.name.trim() !== "");

        resolve(learners);
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsText(file);
    });
  };

  // Handle import
  const handleImport = async () => {
    if (!importFile) return;

    setImportLoading(true);
    setImportResults(null);

    try {
      const parsedLearners = await parseFile(importFile);

      if (parsedLearners.length === 0) {
        throw new Error("No valid learner data found in file");
      }

      // Validate fee fields and resolve cohorts per row
      const localErrors: ImportResult[] = [];
      const learnersWithCohorts: { email: string; name: string; phone?: string; password?: string; cohortId?: string; totalFeesPaid: number | null; isFeesFullyPaid: boolean; rowNumber: number }[] = [];

      for (const l of parsedLearners) {
        // Validate required fields first
        if (!l.email.trim() && !l.name.trim()) {
          localErrors.push({ success: false, email: "N/A", name: "N/A", error: "Missing required fields: Name and Email", rowNumber: l.rowNumber });
          continue;
        }
        if (!l.email.trim()) {
          localErrors.push({ success: false, email: "N/A", name: l.name || "N/A", error: "Missing required field: Email", rowNumber: l.rowNumber });
          continue;
        }
        if (!l.name.trim()) {
          localErrors.push({ success: false, email: l.email, name: "N/A", error: "Missing required field: Name", rowNumber: l.rowNumber });
          continue;
        }

        const feesStatusRaw = l.feesStatus?.trim();

        // Validate feesStatus value
        if (feesStatusRaw && feesStatusRaw !== "Full Paid" && feesStatusRaw !== "Incomplete") {
          localErrors.push({
            success: false,
            email: l.email,
            name: l.name,
            error: `Invalid fees status "${feesStatusRaw}". Must be "Full Paid", "Incomplete", or empty.`,
            rowNumber: l.rowNumber,
          });
          continue;
        }

        // Validate totalFeesPaid
        let totalFeesPaid: number | null = null;
        if (l.totalFeesPaidStr !== undefined && l.totalFeesPaidStr !== "") {
          const parsed = parseFloat(l.totalFeesPaidStr);
          if (isNaN(parsed) || parsed < 0) {
            localErrors.push({
              success: false,
              email: l.email,
              name: l.name,
              error: `Total fees paid must be a non-negative number.`,
              rowNumber: l.rowNumber,
            });
            continue;
          }
          totalFeesPaid = parsed;
        }

        const isFeesFullyPaid = feesStatusRaw === "Full Paid";

        // Resolve cohort
        let resolvedCohortId: string | undefined = importCohortId || undefined;
        if (l.cohort) {
          const matched = cohorts.find(
            (c) => c.name.toLowerCase().trim() === l.cohort!.toLowerCase().trim()
          );
          if (matched) resolvedCohortId = matched.id;
        }

        learnersWithCohorts.push({
          email: l.email,
          name: l.name,
          phone: l.phone,
          password: l.password,
          cohortId: resolvedCohortId,
          totalFeesPaid,
          isFeesFullyPaid,
          rowNumber: l.rowNumber,
        });
      }

      // If all rows failed local validation, short-circuit without calling API
      if (learnersWithCohorts.length === 0 && localErrors.length > 0) {
        setImportResults({
          summary: {
            total: localErrors.length,
            successful: 0,
            failed: localErrors.length,
            enrolledInCohort: 0,
            cohortName: null,
          },
          results: localErrors,
        });
        setImportLoading(false);
        return;
      }

      const res = await fetch("/api/admin/learners/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          learners: learnersWithCohorts,
          cohortId: importCohortId || null,
          sendWelcomeEmail: true,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Import failed");
      }

      // Merge local validation errors with API results
      if (localErrors.length > 0) {
        const apiResults = data.results as ImportResult[];
        data.results = [...localErrors, ...apiResults];
        data.summary.total += localErrors.length;
        data.summary.failed += localErrors.length;
      }

      setImportResults(data);
      fetchLearners();
    } catch (error) {
      setImportResults({
        summary: {
          total: 0,
          successful: 0,
          failed: 1,
          enrolledInCohort: 0,
          cohortName: null,
        },
        results: [{
          success: false,
          email: "",
          name: "",
          error: error instanceof Error ? error.message : "Import failed",
        }],
      });
    } finally {
      setImportLoading(false);
    }
  };

  // Download CSV template
  const downloadTemplate = () => {
    const csvContent = "name,email,phone,password,cohort,total fees paid,fees status,last seen\nJohn Doe,john@example.com,+91 98765 43210,MyPass@123,FSWD Batch 2024-A,25000,Full Paid,\nJane Smith,jane@example.com,+91 98765 43211,,Data Science Batch 2024,15000,Incomplete,";
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "learner_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export learners with last seen column
  const exportLearners = async () => {
    if (pagination.total === 0) return;
    setExportLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("search", searchQuery);
      if (selectedCourses.length > 0) params.set("courseId", selectedCourses.join(","));
      if (selectedCohorts.length > 0) params.set("cohortId", selectedCohorts.join(","));
      if (selectedStatuses.length > 0) params.set("status", selectedStatuses.join(","));
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      if (sortBy) params.set("sortBy", sortBy);
      if (sortOrder) params.set("sortOrder", sortOrder);

      const res = await fetch(`/api/admin/learners/export?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to export learners");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "learners_export.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export learners:", error);
      alert("Failed to export learners");
    } finally {
      setExportLoading(false);
    }
  };

  // Clear filters
  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCourses([]);
    setSelectedCohorts([]);
    setSelectedStatuses([]);
    setDateFrom("");
    setDateTo("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const hasActiveFilters = searchQuery || selectedCourses.length > 0 || selectedCohorts.length > 0 || selectedStatuses.length > 0 || dateFrom || dateTo;

  // Format date
  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "on_track":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "ahead":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "at_risk":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-400";
    }
  };

  const getCohortDisplay = (learner: Learner) => {
    const cohortNames = Array.from(
      new Set(
        (learner.enrollments ?? [])
          .map((enrollment) => enrollment.cohortName)
          .filter(Boolean)
      )
    );

    if (cohortNames.length === 0 && learner.enrollment?.cohortName) {
      cohortNames.push(learner.enrollment.cohortName);
    }

    if (cohortNames.length === 0) {
      return { text: "-", title: "No cohort" };
    }

    if (cohortNames.length === 1) {
      return { text: cohortNames[0], title: cohortNames[0] };
    }

    return {
      text: `${cohortNames[0]} +${cohortNames.length - 1} more`,
      title: cohortNames.join(", "),
    };
  };

  // Filter cohorts by selected course
  const filteredCohorts = selectedCourses.length > 0
    ? cohorts.filter((c) => selectedCourses.includes(c.course.id))
    : cohorts;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">Learners</h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage learners, enrollments, and track progress
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportLearners}
            disabled={exportLoading || pagination.total === 0}
            className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
          >
            {exportLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exportLoading ? "Exporting..." : "Export"}
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
          >
            <Upload className="h-4 w-4" />
            Bulk Import
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Learner
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              placeholder="Search by name, email or phone..."
              className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
              hasActiveFilters
                ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-900/30 dark:text-blue-400"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">
                {(selectedCourses.length > 0 ? 1 : 0) +
                  (selectedCohorts.length > 0 ? 1 : 0) +
                  (selectedStatuses.length > 0 ? 1 : 0) +
                  (dateFrom ? 1 : 0) +
                  (dateTo ? 1 : 0)}
              </span>
            )}
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {/* Course Filter */}
              <div className="relative" ref={courseDropdownRef}>
                <label className="mb-1 block text-xs font-medium text-stone-500 dark:text-stone-400">
                  Courses
                </label>
                <button
                  type="button"
                  onClick={() => setShowCourseFilterDropdown(!showCourseFilterDropdown)}
                  className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-left dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                >
                  <span className="truncate">
                    {selectedCourses.length === 0
                      ? "All Courses"
                      : `${selectedCourses.length} Selected`}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-stone-400" />
                </button>
                {showCourseFilterDropdown && (
                  <div className="absolute z-50 mt-1 w-64 rounded-lg border border-stone-200 bg-white p-2 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                    <input
                      type="text"
                      placeholder="Search courses..."
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      className="mb-2 w-full rounded border border-stone-200 bg-white px-2 py-1 text-xs outline-none focus:border-blue-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                    />
                    <div className="max-h-60 overflow-y-auto space-y-1">
                      {courses
                        .filter((c) =>
                          c.title.toLowerCase().includes(courseSearch.toLowerCase())
                        )
                        .map((course) => (
                          <label
                            key={course.id}
                            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-stone-50 dark:hover:bg-stone-700/50 text-stone-700 dark:text-stone-300"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCourses.includes(course.id)}
                              onChange={() => toggleCourse(course.id)}
                              className="rounded border-stone-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="truncate">{course.title}</span>
                          </label>
                        ))}
                      {courses.filter((c) =>
                        c.title.toLowerCase().includes(courseSearch.toLowerCase())
                      ).length === 0 && (
                        <p className="p-2 text-center text-xs text-stone-400">No courses found</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Cohort Filter */}
              <div className="relative" ref={cohortDropdownRef}>
                <label className="mb-1 block text-xs font-medium text-stone-500 dark:text-stone-400">
                  Cohorts
                </label>
                <button
                  type="button"
                  onClick={() => setShowCohortFilterDropdown(!showCohortFilterDropdown)}
                  className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-left dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                >
                  <span className="truncate">
                    {selectedCohorts.length === 0
                      ? "All Cohorts"
                      : `${selectedCohorts.length} Selected`}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-stone-400" />
                </button>
                {showCohortFilterDropdown && (
                  <div className="absolute z-50 mt-1 w-64 rounded-lg border border-stone-200 bg-white p-2 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                    <input
                      type="text"
                      placeholder="Search cohorts..."
                      value={cohortSearch}
                      onChange={(e) => setCohortSearch(e.target.value)}
                      className="mb-2 w-full rounded border border-stone-200 bg-white px-2 py-1 text-xs outline-none focus:border-blue-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                    />
                    <div className="max-h-60 overflow-y-auto space-y-1">
                      {filteredCohorts
                        .filter((c) =>
                          c.name.toLowerCase().includes(cohortSearch.toLowerCase())
                        )
                        .map((cohort) => (
                          <label
                            key={cohort.id}
                            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-stone-50 dark:hover:bg-stone-700/50 text-stone-700 dark:text-stone-300"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCohorts.includes(cohort.id)}
                              onChange={() => toggleCohort(cohort.id)}
                              className="rounded border-stone-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="truncate">{cohort.name}</span>
                          </label>
                        ))}
                      {filteredCohorts.filter((c) =>
                        c.name.toLowerCase().includes(cohortSearch.toLowerCase())
                      ).length === 0 && (
                        <p className="p-2 text-center text-xs text-stone-400">No cohorts found</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Status Filter */}
              <div className="relative" ref={statusDropdownRef}>
                <label className="mb-1 block text-xs font-medium text-stone-500 dark:text-stone-400">
                  Status
                </label>
                <button
                  type="button"
                  onClick={() => setShowStatusFilterDropdown(!showStatusFilterDropdown)}
                  className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-left dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                >
                  <span className="truncate">
                    {selectedStatuses.length === 0
                      ? "All Statuses"
                      : `${selectedStatuses.length} Selected`}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-stone-400" />
                </button>
                {showStatusFilterDropdown && (
                  <div className="absolute z-50 mt-1 w-64 rounded-lg border border-stone-200 bg-white p-2 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                    <div className="max-h-60 overflow-y-auto space-y-1">
                      {[
                        { value: "on_track", label: "On Track" },
                        { value: "ahead", label: "Ahead" },
                        { value: "at_risk", label: "At Risk" },
                      ].map((status) => (
                        <label
                          key={status.value}
                          className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-stone-50 dark:hover:bg-stone-700/50 text-stone-700 dark:text-stone-300"
                        >
                          <input
                            type="checkbox"
                            checked={selectedStatuses.includes(status.value)}
                            onChange={() => toggleStatus(status.value)}
                            className="rounded border-stone-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="truncate">{status.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Date From */}
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-500 dark:text-stone-400">
                  Joined From
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                />
              </div>

              {/* Date To */}
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-500 dark:text-stone-400">
                  Joined To
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-4 flex justify-end">
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {pagination.total}
              </p>
              <p className="text-xs text-stone-500">Total Learners</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <GraduationCap className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {learners.reduce((sum, l) => sum + l.enrollmentCount, 0)}
              </p>
              <p className="text-xs text-stone-500">Total Enrollments</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {learners.length > 0
                  ? Math.round(learners.reduce((sum, l) => sum + l.avgProgress, 0) / learners.length)
                  : 0}%
              </p>
              <p className="text-xs text-stone-500">Avg Progress</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {learners.filter((l) => l.atRiskCount > 0).length}
              </p>
              <p className="text-xs text-stone-500">At Risk</p>
            </div>
          </div>
        </div>
      </div>

      {/* Learners Table */}
      <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-900">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : learners.length === 0 ? (
          <div className="py-20 text-center">
            <Users className="mx-auto h-12 w-12 text-stone-400" />
            <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
              No learners found
            </h3>
            <p className="mt-2 text-stone-500">
              {hasActiveFilters
                ? "Try adjusting your filters"
                : "Add learners to get started"}
            </p>
            {!hasActiveFilters && (
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Add Learner
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-700">
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort("name")}
                      className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                    >
                      Learner
                      {sortBy === "name" &&
                        (sortOrder === "asc" ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort("email")}
                      className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                    >
                      Email
                      {sortBy === "email" &&
                        (sortOrder === "asc" ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Enrollments
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Progress
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Cohort
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort("createdAt")}
                      className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                    >
                      Joined
                      {sortBy === "createdAt" &&
                        (sortOrder === "asc" ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort("lastLogin")}
                      className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                    >
                      Last Seen
                      {sortBy === "lastLogin" &&
                        (sortOrder === "asc" ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Fees Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                {learners.map((learner) => (
                  <tr
                    key={learner.id}
                    className="hover:bg-stone-50 dark:hover:bg-stone-800/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 flex-shrink-0 rounded-full bg-stone-200 dark:bg-stone-700">
                          {learner.avatarUrl ? (
                            <img
                              src={learner.avatarUrl}
                              alt={learner.name}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium text-stone-600 dark:text-stone-300">
                              {learner.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-stone-900 dark:text-white">
                            {learner.name}
                          </p>
                          {learner.phone && (
                            <p className="truncate text-xs text-stone-500">
                              {learner.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">
                      {learner.email}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <GraduationCap className="h-4 w-4 text-stone-400" />
                        <span className="text-sm text-stone-900 dark:text-white">
                          {learner.enrollmentCount}
                        </span>
                        {learner.enrollment && (
                          <span className="ml-2 max-w-[150px] truncate rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                            {learner.enrollment.cohortName}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 rounded-full bg-stone-100 dark:bg-stone-800">
                          <div
                            className="h-2 rounded-full bg-blue-500"
                            style={{ width: `${learner.avgProgress}%` }}
                          />
                        </div>
                        <span className="text-sm text-stone-600 dark:text-stone-400">
                          {learner.avgProgress.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-700 dark:text-stone-300">
                      {(() => {
                        const cohortDisplay = getCohortDisplay(learner);
                        return (
                          <span className="block max-w-[220px] truncate" title={cohortDisplay.title}>
                            {cohortDisplay.text}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-sm text-stone-600 dark:text-stone-400">
                        <Calendar className="h-3 w-3" />
                        {formatDate(learner.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-sm text-stone-600 dark:text-stone-400">
                        <Calendar className="h-3 w-3" />
                        {formatDate(learner.lastLogin)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {learner.atRiskCount > 0 ? (
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor("at_risk")}`}>
                          At Risk ({learner.atRiskCount})
                        </span>
                      ) : learner.enrollmentCount > 0 ? (
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor("on_track")}`}>
                          On Track
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                          Not Enrolled
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const feeEnrollment = learner.enrollment ?? learner.enrollments?.[0];
                        if (!feeEnrollment) return <span className="text-xs text-stone-400">—</span>;
                        return feeEnrollment.isFeesFullyPaid ? (
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            Full Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            Incomplete
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/learners/${learner.id}`}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 dark:border-stone-700">
            <p className="text-sm text-stone-500">
              Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
              {pagination.total} learners
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                }
                disabled={pagination.page === 1}
                className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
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
                className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Learner Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
                Add New Learner
              </h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setAddError("");
                  setPhoneError("");
                  setAddSuccess(null);
                  setNewLearner({ name: "", email: "", phone: "", password: "", cohortId: "", totalFeesPaid: "", isFeesFullyPaid: false });
                }}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {addSuccess ? (
              <div className="space-y-4">
                <div className="rounded-lg bg-green-50 p-4 dark:bg-green-900/30">
                  <div className="flex items-center gap-2 text-green-800 dark:text-green-400">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">Learner created successfully!</span>
                  </div>
                  <div className="mt-3 space-y-2 text-sm">
                    <p><strong>Name:</strong> {addSuccess.learner.name}</p>
                    <p><strong>Email:</strong> {addSuccess.learner.email}</p>
                    {addSuccess.generatedPassword && (
                      <p className="rounded bg-yellow-100 p-2 dark:bg-yellow-900/30">
                        <strong>Generated Password:</strong>{" "}
                        <code className="select-all">{addSuccess.generatedPassword}</code>
                        <br />
                        <span className="text-xs text-yellow-700 dark:text-yellow-400">
                          Share this with the learner securely
                        </span>
                      </p>
                    )}
                    {addSuccess.enrollment && (
                      <p>
                        <strong>Enrolled in:</strong> {addSuccess.enrollment.cohortName} ({addSuccess.enrollment.courseName})
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setAddSuccess(null);
                      setNewLearner({ name: "", email: "", phone: "", password: "", cohortId: "", totalFeesPaid: "", isFeesFullyPaid: false });
                    }}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Add Another
                  </button>
                  <button
                    onClick={() => {
                      setShowAddModal(false);
                      setAddSuccess(null);
                    }}
                    className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddLearner} className="space-y-4">
                {addError && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
                    {addError}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={newLearner.name}
                    onChange={(e) => setNewLearner({ ...newLearner, name: e.target.value })}
                    required
                    className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={newLearner.email}
                    onChange={(e) => setNewLearner({ ...newLearner, email: e.target.value })}
                    required
                    className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Phone Number{" "}
                    <span className="font-normal text-stone-400">(optional)</span>
                  </label>
                  <PhoneInput
                    value={newLearner.phone}
                    onChange={(digits) => setNewLearner({ ...newLearner, phone: digits })}
                    error={phoneError}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Password
                    <span className="ml-1 text-xs text-stone-400">(leave empty to auto-generate)</span>
                  </label>
                  <input
                    type="password"
                    value={newLearner.password}
                    onChange={(e) => setNewLearner({ ...newLearner, password: e.target.value })}
                    className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                    placeholder="••••••••"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Enroll in Cohort
                    <span className="ml-1 text-xs text-stone-400">(optional)</span>
                  </label>
                  <select
                    value={newLearner.cohortId}
                    onChange={(e) => setNewLearner({ ...newLearner, cohortId: e.target.value })}
                    className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                  >
                    <option value="">Select a cohort...</option>
                    {cohorts.map((cohort) => (
                      <option key={cohort.id} value={cohort.id}>
                        {cohort.name} ({cohort.course.title})
                      </option>
                    ))}
                  </select>
                </div>

                {newLearner.cohortId && (
                  <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/50">
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">Fee Details</p>
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                          Total Fees Paid
                          <span className="ml-1 text-xs text-stone-400">(optional)</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-stone-500">₹</span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={newLearner.totalFeesPaid}
                            onChange={(e) => setNewLearner({ ...newLearner, totalFeesPaid: e.target.value })}
                            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                            placeholder="e.g. 25000"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                          Fee Status
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setNewLearner({ ...newLearner, isFeesFullyPaid: true })}
                            className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                              newLearner.isFeesFullyPaid
                                ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400"
                            }`}
                          >
                            Full Paid
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewLearner({ ...newLearner, isFeesFullyPaid: false })}
                            className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                              !newLearner.isFeesFullyPaid
                                ? "border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400"
                            }`}
                          >
                            Incomplete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setAddError("");
                      setPhoneError("");
                      setNewLearner({ name: "", email: "", phone: "", password: "", cohortId: "", totalFeesPaid: "", isFeesFullyPaid: false });
                    }}
                    className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addLoading}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {addLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Create Learner
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
                Bulk Import Learners
              </h2>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportFile(null);
                  setImportCohortId("");
                  setImportResults(null);
                }}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {importResults ? (
              <div className="space-y-4">
                <div className={`rounded-lg p-4 ${
                  importResults.summary.failed === 0
                    ? "bg-green-50 dark:bg-green-900/30"
                    : importResults.summary.successful === 0
                    ? "bg-red-50 dark:bg-red-900/30"
                    : "bg-yellow-50 dark:bg-yellow-900/30"
                }`}>
                  <h3 className="font-semibold text-stone-900 dark:text-white">
                    Bulk Import Summary
                  </h3>
                  {importResults.summary.failed === 0 ? (
                    <p className="mt-1 text-sm text-green-700 dark:text-green-300">
                      ✅ All learners imported successfully
                    </p>
                  ) : null}
                  <div className="mt-2 grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-stone-500 dark:text-stone-400">Total Rows Processed</p>
                      <p className="text-lg font-semibold text-stone-900 dark:text-white">{importResults.summary.total}</p>
                    </div>
                    <div>
                      <p className="text-green-600 dark:text-green-400">Successfully Added</p>
                      <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                        {importResults.summary.successful}
                      </p>
                    </div>
                    <div>
                      <p className="text-red-600 dark:text-red-400">Failed Entries</p>
                      <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                        {importResults.summary.failed}
                      </p>
                    </div>
                  </div>
                  {importResults.summary.cohortName && (
                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                      Enrolled in: <strong>{importResults.summary.cohortName}</strong>
                    </p>
                  )}
                </div>

                {/* Failed entries with row numbers */}
                {importResults.results.filter((r) => !r.success).length > 0 && (() => {
                  const failures = importResults.results.filter((r) => !r.success);
                  const visible = failures.slice(0, 10);
                  const overflow = failures.length - visible.length;
                  return (
                    <div>
                      <p className="mb-1 text-sm font-medium text-stone-700 dark:text-stone-300">
                        Failed Entries ({failures.length})
                      </p>
                      <div className="max-h-56 overflow-y-auto rounded-lg border border-red-100 dark:border-red-900/40">
                        <table className="w-full text-sm">
                          <thead className="sticky top-0 bg-red-50 dark:bg-red-900/20">
                            <tr>
                              <th className="px-3 py-2 text-left text-xs font-medium text-stone-500 w-14">Row</th>
                              <th className="px-3 py-2 text-left text-xs font-medium text-stone-500">Email</th>
                              <th className="px-3 py-2 text-left text-xs font-medium text-stone-500">Reason</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100 dark:divide-stone-700">
                            {visible.map((result, idx) => (
                              <tr key={idx} className="hover:bg-stone-50 dark:hover:bg-stone-800/50">
                                <td className="px-3 py-2 text-xs font-mono text-stone-400">
                                  {result.rowNumber ? `#${result.rowNumber}` : "-"}
                                </td>
                                <td className="px-3 py-2 text-stone-600 dark:text-stone-400 max-w-[130px] truncate">
                                  {result.email && result.email !== "N/A" ? result.email : (result.name || "-")}
                                </td>
                                <td className="px-3 py-2 text-red-600 dark:text-red-400">
                                  {result.error}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {overflow > 0 && (
                          <div className="px-3 py-2 text-center text-xs text-stone-400 border-t border-stone-100 dark:border-stone-700">
                            ... and {overflow} more error{overflow !== 1 ? "s" : ""}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Show successful results with passwords */}
                {importResults.results.filter((r) => r.success && r.generatedPassword).length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                        Generated Credentials
                      </p>
                      <button
                        onClick={() => {
                          const csv = "email,password\n" +
                            importResults.results
                              .filter((r) => r.success && r.generatedPassword)
                              .map((r) => `${r.email},${r.generatedPassword}`)
                              .join("\n");
                          const blob = new Blob([csv], { type: "text/csv" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = "learner_credentials.csv";
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                      >
                        <Download className="h-4 w-4" />
                        Download Credentials
                      </button>
                    </div>
                    <div className="max-h-32 overflow-y-auto rounded-lg border border-stone-200 p-2 text-xs dark:border-stone-700">
                      {importResults.results
                        .filter((r) => r.success && r.generatedPassword)
                        .slice(0, 5)
                        .map((r, idx) => (
                          <div key={idx} className="py-1">
                            <span className="text-stone-600 dark:text-stone-400">{r.email}:</span>{" "}
                            <code className="select-all text-stone-900 dark:text-white">
                              {r.generatedPassword}
                            </code>
                          </div>
                        ))}
                      {importResults.results.filter((r) => r.success && r.generatedPassword).length > 5 && (
                        <p className="text-stone-500">
                          ... and {importResults.results.filter((r) => r.success && r.generatedPassword).length - 5} more
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setImportResults(null);
                      setImportFile(null);
                    }}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Import More
                  </button>
                  <button
                    onClick={() => {
                      setShowImportModal(false);
                      setImportFile(null);
                      setImportCohortId("");
                      setImportResults(null);
                    }}
                    className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border-2 border-dashed border-stone-200 p-6 text-center dark:border-stone-700">
                  <Upload className="mx-auto h-10 w-10 text-stone-400" />
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                    Upload a CSV file with learner data
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Required: <strong>name</strong>, <strong>email</strong> &nbsp;·&nbsp; Optional: <strong>phone</strong>, <strong>password</strong>, <strong>cohort</strong>
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Leave password blank to auto-generate. Cohort column overrides the dropdown below.
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <label className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                      Select File
                      <input
                        type="file"
                        accept=".csv,.txt"
                        onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                    <button
                      onClick={downloadTemplate}
                      className="flex items-center gap-1 rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700"
                    >
                      <Download className="h-4 w-4" />
                      Template
                    </button>
                  </div>
                </div>

                {importFile && (
                  <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-900/30">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                          {importFile.name}
                        </span>
                      </div>
                      <button
                        onClick={() => setImportFile(null)}
                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Default Cohort
                    <span className="ml-1 text-xs text-stone-400">(optional — used for rows without a cohort column)</span>
                  </label>
                  <select
                    value={importCohortId}
                    onChange={(e) => setImportCohortId(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                  >
                    <option value="">Select a cohort...</option>
                    {cohorts.map((cohort) => (
                      <option key={cohort.id} value={cohort.id}>
                        {cohort.name} ({cohort.course.title})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => {
                      setShowImportModal(false);
                      setImportFile(null);
                      setImportCohortId("");
                    }}
                    className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={!importFile || importLoading}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {importLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Import Learners
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
