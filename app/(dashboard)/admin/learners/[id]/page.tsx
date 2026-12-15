"use client";

import { useState, useEffect, use, useRef } from "react";
import { useRouter } from "next/navigation";
import { format, parse } from "date-fns";
import { DayPicker } from "react-day-picker";
import {
  ArrowLeft,
  User,
  BookOpen,
  FileText,
  Calendar,
  TrendingUp,
  AlertTriangle,
  BarChart3,
  Target,
  Award,
  Trash2,
  Save,
  Loader2,
  Phone,
  Mail,
  Globe,
  MapPin,
  GraduationCap,
  Briefcase,
  Heart,
  AlertCircle,
  UserX,
  Link as LinkIcon,
  Plus,
  Minus,
  Camera,
  CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

// ==================== INTERFACES ====================

interface CareerSwitch {
  from: string;
  to: string;
  year: string;
}

interface LearnerProfile {
  id: string;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  highestQualification: string | null;
  fieldOfStudy: string | null;
  university: string | null;
  graduationYear: number | null;
  otherCertifications: string[];
  currentEmployer: string | null;
  currentDesignation: string | null;
  totalExperience: number | null;
  careerSwitches: CareerSwitch[] | null;
  industryDomain: string | null;
  portfolioUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  resumeUrl: string | null;
  skills: string[];
  learningGoals: string | null;
  preferredLearningStyle: string | null;
  adminNotes: string | null;
}

interface EnrollmentData {
  id: string;
  cohortId: string;
  cohortName: string;
  courseId: string;
  courseName: string;
  mentorName: string;
  progress: number;
  score: number;
  status: string;
  enrolledAt: string;
  completedAt: string | null;
  sessionCount: number;
  heldSessions: number;
  attendedSessions: number;
  assignmentCount: number;
  totalFeesPaid: number | null;
  isFeesFullyPaid: boolean;
}

interface SubmissionData {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  maxScore: number;
  submittedAt: string;
  status: string;
  score: number | null;
  feedback: string | null;
  fileUrl: string | null;
}

interface CertificateData {
  id: string;
  certificateNumber: string;
  status: string;
  issuedAt: string | null;
  finalScore: number | null;
}

interface AttendanceData {
  id: string;
  sessionId: string;
  sessionTitle: string;
  cohortId: string;
  scheduledAt: string;
  joinedAt: string;
  leftAt: string | null;
  duration: number | null;
  sessionDuration: number;
}

interface MentorNoteData {
  id: string;
  mentorName: string;
  cohortName: string;
  content: string;
  flagType: string | null;
  createdAt: string;
}

interface PlacementData {
  id: string;
  company: string;
  role: string;
  ctc: string | null;
  placementDate: string;
  cohortName: string;
}

interface LearnerDetails {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
  lastLogin: string | null;
  status: string;
  profile: LearnerProfile | null;
  stats: {
    enrolledPrograms: number;
    overallProgress: number;
    attendanceRate: number;
    avgAssignmentScore: number;
    certificatesEarned: number;
    isAtRisk: boolean;
  };
  noteFlags: {
    at_risk: number;
    needs_support: number;
    excellent: number;
  };
  enrollments: EnrollmentData[];
  submissions: SubmissionData[];
  certificates: CertificateData[];
  attendance: AttendanceData[];
  mentorNotes: MentorNoteData[];
  placements: PlacementData[];
  totalCompletedSessions: number;
  attendedCompletedSessions: number;
}

type TabType = "personal" | "education" | "enrollments" | "attendance" | "assignments" | "analytics";

// ==================== MAIN PAGE ====================

export default function AdminLearnerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("personal");
  const [details, setDetails] = useState<LearnerDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Record<string, unknown>>({});

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/learners/${id}`);
      if (res.ok) {
        const data = await res.json();
        setDetails(data);
        setEditForm({
          name: data.name,
          phone: data.phone || "",
          bio: data.bio || "",
          ...(data.profile || {}),
        });
      }
    } catch (error) {
      console.error("Failed to fetch learner details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/learners/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        await fetchDetails();
      }
    } catch (error) {
      console.error("Failed to update profile:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/admin/learners/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        router.push("/admin/learners");
      } else {
        setDeleteError(data.error || "Failed to delete learner");
      }
    } catch {
      setDeleteError("Failed to delete learner");
    } finally {
      setDeleting(false);
    }
  };

  const handleAvatarUploaded = async (url: string) => {
    // Save avatar URL to user record
    try {
      const res = await fetch(`/api/admin/users/${id}/avatar`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: url }),
      });
      if (res.ok) {
        setDetails((prev) => prev ? { ...prev, avatarUrl: url } : prev);
      }
    } catch (error) {
      console.error("Failed to save avatar:", error);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const updateField = (field: string, value: unknown) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!details) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
        <User className="mx-auto h-12 w-12 text-stone-400" />
        <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">Learner not found</h3>
        <button onClick={() => router.back()} className="mt-4 text-blue-600 hover:underline">
          Go back
        </button>
      </div>
    );
  }

  const tabs = [
    { id: "personal", label: "Personal Info", icon: User },
    { id: "education", label: "Education & Career", icon: GraduationCap },
    { id: "enrollments", label: "Enrollments", icon: BookOpen },
    { id: "attendance", label: "Attendance", icon: Calendar },
    { id: "assignments", label: "Assignments", icon: FileText },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/admin/learners")}
            className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-4">
            <ProfilePhotoUpload
              avatarUrl={details.avatarUrl}
              name={details.name}
              userId={details.id}
              onUploaded={handleAvatarUploaded}
              gradientFrom="from-emerald-500"
              gradientTo="to-blue-600"
            />
            <div>
              <h1 className="text-2xl font-bold text-stone-900 dark:text-white">{details.name}</h1>
              <div className="flex items-center gap-3 text-sm text-stone-500">
                <span className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {details.email}
                </span>
                {details.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {details.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <StatCard label="Enrolled Programs" value={details.stats.enrolledPrograms} icon={BookOpen} color="blue" />
        <StatCard label="Overall Progress" value={`${details.stats.overallProgress}%`} icon={TrendingUp} color="green" />
        <StatCard label="Attendance Rate" value={`${details.stats.attendanceRate}%`} icon={Calendar} color="purple" />
        <StatCard label="Avg Score" value={`${details.stats.avgAssignmentScore}%`} icon={Target} color="amber" />
        <StatCard label="Certificates" value={details.stats.certificatesEarned} icon={Award} color="teal" />
        <StatCard
          label="At-Risk"
          value={details.stats.isAtRisk ? "Yes" : "No"}
          icon={AlertTriangle}
          color={details.stats.isAtRisk ? "red" : "green"}
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-700">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        {activeTab === "personal" && (
          <PersonalInfoTab editForm={editForm} updateField={updateField} />
        )}
        {activeTab === "education" && (
          <EducationCareerTab editForm={editForm} updateField={updateField} />
        )}
        {activeTab === "enrollments" && (
          <EnrollmentsTab details={details} formatDate={formatDate} learnerId={details.id} onRefresh={fetchDetails} />
        )}
        {activeTab === "attendance" && (
          <AttendanceTab details={details} formatDate={formatDate} formatDateTime={formatDateTime} />
        )}
        {activeTab === "assignments" && (
          <AssignmentsTab details={details} formatDate={formatDate} />
        )}
        {activeTab === "analytics" && (
          <AnalyticsTab details={details} formatDate={formatDate} />
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="h-6 w-6" />
              <h2 className="text-lg font-semibold">Delete Learner</h2>
            </div>
            <p className="mt-4 text-stone-600 dark:text-stone-400">
              Are you sure you want to permanently delete <strong>{details.name}</strong>? This action cannot be undone and will remove:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-stone-500">
              <li>- All profile information</li>
              <li>- All submissions and grades</li>
              <li>- Attendance records</li>
              <li>- Certificates and assessment attempts</li>
              <li>- Enrollment history</li>
            </ul>
            {details.enrollments.some((e) => !e.completedAt) && (
              <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-900/20 dark:text-amber-400">
                <AlertTriangle className="mb-1 inline h-4 w-4" /> This learner has active enrollments. Deletion will be blocked.
              </div>
            )}
            {deleteError && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {deleteError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserX className="h-4 w-4" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== STAT CARD ====================

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: "blue" | "green" | "purple" | "amber" | "teal" | "red";
}) {
  const colors = {
    blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    purple: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    teal: "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400",
    red: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center gap-3">
        <div className={`rounded-lg p-2 ${colors[color]}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs text-stone-500">{label}</p>
          <p className="text-xl font-bold text-stone-900 dark:text-white">{value}</p>
        </div>
      </div>
    </div>
  );
}

// ==================== FORM COMPONENTS ====================

function InputField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-blue-500 focus:outline-none disabled:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-white dark:placeholder:text-stone-500 dark:disabled:bg-stone-900"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">{label}</label>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
      >
        <option value="">{placeholder || "Select..."}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function TextareaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">{label}</label>
      <textarea
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white dark:placeholder:text-stone-500"
      />
    </div>
  );
}

// ==================== DATE PICKER ====================

function DatePickerField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Parse the value into a Date
  const dateValue = value ? new Date(value) : undefined;
  const displayValue = dateValue && !isNaN(dateValue.getTime())
    ? format(dateValue, "dd MMM yyyy")
    : "";

  // Month/year navigation state
  const [month, setMonth] = useState<Date>(dateValue || new Date());

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-left text-sm text-stone-900 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
      >
        <span className={displayValue ? "" : "text-stone-400 dark:text-stone-500"}>
          {displayValue || "Pick a date"}
        </span>
        <CalendarIcon className="h-4 w-4 text-stone-400" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 rounded-lg border border-stone-200 bg-white p-3 shadow-lg dark:border-stone-700 dark:bg-stone-900">
          <DayPicker
            mode="single"
            selected={dateValue}
            month={month}
            onMonthChange={setMonth}
            onSelect={(day) => {
              if (day) {
                onChange(day.toISOString());
              } else {
                onChange("");
              }
              setOpen(false);
            }}
            captionLayout="dropdown"
            fromYear={1950}
            toYear={new Date().getFullYear()}
            classNames={{
              root: "text-sm",
              months: "flex flex-col",
              month_caption: "flex items-center justify-between mb-2",
              caption_label: "text-sm font-medium text-stone-900 dark:text-white hidden",
              dropdowns: "flex items-center gap-1",
              dropdown: "rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-xs font-medium text-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white",
              nav: "flex items-center gap-1",
              button_previous: "h-7 w-7 flex items-center justify-center rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400",
              button_next: "h-7 w-7 flex items-center justify-center rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400",
              weekdays: "grid grid-cols-7 mb-1",
              weekday: "text-center text-xs font-medium text-stone-500 dark:text-stone-400 w-8 py-1",
              weeks: "",
              week: "grid grid-cols-7",
              day: "text-center",
              day_button: "h-8 w-8 rounded-md text-xs font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800 flex items-center justify-center mx-auto",
              selected: "!bg-stone-900 !text-white dark:!bg-white dark:!text-stone-900 rounded-md",
              today: "font-bold text-blue-600 dark:text-blue-400",
              outside: "text-stone-300 dark:text-stone-600",
              disabled: "text-stone-300 dark:text-stone-600 cursor-not-allowed",
              chevron: "h-4 w-4",
            }}
            components={{
              Chevron: ({ orientation }) =>
                orientation === "left" ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                ),
            }}
          />
          <div className="mt-2 flex justify-between border-t border-stone-200 pt-2 dark:border-stone-700">
            <button
              type="button"
              onClick={() => { onChange(""); setOpen(false); }}
              className="text-xs font-medium text-stone-500 hover:text-stone-700 dark:text-stone-400"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => { onChange(new Date().toISOString()); setMonth(new Date()); setOpen(false); }}
              className="text-xs font-medium text-stone-900 hover:text-stone-700 dark:text-white"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== PROFILE PHOTO UPLOAD ====================

function ProfilePhotoUpload({
  avatarUrl,
  name,
  userId,
  onUploaded,
  gradientFrom = "from-emerald-500",
  gradientTo = "to-blue-600",
}: {
  avatarUrl: string | null;
  name: string;
  userId: string;
  onUploaded: (url: string) => void;
  gradientFrom?: string;
  gradientTo?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "profile_avatar");
      formData.append("referenceId", userId);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        onUploaded(data.file.url);
      } else {
        setError(data.error || "Upload failed");
      }
    } catch {
      setError("Failed to upload photo");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="group relative">
      <div className={`relative h-16 w-16 rounded-full bg-linear-to-br ${gradientFrom} ${gradientTo} overflow-hidden`}>
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-white">
            {name?.charAt(0).toUpperCase() || "?"}
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        )}
      </div>
      {error && (
        <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-600 shadow-lg dark:border-red-800 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-stone-900 text-white shadow-sm hover:bg-stone-700 dark:border-stone-900 dark:bg-stone-600 dark:hover:bg-stone-500"
      >
        <Camera className="h-3.5 w-3.5" />
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}

// ==================== TAB 1: PERSONAL INFO ====================

function PersonalInfoTab({
  editForm,
  updateField,
}: {
  editForm: Record<string, unknown>;
  updateField: (field: string, value: unknown) => void;
}) {
  return (
    <div className="space-y-8">
      {/* Basic Info */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <User className="h-5 w-5 text-blue-500" />
          Basic Information
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InputField label="Full Name" value={editForm.name as string} onChange={(v) => updateField("name", v)} required />
          <InputField label="Phone" value={editForm.phone as string} onChange={(v) => updateField("phone", v)} type="tel" />
          <DatePickerField
            label="Date of Birth"
            value={(editForm.dateOfBirth as string) || ""}
            onChange={(v) => updateField("dateOfBirth", v)}
          />
          <SelectField
            label="Gender"
            value={editForm.gender as string}
            onChange={(v) => updateField("gender", v)}
            options={[
              { value: "male", label: "Male" },
              { value: "female", label: "Female" },
              { value: "other", label: "Other" },
            ]}
          />
          <SelectField
            label="Blood Group"
            value={editForm.bloodGroup as string}
            onChange={(v) => updateField("bloodGroup", v)}
            options={[
              { value: "A+", label: "A+" },
              { value: "A-", label: "A-" },
              { value: "B+", label: "B+" },
              { value: "B-", label: "B-" },
              { value: "O+", label: "O+" },
              { value: "O-", label: "O-" },
              { value: "AB+", label: "AB+" },
              { value: "AB-", label: "AB-" },
            ]}
          />
        </div>
        <div className="mt-4">
          <TextareaField label="Bio" value={editForm.bio as string} onChange={(v) => updateField("bio", v)} placeholder="Brief introduction about the learner..." />
        </div>
      </div>

      {/* Address */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <MapPin className="h-5 w-5 text-green-500" />
          Address
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-3">
            <TextareaField label="Street Address" value={editForm.address as string} onChange={(v) => updateField("address", v)} placeholder="House/Flat No., Street, Area..." rows={2} />
          </div>
          <InputField label="City" value={editForm.city as string} onChange={(v) => updateField("city", v)} />
          <InputField label="State" value={editForm.state as string} onChange={(v) => updateField("state", v)} />
          <InputField label="Pincode" value={editForm.pincode as string} onChange={(v) => updateField("pincode", v)} />
          <InputField label="Country" value={editForm.country as string} onChange={(v) => updateField("country", v)} />
        </div>
      </div>

      {/* Emergency Contact */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Heart className="h-5 w-5 text-red-500" />
          Emergency Contact
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <InputField label="Contact Name" value={editForm.emergencyContactName as string} onChange={(v) => updateField("emergencyContactName", v)} />
          <InputField label="Contact Phone" value={editForm.emergencyContactPhone as string} onChange={(v) => updateField("emergencyContactPhone", v)} type="tel" />
          <InputField label="Relationship" value={editForm.emergencyContactRelation as string} onChange={(v) => updateField("emergencyContactRelation", v)} placeholder="e.g., Spouse, Parent" />
        </div>
      </div>

      {/* Links */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Globe className="h-5 w-5 text-purple-500" />
          Links
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="LinkedIn URL" value={editForm.linkedinUrl as string} onChange={(v) => updateField("linkedinUrl", v)} type="url" placeholder="https://linkedin.com/in/..." />
          <InputField label="Portfolio URL" value={editForm.portfolioUrl as string} onChange={(v) => updateField("portfolioUrl", v)} type="url" placeholder="https://..." />
          <InputField label="GitHub URL" value={editForm.githubUrl as string} onChange={(v) => updateField("githubUrl", v)} type="url" placeholder="https://github.com/..." />
          <InputField label="Resume URL" value={editForm.resumeUrl as string} onChange={(v) => updateField("resumeUrl", v)} type="url" placeholder="https://..." />
        </div>
      </div>
    </div>
  );
}

// ==================== TAB 2: EDUCATION & CAREER ====================

function EducationCareerTab({
  editForm,
  updateField,
}: {
  editForm: Record<string, unknown>;
  updateField: (field: string, value: unknown) => void;
}) {
  const [showCareerForm, setShowCareerForm] = useState(false);
  const [newSwitch, setNewSwitch] = useState({ from: "", to: "", year: "" });

  const careerSwitches = (editForm.careerSwitches as CareerSwitch[]) || [];

  const addCareerSwitch = () => {
    if (!newSwitch.from || !newSwitch.to) return;
    updateField("careerSwitches", [...careerSwitches, newSwitch]);
    setNewSwitch({ from: "", to: "", year: "" });
    setShowCareerForm(false);
  };

  const removeCareerSwitch = (index: number) => {
    updateField("careerSwitches", careerSwitches.filter((_, i) => i !== index));
  };

  // Comma-separated tag helpers
  const certsStr = ((editForm.otherCertifications as string[]) || []).join(", ");
  const skillsStr = ((editForm.skills as string[]) || []).join(", ");

  return (
    <div className="space-y-8">
      {/* Education */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <GraduationCap className="h-5 w-5 text-blue-500" />
          Education
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InputField label="Highest Qualification" value={editForm.highestQualification as string} onChange={(v) => updateField("highestQualification", v)} placeholder="e.g., B.Tech, MBA" />
          <InputField label="Field of Study" value={editForm.fieldOfStudy as string} onChange={(v) => updateField("fieldOfStudy", v)} placeholder="e.g., Computer Science" />
          <InputField label="University / Institute" value={editForm.university as string} onChange={(v) => updateField("university", v)} />
          <InputField label="Graduation Year" value={editForm.graduationYear?.toString() || ""} onChange={(v) => updateField("graduationYear", v ? parseInt(v) : null)} type="number" placeholder="2020" />
        </div>
        <div className="mt-4">
          <InputField
            label="Other Certifications (comma-separated)"
            value={certsStr}
            onChange={(v) => updateField("otherCertifications", v.split(",").map((s) => s.trim()).filter(Boolean))}
            placeholder="AWS Certified, Google Cloud, etc."
          />
        </div>
      </div>

      {/* Professional */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Briefcase className="h-5 w-5 text-green-500" />
          Professional
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InputField label="Current Employer" value={editForm.currentEmployer as string} onChange={(v) => updateField("currentEmployer", v)} />
          <InputField label="Current Designation" value={editForm.currentDesignation as string} onChange={(v) => updateField("currentDesignation", v)} />
          <InputField label="Total Experience (years)" value={editForm.totalExperience?.toString() || ""} onChange={(v) => updateField("totalExperience", v ? parseFloat(v) : null)} type="number" placeholder="3.5" />
          <InputField label="Industry Domain" value={editForm.industryDomain as string} onChange={(v) => updateField("industryDomain", v)} placeholder="e.g., IT, Healthcare" />
        </div>
      </div>

      {/* Career Switches */}
      <div>
        <h3 className="mb-4 flex items-center justify-between text-lg font-semibold text-stone-900 dark:text-white">
          <span className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-500" />
            Career Switches
          </span>
          <button
            onClick={() => setShowCareerForm(!showCareerForm)}
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3 w-3" /> Add
          </button>
        </h3>
        {careerSwitches.length > 0 && (
          <div className="mb-4 space-y-2">
            {careerSwitches.map((cs, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-stone-200 p-3 dark:border-stone-700">
                <div className="text-sm">
                  <span className="font-medium text-stone-900 dark:text-white">{cs.from}</span>
                  <span className="mx-2 text-stone-400">&rarr;</span>
                  <span className="font-medium text-stone-900 dark:text-white">{cs.to}</span>
                  {cs.year && <span className="ml-2 text-stone-500">({cs.year})</span>}
                </div>
                <button onClick={() => removeCareerSwitch(i)} className="text-red-500 hover:text-red-700">
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        {showCareerForm && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
            <div className="grid gap-3 sm:grid-cols-3">
              <InputField label="From" value={newSwitch.from} onChange={(v) => setNewSwitch({ ...newSwitch, from: v })} placeholder="e.g., Banking" />
              <InputField label="To" value={newSwitch.to} onChange={(v) => setNewSwitch({ ...newSwitch, to: v })} placeholder="e.g., IT" />
              <InputField label="Year" value={newSwitch.year} onChange={(v) => setNewSwitch({ ...newSwitch, year: v })} placeholder="e.g., 2023" />
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => setShowCareerForm(false)} className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium dark:border-stone-700">Cancel</button>
              <button onClick={addCareerSwitch} disabled={!newSwitch.from || !newSwitch.to} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50">Add Switch</button>
            </div>
          </div>
        )}
        {careerSwitches.length === 0 && !showCareerForm && (
          <p className="text-sm text-stone-500">No career switches recorded.</p>
        )}
      </div>

      {/* Skills & Goals */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Target className="h-5 w-5 text-amber-500" />
          Skills & Goals
        </h3>
        <div className="space-y-4">
          <InputField
            label="Skills (comma-separated)"
            value={skillsStr}
            onChange={(v) => updateField("skills", v.split(",").map((s) => s.trim()).filter(Boolean))}
            placeholder="JavaScript, React, Python, etc."
          />
          <TextareaField label="Learning Goals" value={editForm.learningGoals as string} onChange={(v) => updateField("learningGoals", v)} placeholder="What the learner aims to achieve..." />
          <SelectField
            label="Preferred Learning Style"
            value={editForm.preferredLearningStyle as string}
            onChange={(v) => updateField("preferredLearningStyle", v)}
            options={[
              { value: "visual", label: "Visual" },
              { value: "hands_on", label: "Hands-on" },
              { value: "reading", label: "Reading" },
              { value: "mixed", label: "Mixed" },
            ]}
          />
        </div>
      </div>

      {/* Admin Notes */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <FileText className="h-5 w-5 text-stone-500" />
          Admin Notes
        </h3>
        <TextareaField label="" value={editForm.adminNotes as string} onChange={(v) => updateField("adminNotes", v)} placeholder="Internal notes about the learner (not visible to the learner)..." rows={4} />
      </div>
    </div>
  );
}

// ==================== TAB 3: ENROLLMENTS & PERFORMANCE ====================

function EnrollmentsTab({
  details,
  formatDate,
  learnerId,
  onRefresh,
}: {
  details: LearnerDetails;
  formatDate: (date: string | null) => string;
  learnerId: string;
  onRefresh: () => void;
}) {
  const [editingCohortFor, setEditingCohortFor] = useState<string | null>(null);
  const [availableCohorts, setAvailableCohorts] = useState<any[]>([]);
  const [cohortsLoading, setCohortsLoading] = useState(false);
  const [selectedNewCohortId, setSelectedNewCohortId] = useState("");
  const [savingCohort, setSavingCohort] = useState(false);

  // Fee editing state: keyed by cohortId
  const [feeEdits, setFeeEdits] = useState<Record<string, { totalFeesPaid: string; isFeesFullyPaid: boolean }>>({});
  const [savingFees, setSavingFees] = useState<string | null>(null);
  const [feeError, setFeeError] = useState<string | null>(null);

  const getFeeEdit = (e: EnrollmentData) =>
    feeEdits[e.cohortId] ?? {
      totalFeesPaid: e.totalFeesPaid !== null ? String(e.totalFeesPaid) : "",
      isFeesFullyPaid: e.isFeesFullyPaid,
    };

  const handleSaveFees = async (cohortId: string) => {
    const edit = feeEdits[cohortId];
    if (!edit) return;
    if (edit.totalFeesPaid !== "" && Number(edit.totalFeesPaid) < 0) {
      setFeeError("Fees cannot be negative");
      return;
    }
    setSavingFees(cohortId);
    setFeeError(null);
    try {
      const res = await fetch(`/api/admin/learners/${learnerId}/enrollments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateFees",
          cohortId,
          totalFeesPaid: edit.totalFeesPaid !== "" ? Number(edit.totalFeesPaid) : null,
          isFeesFullyPaid: edit.isFeesFullyPaid,
        }),
      });
      if (res.ok) {
        setFeeEdits((prev) => { const next = { ...prev }; delete next[cohortId]; return next; });
        onRefresh();
      } else {
        const data = await res.json();
        setFeeError(data.error || "Failed to save fees");
      }
    } catch {
      setFeeError("Failed to connect to API");
    } finally {
      setSavingFees(null);
    }
  };

  useEffect(() => {
    if (editingCohortFor) {
      if (availableCohorts.length === 0) {
        setCohortsLoading(true);
        fetch('/api/admin/cohorts?status=active&limit=100')
          .then(res => res.json())
          .then(data => {
             if (data.data) {
               setAvailableCohorts(data.data);
             }
          })
          .catch(err => console.error("Failed to fetch active cohorts", err))
          .finally(() => setCohortsLoading(false));
      }
    } else {
      setSelectedNewCohortId("");
    }
  }, [editingCohortFor]);

  const handleCohortChange = async (oldCohortId: string, newCohortId: string) => {
    if (!newCohortId) return;
    setSavingCohort(true);
    try {
      const res = await fetch(`/api/admin/learners/${learnerId}/enrollments`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'transfer',
          oldCohortId,
          cohortId: newCohortId
        })
      });
      if (res.ok) {
        setEditingCohortFor(null);
        setSelectedNewCohortId("");
        onRefresh();
      } else {
        const errorData = await res.json();
        alert(errorData.error || "Failed to transfer cohort");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to connect to API");
    } finally {
      setSavingCohort(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on_track": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "ahead": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "at_risk": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default: return "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400";
    }
  };

  return (
    <div className="space-y-8">
      {/* Enrollments */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <BookOpen className="h-5 w-5 text-blue-500" />
          Enrollments ({details.enrollments.length})
        </h3>
        {details.enrollments.length === 0 ? (
          <p className="text-stone-500">No enrollments yet.</p>
        ) : (
          <div className="space-y-4">
            {details.enrollments.map((e) => (
              <div key={e.id} className="relative rounded-xl border border-stone-200 p-4 dark:border-stone-700">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                      {e.cohortName}
                      <button 
                        onClick={() => setEditingCohortFor(e.cohortId)}
                        className="text-xs text-blue-500 hover:text-blue-600 underline"
                      >
                        Change Cohort
                      </button>
                    </h4>
                    <p className="text-sm text-stone-500">{e.courseName} &bull; Mentor: {e.mentorName}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(e.status)}`}>
                    {e.status.replace("_", " ")}
                  </span>
                </div>

                {editingCohortFor === e.cohortId && (
                  <div className="mt-4 p-4 rounded-lg bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700">
                    <h5 className="text-sm font-semibold mb-2 text-stone-900 dark:text-stone-100">Transfer to new Cohort</h5>
                    {cohortsLoading ? (
                       <div className="flex justify-center p-2"><Loader2 className="h-5 w-5 animate-spin text-stone-400" /></div>
                    ) : availableCohorts.filter(c => c.course.id === e.courseId && c.id !== e.cohortId).length === 0 ? (
                       <p className="text-xs text-stone-500">No other active cohorts found for this course.</p>
                    ) : (
                       <div className="flex gap-2">
                         <select
                           value={selectedNewCohortId}
                           onChange={(evt) => setSelectedNewCohortId(evt.target.value)}
                           className="flex-1 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm dark:border-stone-600 dark:bg-stone-900"
                         >
                           <option value="" disabled>Select new cohort</option>
                           {availableCohorts.filter(c => c.course.id === e.courseId && c.id !== e.cohortId).map(c => (
                             <option key={c.id} value={c.id}>{c.name}</option>
                           ))}
                         </select>
                         <button
                           className="rounded-md bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200 disabled:opacity-50"
                           disabled={!selectedNewCohortId || savingCohort}
                           onClick={() => handleCohortChange(e.cohortId, selectedNewCohortId)}
                         >
                           {savingCohort ? "Saving..." : "Transfer"}
                         </button>
                         <button
                           className="rounded-md border border-stone-300 px-3 py-1.5 text-sm font-medium hover:bg-stone-100 dark:border-stone-600 dark:hover:bg-stone-800"
                           onClick={() => { setEditingCohortFor(null); setSelectedNewCohortId(""); }}
                         >
                           Cancel
                         </button>
                       </div>
                    )}
                  </div>
                )}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                    <span>Progress</span>
                    <span>{e.progress.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-stone-800">
                    <div
                      className="h-2 rounded-full bg-blue-500 transition-all"
                      style={{ width: `${Math.min(e.progress, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-500">
                  <span>Score: <strong className="text-stone-900 dark:text-white">{e.score.toFixed(0)}</strong></span>
                  <span>Enrolled: {formatDate(e.enrolledAt)}</span>
                  {e.completedAt && <span>Completed: {formatDate(e.completedAt)}</span>}
                  <span>{e.sessionCount} sessions</span>
                  <span>{e.assignmentCount} assignments</span>
                </div>

                {/* Fee Tracking */}
                <div className="mt-4 rounded-lg border border-stone-100 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/50">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">Fee Details</p>
                  {feeError && savingFees === null && (
                    <p className="mb-2 text-xs text-red-500">{feeError}</p>
                  )}
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[150px]">
                      <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">Total Fees Paid (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={getFeeEdit(e).totalFeesPaid}
                        onChange={(ev) =>
                          setFeeEdits((prev) => ({
                            ...prev,
                            [e.cohortId]: { ...getFeeEdit(e), totalFeesPaid: ev.target.value },
                          }))
                        }
                        placeholder="e.g. 25000"
                        className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-sm dark:border-stone-600 dark:bg-stone-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">Fee Status</label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setFeeEdits((prev) => ({
                              ...prev,
                              [e.cohortId]: { ...getFeeEdit(e), isFeesFullyPaid: true },
                            }))
                          }
                          className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                            getFeeEdit(e).isFeesFullyPaid
                              ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-400"
                          }`}
                        >
                          Full Paid
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFeeEdits((prev) => ({
                              ...prev,
                              [e.cohortId]: { ...getFeeEdit(e), isFeesFullyPaid: false },
                            }))
                          }
                          className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                            !getFeeEdit(e).isFeesFullyPaid
                              ? "border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                              : "border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-400"
                          }`}
                        >
                          Incomplete
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSaveFees(e.cohortId)}
                      disabled={savingFees === e.cohortId}
                      className="flex items-center gap-1.5 rounded-md bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                    >
                      {savingFees === e.cohortId ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Save className="h-3 w-3" />
                      )}
                      Save Fees
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Certificates */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Award className="h-5 w-5 text-teal-500" />
          Certificates ({details.certificates.length})
        </h3>
        {details.certificates.length === 0 ? (
          <p className="text-stone-500">No certificates earned yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-700">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-800">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Certificate #</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Issued Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                {details.certificates.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 text-sm font-mono">{c.certificateNumber}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        c.status === "issued" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                        c.status === "pending" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                        "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }`}>{c.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-500">{formatDate(c.issuedAt)}</td>
                    <td className="px-4 py-3 text-sm font-semibold">{c.finalScore != null ? `${c.finalScore}%` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Placements */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Briefcase className="h-5 w-5 text-purple-500" />
          Placements ({details.placements.length})
        </h3>
        {details.placements.length === 0 ? (
          <p className="text-stone-500">No placement records.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {details.placements.map((p) => (
              <div key={p.id} className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
                <h4 className="font-semibold text-stone-900 dark:text-white">{p.company}</h4>
                <p className="text-sm text-stone-500">{p.role}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-stone-500">
                  {p.ctc && <span>CTC: <strong className="text-stone-900 dark:text-white">{p.ctc}</strong></span>}
                  <span>Date: {formatDate(p.placementDate)}</span>
                  <span>Cohort: {p.cohortName}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== TAB 4: ATTENDANCE ====================

function AttendanceTab({
  details,
  formatDate,
  formatDateTime,
}: {
  details: LearnerDetails;
  formatDate: (date: string | null) => string;
  formatDateTime: (date: string | null) => string;
}) {
  const rate = details.stats.attendanceRate;

  // Per-cohort attendance — use the server-computed junction-aware held totals
  // and attended counts so it matches the learner's own view.
  const cohortAttendance = details.enrollments.map((e) => {
    const total = e.heldSessions ?? 0;
    const attended = e.attendedSessions ?? 0;
    const pct = total > 0 ? (attended / total) * 100 : 0;
    return {
      cohortName: e.cohortName,
      attended,
      total,
      pct: Math.min(pct, 100),
    };
  });

  return (
    <div className="space-y-8">
      {/* Overall Attendance Ring */}
      <div className="rounded-xl bg-linear-to-br from-purple-50 to-blue-50 p-6 dark:from-purple-900/20 dark:to-blue-900/20">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
              <Calendar className="h-5 w-5 text-purple-500" />
              Overall Attendance
            </h3>
            <p className="mt-1 text-sm text-stone-500">
              Attended {details.attendedCompletedSessions ?? details.attendance.length} of {details.totalCompletedSessions} completed sessions
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div className="relative h-24 w-24">
              <svg className="h-24 w-24 -rotate-90 transform" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-stone-200 dark:text-stone-700" />
                <circle
                  cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${rate * 2.64} 264`}
                  className={rate >= 80 ? "text-green-500" : rate >= 60 ? "text-blue-500" : rate >= 40 ? "text-amber-500" : "text-red-500"}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{Math.round(rate)}</span>
                <span className="text-xs text-stone-500">%</span>
              </div>
            </div>
            <div className="text-sm">
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-green-500" /> 80+: Excellent</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-500" /> 60-79: Good</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-500" /> 40-59: Fair</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-red-500" /> &lt;40: Poor</div>
            </div>
          </div>
        </div>
      </div>

      {/* Per-Cohort Attendance Bars */}
      {cohortAttendance.length > 0 && (
        <div>
          <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-white">Per-Cohort Attendance</h3>
          <div className="space-y-3">
            {cohortAttendance.map((ca, i) => {
              const barColor = ca.pct >= 80 ? "#22c55e" : ca.pct >= 60 ? "#3b82f6" : ca.pct >= 40 ? "#f59e0b" : "#ef4444";
              return (
                <div key={i}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-stone-700 dark:text-stone-300">{ca.cohortName}</span>
                    <span className="text-stone-500">{ca.attended}/{ca.total} ({Math.round(ca.pct)}%)</span>
                  </div>
                  <svg width="100%" height="20" className="rounded-lg overflow-hidden">
                    <rect width="100%" height="20" rx="4" fill="currentColor" className="text-stone-100 dark:text-stone-800" />
                    <rect width={`${ca.pct}%`} height="20" rx="4" fill={barColor} />
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Session Breakdown Table */}
      <div>
        <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-white">Session Breakdown</h3>
        {details.attendance.length === 0 ? (
          <p className="text-stone-500">No attendance records.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-700">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-800">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Session</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Joined</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Left</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                {details.attendance.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 text-sm font-medium text-stone-900 dark:text-white">{a.sessionTitle}</td>
                    <td className="px-4 py-3 text-sm text-stone-500">{formatDate(a.scheduledAt)}</td>
                    <td className="px-4 py-3 text-sm text-stone-500">{formatDateTime(a.joinedAt)}</td>
                    <td className="px-4 py-3 text-sm text-stone-500">{a.leftAt ? formatDateTime(a.leftAt) : "-"}</td>
                    <td className="px-4 py-3 text-sm">
                      {a.duration ? (
                        <span className="font-medium text-stone-900 dark:text-white">{a.duration} min</span>
                      ) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== TAB 5: ASSIGNMENTS & GRADES ====================

function AssignmentsTab({
  details,
  formatDate,
}: {
  details: LearnerDetails;
  formatDate: (date: string | null) => string;
}) {
  const totalSubmissions = details.submissions.length;
  const graded = details.submissions.filter((s) => s.status === "graded").length;
  const pending = details.submissions.filter((s) => s.status === "pending_review").length;
  const avgScore = details.stats.avgAssignmentScore;

  return (
    <div className="space-y-8">
      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
          <p className="text-sm text-stone-500">Total Submissions</p>
          <p className="text-2xl font-bold text-stone-900 dark:text-white">{totalSubmissions}</p>
        </div>
        <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
          <p className="text-sm text-stone-500">Graded</p>
          <p className="text-2xl font-bold text-green-600">{graded}</p>
        </div>
        <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
          <p className="text-sm text-stone-500">Pending Review</p>
          <p className="text-2xl font-bold text-amber-600">{pending}</p>
        </div>
        <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
          <p className="text-sm text-stone-500">Avg Score</p>
          <p className="text-2xl font-bold text-blue-600">{avgScore}%</p>
        </div>
      </div>

      {/* Submissions Table */}
      {details.submissions.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">No submissions yet</h3>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-700">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-800">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Assignment</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Submitted</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Score</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Feedback</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
              {details.submissions.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 text-sm font-medium text-stone-900 dark:text-white">{s.assignmentTitle}</td>
                  <td className="px-4 py-3 text-sm text-stone-500">{formatDate(s.submittedAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      s.status === "graded" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                    }`}>{s.status === "pending_review" ? "Pending" : "Graded"}</span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {s.score !== null ? (
                      <span className="font-semibold">{s.score}/{s.maxScore}</span>
                    ) : "-"}
                  </td>
                  <td className="max-w-[200px] px-4 py-3 text-sm text-stone-500 truncate">{s.feedback || "-"}</td>
                  <td className="px-4 py-3 text-sm">
                    {s.fileUrl ? (
                      <a href={s.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400">
                        <LinkIcon className="inline h-3 w-3" /> View
                      </a>
                    ) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ==================== TAB 6: POTENTIAL & ANALYTICS ====================

function AnalyticsTab({
  details,
  formatDate,
}: {
  details: LearnerDetails;
  formatDate: (date: string | null) => string;
}) {
  const { stats, noteFlags, attendance, totalCompletedSessions, attendedCompletedSessions } = details;

  // Communication Rating
  const commRating = Math.max(0, Math.min(100,
    50 + (noteFlags.excellent * 15) - (noteFlags.at_risk * 20) - (noteFlags.needs_support * 10)
  ));

  // Consistency: based on attendance regularity
  // Simple heuristic: if they attend >80% consistently, high consistency
  const consistency = totalCompletedSessions > 0
    ? Math.min(100, ((attendedCompletedSessions ?? attendance.length) / totalCompletedSessions) * 100)
    : 0;

  const metrics = [
    { label: "Overall Progress", value: stats.overallProgress },
    { label: "Attendance Rate", value: stats.attendanceRate },
    { label: "Assignment Score", value: stats.avgAssignmentScore },
    { label: "Communication", value: commRating },
    { label: "Consistency", value: Math.round(consistency) },
  ];

  const getBarColor = (v: number) => {
    if (v >= 80) return "#22c55e";
    if (v >= 60) return "#3b82f6";
    if (v >= 40) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className="space-y-8">
      {/* At-Risk Banner */}
      {stats.isAtRisk && (
        <div className="rounded-xl bg-red-50 p-4 dark:bg-red-900/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <h4 className="font-medium text-red-800 dark:text-red-300">At-Risk Learner</h4>
              <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                This learner has been flagged as at-risk in one or more enrollments. Review their performance metrics and mentor notes below.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 5-Metric Bar Chart */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <BarChart3 className="h-5 w-5 text-blue-500" />
          Performance Metrics
        </h3>
        <div className="space-y-4">
          {metrics.map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-stone-700 dark:text-stone-300">{m.label}</span>
                <span className="font-semibold" style={{ color: getBarColor(m.value) }}>{Math.round(m.value)}%</span>
              </div>
              <svg width="100%" height="24" className="rounded-lg overflow-hidden">
                <rect width="100%" height="24" rx="6" fill="currentColor" className="text-stone-100 dark:text-stone-800" />
                <rect width={`${Math.min(m.value, 100)}%`} height="24" rx="6" fill={getBarColor(m.value)} />
              </svg>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-green-500" /> 80+: Excellent</div>
          <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> 60-79: Good</div>
          <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> 40-59: Fair</div>
          <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> &lt;40: Poor</div>
        </div>
      </div>

      {/* Mentor Notes Timeline */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <FileText className="h-5 w-5 text-purple-500" />
          Mentor Notes ({details.mentorNotes.length})
        </h3>
        {details.mentorNotes.length === 0 ? (
          <p className="text-stone-500">No mentor notes recorded.</p>
        ) : (
          <div className="space-y-4">
            {details.mentorNotes.map((note) => (
              <div key={note.id} className="relative border-l-2 border-stone-200 pl-4 dark:border-stone-700">
                <div className="absolute -left-1.5 top-1 h-3 w-3 rounded-full border-2 border-white bg-stone-300 dark:border-stone-900 dark:bg-stone-600" />
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-stone-900 dark:text-white">{note.mentorName}</span>
                  <span className="text-stone-400">&bull;</span>
                  <span className="text-stone-500">{note.cohortName}</span>
                  <span className="text-stone-400">&bull;</span>
                  <span className="text-stone-500">{formatDate(note.createdAt)}</span>
                  {note.flagType && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      note.flagType === "at_risk" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                      note.flagType === "needs_support" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    }`}>{note.flagType.replace("_", " ")}</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{note.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
