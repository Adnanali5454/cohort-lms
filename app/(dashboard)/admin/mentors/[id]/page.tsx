"use client";

import { useState, useEffect, use, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Users,
  BookOpen,
  FileText,
  Calendar,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  Target,
  Award,
  CreditCard,
  Upload,
  Download,
  Trash2,
  Edit,
  Save,
  X,
  Loader2,
  Phone,
  Mail,
  Linkedin,
  Globe,
  Building,
  IndianRupee,
  BadgeCheck,
  Eye,
  MapPin,
  GraduationCap,
  Briefcase,
  Heart,
  Shield,
  FileCheck,
  AlertCircle,
  UserX,
  Camera,
} from "lucide-react";

interface MentorProfile {
  id: string;
  // Professional
  expertise: string[];
  skills: string[];
  yearsExperience: number | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  // Personal
  mobile: string | null;
  alternatePhone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
  // Address
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
  // Emergency Contact
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  // Employment
  dateOfJoining: string | null;
  contractStartDate: string | null;
  contractEndDate: string | null;
  employmentType: string | null;
  // Identity
  photoUrl: string | null;
  aadhaarNumber: string | null;
  panNumber: string | null;
  passportNumber: string | null;
  voterId: string | null;
  // Education
  highestQualification: string | null;
  university: string | null;
  graduationYear: number | null;
  certifications: string[];
  // Previous Experience
  previousEmployer: string | null;
  previousDesignation: string | null;
  previousExperience: string | null;
  // Bank & Compensation
  compensation: number | null;
  compensationType: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  bankIfscCode: string | null;
  bankName: string | null;
  bankBranch: string | null;
  upiId: string | null;
  // Performance
  classesTaken: number;
  totalHoursTaught: number;
  efficiencyScore: number | null;
  // Notes
  adminNotes: string | null;
}

interface MentorDetails {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
  lastLogin: string | null;
  status: string;
  profile: MentorProfile | null;
  stats: {
    totalCohorts: number;
    activeCohorts: number;
    totalLearners: number;
    totalSessions: number;
    totalPaid: number;
    pendingPayments: number;
  };
  cohorts: Array<{
    id: string;
    name: string;
    status: string;
    courseName: string;
    learnerCount: number;
    sessionCount: number;
    startDate: string;
    endDate: string;
  }>;
  documents: Array<{
    id: string;
    name: string;
    type: string;
    fileUrl: string;
    fileName: string;
    isVerified: boolean;
    verifiedAt: string | null;
    createdAt: string;
  }>;
  recentPayments: Array<{
    id: string;
    amount: number;
    periodStart: string;
    periodEnd: string;
    classesCovered: number | null;
    hoursCovered: number | null;
    status: string;
    paidAt: string | null;
    transactionId: string | null;
    notes: string | null;
    createdAt: string;
  }>;
}

type TabType = "profile" | "identity" | "employment" | "bank" | "documents" | "performance";

export default function AdminMentorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("profile");
  const [details, setDetails] = useState<MentorDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Edit form state
  const [editForm, setEditForm] = useState<Record<string, unknown>>({});

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/mentors/${id}`);
      if (res.ok) {
        const data = await res.json();
        setDetails(data);
        // Initialize edit form with all data
        setEditForm({
          name: data.name,
          phone: data.phone || "",
          bio: data.bio || "",
          ...(data.profile || {}),
        });
      }
    } catch (error) {
      console.error("Failed to fetch mentor details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/mentors/${id}`, {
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
      const res = await fetch(`/api/admin/mentors/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/admin/mentors");
      } else {
        setDeleteError(data.error || "Failed to delete mentor");
      }
    } catch (error) {
      setDeleteError("Failed to delete mentor");
    } finally {
      setDeleting(false);
    }
  };

  const handleAvatarUploaded = async (url: string) => {
    try {
      const res = await fetch(`/api/admin/users/${id}/avatar`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: url }),
      });
      if (res.ok) {
        setDetails((prev: typeof details) => prev ? { ...prev, avatarUrl: url } : prev);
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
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
        <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">Mentor not found</h3>
        <button onClick={() => router.back()} className="mt-4 text-blue-600 hover:underline">
          Go back
        </button>
      </div>
    );
  }

  const tabs = [
    { id: "profile", label: "Personal Info", icon: User },
    { id: "identity", label: "Identity & KYC", icon: Shield },
    { id: "employment", label: "Employment", icon: Briefcase },
    { id: "bank", label: "Bank & Payment", icon: Building },
    { id: "documents", label: "Documents", icon: FileText },
    { id: "performance", label: "Performance", icon: BarChart3 },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-4">
            <MentorPhotoUpload
              avatarUrl={details.avatarUrl}
              name={details.name}
              userId={details.id}
              onUploaded={handleAvatarUploaded}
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
        <StatCard label="Total Cohorts" value={details.stats.totalCohorts} icon={BookOpen} color="blue" />
        <StatCard label="Active Cohorts" value={details.stats.activeCohorts} icon={Users} color="green" />
        <StatCard label="Total Learners" value={details.stats.totalLearners} icon={GraduationCap} color="purple" />
        <StatCard label="Total Sessions" value={details.stats.totalSessions} icon={Calendar} color="amber" />
        <StatCard label="Total Paid" value={formatCurrency(details.stats.totalPaid)} icon={IndianRupee} color="teal" small />
        <StatCard label="Pending" value={formatCurrency(details.stats.pendingPayments)} icon={Clock} color="red" small />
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
        {activeTab === "profile" && (
          <PersonalInfoTab editForm={editForm} updateField={updateField} formatDate={formatDate} />
        )}
        {activeTab === "identity" && (
          <IdentityTab editForm={editForm} updateField={updateField} />
        )}
        {activeTab === "employment" && (
          <EmploymentTab editForm={editForm} updateField={updateField} details={details} />
        )}
        {activeTab === "bank" && (
          <BankTab editForm={editForm} updateField={updateField} formatCurrency={formatCurrency} />
        )}
        {activeTab === "documents" && (
          <DocumentsTab documents={details.documents} mentorId={id} onRefresh={fetchDetails} formatDate={formatDate} />
        )}
        {activeTab === "performance" && (
          <PerformanceTab details={details} formatCurrency={formatCurrency} formatDate={formatDate} />
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="h-6 w-6" />
              <h2 className="text-lg font-semibold">Delete Mentor</h2>
            </div>
            <p className="mt-4 text-stone-600 dark:text-stone-400">
              Are you sure you want to permanently delete <strong>{details.name}</strong>? This action cannot be undone and will remove:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-stone-500">
              <li>- All profile information</li>
              <li>- All uploaded documents</li>
              <li>- Payment history records</li>
              <li>- Cohort assignments will be unassigned</li>
            </ul>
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

// Stat Card Component
function StatCard({
  label,
  value,
  icon: Icon,
  color,
  small,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: "blue" | "green" | "purple" | "amber" | "teal" | "red";
  small?: boolean;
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
          <p className={`font-bold text-stone-900 dark:text-white ${small ? "text-lg" : "text-xl"}`}>{value}</p>
        </div>
      </div>
    </div>
  );
}

// Input Field Component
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

// Select Field Component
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

// Textarea Field Component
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

// Mentor Photo Upload
function MentorPhotoUpload({
  avatarUrl,
  name,
  userId,
  onUploaded,
}: {
  avatarUrl: string | null;
  name: string;
  userId: string;
  onUploaded: (url: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "profile_avatar");
      formData.append("referenceId", userId);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        onUploaded(data.file.url);
      }
    } catch (error) {
      console.error("Failed to upload photo:", error);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="group relative">
      <div className="relative h-16 w-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 overflow-hidden">
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-white">
            {name?.charAt(0).toUpperCase() || "M"}
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        )}
      </div>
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

// Personal Info Tab
function PersonalInfoTab({
  editForm,
  updateField,
  formatDate,
}: {
  editForm: Record<string, unknown>;
  updateField: (field: string, value: unknown) => void;
  formatDate: (date: string | null) => string;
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
          <InputField label="Mobile" value={editForm.mobile as string} onChange={(v) => updateField("mobile", v)} type="tel" />
          <InputField label="Alternate Phone" value={editForm.alternatePhone as string} onChange={(v) => updateField("alternatePhone", v)} type="tel" />
          <InputField label="Date of Birth" value={(editForm.dateOfBirth as string)?.split("T")[0] || ""} onChange={(v) => updateField("dateOfBirth", v)} type="date" />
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
          <TextareaField label="Bio" value={editForm.bio as string} onChange={(v) => updateField("bio", v)} placeholder="Brief introduction about the mentor..." />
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

      {/* Professional Links */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Globe className="h-5 w-5 text-purple-500" />
          Professional Links
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="LinkedIn URL" value={editForm.linkedinUrl as string} onChange={(v) => updateField("linkedinUrl", v)} type="url" placeholder="https://linkedin.com/in/..." />
          <InputField label="Website URL" value={editForm.websiteUrl as string} onChange={(v) => updateField("websiteUrl", v)} type="url" placeholder="https://..." />
        </div>
      </div>
    </div>
  );
}

// Identity Tab
function IdentityTab({
  editForm,
  updateField,
}: {
  editForm: Record<string, unknown>;
  updateField: (field: string, value: unknown) => void;
}) {
  return (
    <div className="space-y-8">
      <div className="rounded-lg bg-amber-50 p-4 dark:bg-amber-900/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <h4 className="font-medium text-amber-800 dark:text-amber-300">Sensitive Information</h4>
            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
              This section contains sensitive identity information. Ensure you have proper consent before storing this data. All information is stored securely and encrypted.
            </p>
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Shield className="h-5 w-5 text-blue-500" />
          Government IDs
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Aadhaar Number" value={editForm.aadhaarNumber as string} onChange={(v) => updateField("aadhaarNumber", v)} placeholder="1234 5678 9012" />
          <InputField label="PAN Number" value={editForm.panNumber as string} onChange={(v) => updateField("panNumber", v.toUpperCase())} placeholder="ABCDE1234F" />
          <InputField label="Passport Number" value={editForm.passportNumber as string} onChange={(v) => updateField("passportNumber", v.toUpperCase())} placeholder="A1234567" />
          <InputField label="Voter ID" value={editForm.voterId as string} onChange={(v) => updateField("voterId", v.toUpperCase())} placeholder="ABC1234567" />
        </div>
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <GraduationCap className="h-5 w-5 text-purple-500" />
          Educational Background
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InputField label="Highest Qualification" value={editForm.highestQualification as string} onChange={(v) => updateField("highestQualification", v)} placeholder="e.g., M.Tech, MBA" />
          <InputField label="University/Institute" value={editForm.university as string} onChange={(v) => updateField("university", v)} />
          <InputField label="Graduation Year" value={editForm.graduationYear?.toString() || ""} onChange={(v) => updateField("graduationYear", v ? parseInt(v) : null)} type="number" placeholder="2020" />
          <InputField label="Years of Experience" value={editForm.yearsExperience?.toString() || ""} onChange={(v) => updateField("yearsExperience", v ? parseInt(v) : null)} type="number" />
        </div>
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Briefcase className="h-5 w-5 text-green-500" />
          Previous Experience
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Previous Employer" value={editForm.previousEmployer as string} onChange={(v) => updateField("previousEmployer", v)} />
          <InputField label="Previous Designation" value={editForm.previousDesignation as string} onChange={(v) => updateField("previousDesignation", v)} />
        </div>
        <div className="mt-4">
          <TextareaField label="Experience Summary" value={editForm.previousExperience as string} onChange={(v) => updateField("previousExperience", v)} placeholder="Brief description of previous work experience..." />
        </div>
      </div>
    </div>
  );
}

// Employment Tab
function EmploymentTab({
  editForm,
  updateField,
  details,
}: {
  editForm: Record<string, unknown>;
  updateField: (field: string, value: unknown) => void;
  details: MentorDetails;
}) {
  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Briefcase className="h-5 w-5 text-blue-500" />
          Employment Details
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InputField label="Date of Joining" value={(editForm.dateOfJoining as string)?.split("T")[0] || ""} onChange={(v) => updateField("dateOfJoining", v)} type="date" />
          <SelectField
            label="Employment Type"
            value={editForm.employmentType as string}
            onChange={(v) => updateField("employmentType", v)}
            options={[
              { value: "full_time", label: "Full Time" },
              { value: "part_time", label: "Part Time" },
              { value: "contract", label: "Contract" },
              { value: "freelance", label: "Freelance" },
            ]}
          />
          <InputField label="Contract Start Date" value={(editForm.contractStartDate as string)?.split("T")[0] || ""} onChange={(v) => updateField("contractStartDate", v)} type="date" />
          <InputField label="Contract End Date" value={(editForm.contractEndDate as string)?.split("T")[0] || ""} onChange={(v) => updateField("contractEndDate", v)} type="date" />
        </div>
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <IndianRupee className="h-5 w-5 text-green-500" />
          Compensation
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <InputField label="Compensation Rate" value={editForm.compensation?.toString() || ""} onChange={(v) => updateField("compensation", v ? parseFloat(v) : null)} type="number" placeholder="e.g., 50000" />
          <SelectField
            label="Compensation Type"
            value={editForm.compensationType as string}
            onChange={(v) => updateField("compensationType", v)}
            options={[
              { value: "monthly", label: "Monthly Salary" },
              { value: "per_class", label: "Per Class" },
              { value: "per_hour", label: "Per Hour" },
            ]}
          />
        </div>
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <BookOpen className="h-5 w-5 text-purple-500" />
          Assigned Cohorts
        </h3>
        {details.cohorts.length === 0 ? (
          <p className="text-stone-500">No cohorts assigned yet.</p>
        ) : (
          <div className="space-y-3">
            {details.cohorts.map((cohort) => (
              <div key={cohort.id} className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700">
                <div>
                  <h4 className="font-medium text-stone-900 dark:text-white">{cohort.name}</h4>
                  <p className="text-sm text-stone-500">{cohort.courseName}</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-stone-500">{cohort.learnerCount} learners</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    cohort.status === "active"
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : cohort.status === "completed"
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                      : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400"
                  }`}>
                    {cohort.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <FileText className="h-5 w-5 text-amber-500" />
          Admin Notes
        </h3>
        <TextareaField label="" value={editForm.adminNotes as string} onChange={(v) => updateField("adminNotes", v)} placeholder="Internal notes about the mentor (not visible to the mentor)..." rows={4} />
      </div>
    </div>
  );
}

// Bank Tab
function BankTab({
  editForm,
  updateField,
  formatCurrency,
}: {
  editForm: Record<string, unknown>;
  updateField: (field: string, value: unknown) => void;
  formatCurrency: (amount: number) => string;
}) {
  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <Building className="h-5 w-5 text-blue-500" />
          Bank Account Details
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InputField label="Account Holder Name" value={editForm.bankAccountName as string} onChange={(v) => updateField("bankAccountName", v)} />
          <InputField label="Account Number" value={editForm.bankAccountNumber as string} onChange={(v) => updateField("bankAccountNumber", v)} />
          <InputField label="IFSC Code" value={editForm.bankIfscCode as string} onChange={(v) => updateField("bankIfscCode", v.toUpperCase())} placeholder="e.g., SBIN0001234" />
          <InputField label="Bank Name" value={editForm.bankName as string} onChange={(v) => updateField("bankName", v)} placeholder="e.g., State Bank of India" />
          <InputField label="Branch" value={editForm.bankBranch as string} onChange={(v) => updateField("bankBranch", v)} />
          <InputField label="UPI ID" value={editForm.upiId as string} onChange={(v) => updateField("upiId", v)} placeholder="e.g., name@upi" />
        </div>
      </div>

      <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <h4 className="font-medium text-blue-800 dark:text-blue-300">Bank Details Security</h4>
            <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
              Bank account details are used for processing mentor payments. Ensure the information is accurate to avoid payment delays. All data is encrypted and stored securely.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Documents Tab
function DocumentsTab({
  documents,
  mentorId,
  onRefresh,
  formatDate,
}: {
  documents: MentorDetails["documents"];
  mentorId: string;
  onRefresh: () => void;
  formatDate: (date: string | null) => string;
}) {
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", type: "other", fileUrl: "", fileName: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const documentTypes = [
    { value: "aadhaar", label: "Aadhaar Card" },
    { value: "pan", label: "PAN Card" },
    { value: "photo", label: "Photo" },
    { value: "resume", label: "Resume" },
    { value: "certificate", label: "Certificate" },
    { value: "contract", label: "Contract" },
    { value: "other", label: "Other" },
  ];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "mentor_document");
      formData.append("referenceId", mentorId);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (res.ok) {
        setForm({
          ...form,
          fileUrl: data.file.url,
          fileName: data.file.originalName,
          name: form.name || data.file.originalName.replace(/\.[^/.]+$/, ""),
        });
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAdd = async () => {
    try {
      const res = await fetch(`/api/admin/mentors/${mentorId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowModal(false);
        setForm({ name: "", type: "other", fileUrl: "", fileName: "" });
        onRefresh();
      }
    } catch (error) {
      console.error("Failed to add document:", error);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("Delete this document?")) return;
    try {
      const res = await fetch(`/api/admin/mentors/${mentorId}/documents?documentId=${docId}`, { method: "DELETE" });
      if (res.ok) onRefresh();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const handleVerify = async (docId: string) => {
    try {
      const res = await fetch(`/api/admin/mentors/${mentorId}/documents`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: docId, isVerified: true }),
      });
      if (res.ok) onRefresh();
    } catch (error) {
      console.error("Failed to verify:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white">Uploaded Documents ({documents.length})</h3>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 p-12 text-center dark:border-stone-700">
          <FileText className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">No documents uploaded</h3>
          <p className="mt-2 text-stone-500">Upload identity documents, certificates, resume, etc.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => (
            <div key={doc.id} className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
                    <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h4 className="font-medium text-stone-900 dark:text-white">{doc.name}</h4>
                    <p className="text-xs text-stone-500 capitalize">{doc.type.replace("_", " ")}</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded bg-stone-100 px-2 py-1 text-xs font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300">
                  <Eye className="h-3 w-3" /> View
                </a>
                {!doc.isVerified && (
                  <button onClick={() => handleVerify(doc.id)} className="flex items-center gap-1 rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400">
                    <BadgeCheck className="h-3 w-3" /> Verify
                  </button>
                )}
                <button onClick={() => handleDelete(doc.id)} className="flex items-center gap-1 rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-stone-500">
                <span>{formatDate(doc.createdAt)}</span>
                {doc.isVerified ? (
                  <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">Pending</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Upload Document</h2>
              <button onClick={() => setShowModal(false)} className="text-stone-400 hover:text-stone-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <InputField label="Document Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g., Aadhaar Card" />
              <SelectField label="Document Type" value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={documentTypes} />
              <div>
                <label className="mb-1.5 block text-sm font-medium">Upload File</label>
                <input ref={fileInputRef} type="file" onChange={handleFileUpload} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" className="hidden" id="doc-upload" />
                <label htmlFor="doc-upload" className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 p-4 text-sm hover:border-blue-500 ${uploading ? "opacity-50" : ""}`}>
                  {uploading ? (
                    <><Loader2 className="h-5 w-5 animate-spin" /> Uploading...</>
                  ) : form.fileUrl ? (
                    <><CheckCircle className="h-5 w-5 text-green-500" /> {form.fileName}</>
                  ) : (
                    <><Upload className="h-5 w-5 text-stone-400" /> Click to select file</>
                  )}
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowModal(false)} className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium dark:border-stone-700">Cancel</button>
                <button onClick={handleAdd} disabled={!form.name || !form.fileUrl} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">Upload</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Performance Tab
function PerformanceTab({
  details,
  formatCurrency,
  formatDate,
}: {
  details: MentorDetails;
  formatCurrency: (amount: number) => string;
  formatDate: (date: string | null) => string;
}) {
  const profile = details.profile;
  const qualityScore = profile?.efficiencyScore || 0;

  return (
    <div className="space-y-8">
      {/* Quality Score */}
      <div className="rounded-xl bg-gradient-to-br from-purple-50 to-blue-50 p-6 dark:from-purple-900/20 dark:to-blue-900/20">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
              <Award className="h-5 w-5 text-purple-500" />
              Mentor Quality Score
            </h3>
            <p className="mt-1 text-sm text-stone-500">Based on class attendance, grading, and learner outcomes</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="relative h-24 w-24">
              <svg className="h-24 w-24 -rotate-90 transform" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-stone-200 dark:text-stone-700" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${qualityScore * 2.64} 264`} className={qualityScore >= 80 ? "text-green-500" : qualityScore >= 60 ? "text-blue-500" : qualityScore >= 40 ? "text-amber-500" : "text-red-500"} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{Math.round(qualityScore)}</span>
                <span className="text-xs text-stone-500">/ 100</span>
              </div>
            </div>
            <div className="text-sm">
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-green-500" /> 80+: Excellent</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-500" /> 60-79: Good</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-500" /> 40-59: Fair</div>
            </div>
          </div>
        </div>
      </div>

      {/* Teaching Stats */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <BarChart3 className="h-5 w-5 text-blue-500" />
          Teaching Statistics
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
            <p className="text-sm text-stone-500">Classes Taken</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">{profile?.classesTaken || 0}</p>
          </div>
          <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
            <p className="text-sm text-stone-500">Hours Taught</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">{profile?.totalHoursTaught || 0}h</p>
          </div>
          <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
            <p className="text-sm text-stone-500">Total Cohorts</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">{details.stats.totalCohorts}</p>
          </div>
          <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
            <p className="text-sm text-stone-500">Total Learners</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">{details.stats.totalLearners}</p>
          </div>
        </div>
      </div>

      {/* Payment History */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
          <CreditCard className="h-5 w-5 text-green-500" />
          Recent Payments
        </h3>
        {details.recentPayments.length === 0 ? (
          <p className="text-stone-500">No payment records yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-700">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-800">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Period</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500">Paid On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                {details.recentPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-4 py-3 text-sm">{formatDate(payment.periodStart)} - {formatDate(payment.periodEnd)}</td>
                    <td className="px-4 py-3 text-sm font-semibold">{formatCurrency(payment.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        payment.status === "paid" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                        payment.status === "pending" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                        "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400"
                      }`}>{payment.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-500">{payment.paidAt ? formatDate(payment.paidAt) : "-"}</td>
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
