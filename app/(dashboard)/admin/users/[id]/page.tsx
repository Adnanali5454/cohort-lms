"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Save, Shield } from "lucide-react";
import PhoneInput from "@/app/components/shared/PhoneInput";

interface UserDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  avatarUrl: string | null;
  createdAt: string;
  lastLogin: string | null;
  enrollments: {
    cohortId: string;
    cohortName: string;
    courseName: string;
    progress: number;
    score: number;
    status: string;
  }[];
  mentorCohorts: {
    id: string;
    name: string;
    course: { title: string };
    learnerCount: number;
  }[];
  stats: {
    submissionsCount: number;
    certificatesCount: number;
    enrollmentsCount: number;
    cohortsMentoringCount: number;
  };
}

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    status: "",
  });

  const [roleChange, setRoleChange] = useState("");

  useEffect(() => {
    if (params.id) {
      fetchUser();
    }
  }, [params.id]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/users/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch user");
      const data = await res.json();
      setUser(data);
      setFormData({
        name: data.name,
        email: data.email,
        phone: getPhoneDigits(data.phone),
        status: data.status,
      });
      setRoleChange(data.role);
    } catch (err) {
      setError("Failed to load user");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      if (formData.phone && !/^[0-9]{10}$/.test(formData.phone)) {
        setPhoneError("Phone number must be exactly 10 digits");
        return;
      }
      setPhoneError("");

      const res = await fetch(`/api/admin/users/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          phone: formData.phone ? `+91${formData.phone}` : null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update user");
      }

      // If role changed, update it separately
      if (roleChange !== user?.role) {
        const roleRes = await fetch(`/api/admin/users/${params.id}/role`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: roleChange }),
        });

        if (!roleRes.ok) {
          const data = await roleRes.json();
          throw new Error(data.error || "Failed to update role");
        }
      }

      router.push("/admin/users");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const getPhoneDigits = (phone: string | null | undefined) => {
    if (!phone) return "";
    const digits = phone.replace(/\D/g, "");
    return digits.startsWith("91") && digits.length === 12
      ? digits.slice(2)
      : digits.slice(-10);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-64 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          User not found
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
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Edit User
        </h1>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* User Info Form */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            User Information
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Full Name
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
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Phone Number{" "}
                <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <PhoneInput
                value={formData.phone}
                onChange={(digits) =>
                  setFormData({ ...formData, phone: digits })
                }
                error={phoneError}
                className="mt-1"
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
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Role & Stats */}
        <div className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-white">
              <Shield className="h-5 w-5" />
              Role
            </h2>
            <div className="mt-4">
              <select
                value={roleChange}
                onChange={(e) => setRoleChange(e.target.value)}
                className="w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="learner">Learner</option>
                <option value="mentor">Mentor</option>
                <option value="admin">Admin</option>
              </select>
              {roleChange !== user.role && (
                <p className="mt-2 text-sm text-amber-600">
                  Role will be changed from {user.role} to {roleChange}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Statistics
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">
                  {user.stats.enrollmentsCount}
                </p>
                <p className="text-sm text-stone-500">Enrollments</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">
                  {user.stats.submissionsCount}
                </p>
                <p className="text-sm text-stone-500">Submissions</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">
                  {user.stats.certificatesCount}
                </p>
                <p className="text-sm text-stone-500">Certificates</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">
                  {user.stats.cohortsMentoringCount}
                </p>
                <p className="text-sm text-stone-500">Mentoring</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enrollments */}
      {user.enrollments.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Enrollments
          </h2>
          <div className="mt-4 space-y-3">
            {user.enrollments.map((enrollment) => (
              <div
                key={enrollment.cohortId}
                className="flex items-center justify-between rounded-lg border border-stone-100 p-3 dark:border-stone-800"
              >
                <div>
                  <p className="font-medium text-stone-900 dark:text-white">
                    {enrollment.cohortName}
                  </p>
                  <p className="text-sm text-stone-500">{enrollment.courseName}</p>
                </div>
                <div className="text-right">
                  <p className="text-stone-900 dark:text-white">
                    {enrollment.progress.toFixed(0)}% Progress
                  </p>
                  <p className="text-sm text-stone-500">
                    Score: {enrollment.score.toFixed(0)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
