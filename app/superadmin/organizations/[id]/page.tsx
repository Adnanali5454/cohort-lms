"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Building2,
  Users,
  BookOpen,
  GraduationCap,
  Ban,
  CheckCircle,
} from "lucide-react";

interface Organization {
  id: string;
  name: string;
  slug: string;
  status: string;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  customDomain: string | null;
  userCount: number;
  courseCount: number;
  cohortCount: number;
  usersByRole: Record<string, number>;
  featureFlags: {
    aiAssistant: boolean;
    certificates: boolean;
    placements: boolean;
    analytics: boolean;
  } | null;
  recentActivity: {
    id: string;
    action: string;
    description: string;
    user: string;
    createdAt: string;
  }[];
}

export default function OrganizationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [formData, setFormData] = useState({
    name: "",
    logoUrl: "",
    primaryColor: "",
    secondaryColor: "",
    customDomain: "",
  });

  useEffect(() => {
    if (params.id) {
      fetchOrganization();
    }
  }, [params.id]);

  const fetchOrganization = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/superadmin/organizations/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch organization");
      const data = await res.json();
      setOrganization(data);
      setFormData({
        name: data.name || "",
        logoUrl: data.logoUrl || "",
        primaryColor: data.primaryColor || "#1c1917",
        secondaryColor: data.secondaryColor || "#f5f5f4",
        customDomain: data.customDomain || "",
      });
    } catch (err) {
      setError("Failed to load organization");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const res = await fetch(`/api/superadmin/organizations/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error("Failed to update organization");

      setSuccess("Organization updated successfully");
      fetchOrganization();
    } catch (err) {
      setError("Failed to update organization");
    } finally {
      setSaving(false);
    }
  };

  const handleSuspend = async () => {
    if (!confirm("Are you sure you want to suspend this organization?")) return;

    try {
      await fetch(`/api/superadmin/organizations/${params.id}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Suspended by super admin" }),
      });
      fetchOrganization();
    } catch (error) {
      setError("Failed to suspend organization");
    }
  };

  const handleActivate = async () => {
    try {
      await fetch(`/api/superadmin/organizations/${params.id}/activate`, {
        method: "POST",
      });
      fetchOrganization();
    } catch (error) {
      setError("Failed to activate organization");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "suspended":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      case "trial":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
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

  if (!organization) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Organization not found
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
              {organization.name}
            </h1>
            <p className="text-sm text-stone-500">{organization.slug}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${getStatusColor(organization.status)}`}
          >
            {organization.status}
          </span>
          {organization.status === "active" ? (
            <button
              onClick={handleSuspend}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20"
            >
              <Ban className="h-4 w-4" />
              Suspend
            </button>
          ) : (
            <button
              onClick={handleActivate}
              className="flex items-center gap-2 rounded-lg border border-green-200 px-4 py-2 text-sm font-medium text-green-600 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-900/20"
            >
              <CheckCircle className="h-4 w-4" />
              Activate
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-4 text-green-700 dark:bg-green-900/30 dark:text-green-400">
          {success}
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {organization.userCount}
              </p>
              <p className="text-sm text-stone-500">Total Users</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <BookOpen className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {organization.courseCount}
              </p>
              <p className="text-sm text-stone-500">Courses</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <GraduationCap className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {organization.cohortCount}
              </p>
              <p className="text-sm text-stone-500">Cohorts</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="text-sm">
            <p className="font-medium text-stone-900 dark:text-white">
              Users by Role
            </p>
            <div className="mt-2 space-y-1">
              {Object.entries(organization.usersByRole).map(([role, count]) => (
                <div key={role} className="flex justify-between">
                  <span className="text-stone-500 capitalize">{role}</span>
                  <span className="text-stone-900 dark:text-white">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="flex gap-4">
          {["overview", "settings", "activity"].map((tab) => (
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

      {activeTab === "overview" && organization.featureFlags && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Feature Flags
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {Object.entries(organization.featureFlags)
              .filter(([key]) => key !== "id" && key !== "organizationId")
              .map(([key, enabled]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700"
                >
                  <span className="font-medium capitalize text-stone-900 dark:text-white">
                    {key.replace(/([A-Z])/g, " $1").trim()}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      enabled
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
                    }`}
                  >
                    {enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {activeTab === "settings" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Organization Settings
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Organization Name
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
                Logo URL
              </label>
              <input
                type="url"
                value={formData.logoUrl}
                onChange={(e) =>
                  setFormData({ ...formData, logoUrl: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="https://..."
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Primary Color
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.primaryColor}
                    onChange={(e) =>
                      setFormData({ ...formData, primaryColor: e.target.value })
                    }
                    className="h-10 w-10 cursor-pointer rounded border border-stone-200 dark:border-stone-700"
                  />
                  <input
                    type="text"
                    value={formData.primaryColor}
                    onChange={(e) =>
                      setFormData({ ...formData, primaryColor: e.target.value })
                    }
                    className="flex-1 rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Secondary Color
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.secondaryColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        secondaryColor: e.target.value,
                      })
                    }
                    className="h-10 w-10 cursor-pointer rounded border border-stone-200 dark:border-stone-700"
                  />
                  <input
                    type="text"
                    value={formData.secondaryColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        secondaryColor: e.target.value,
                      })
                    }
                    className="flex-1 rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Custom Domain
              </label>
              <input
                type="text"
                value={formData.customDomain}
                onChange={(e) =>
                  setFormData({ ...formData, customDomain: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="learn.example.com"
              />
            </div>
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

      {activeTab === "activity" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Recent Activity
          </h2>

          {organization.recentActivity.length === 0 ? (
            <p className="mt-4 text-center text-stone-500">No recent activity</p>
          ) : (
            <div className="mt-4 space-y-4">
              {organization.recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-4 border-b border-stone-100 pb-4 last:border-0 dark:border-stone-800"
                >
                  <div className="flex-1">
                    <p className="font-medium text-stone-900 dark:text-white">
                      {activity.description}
                    </p>
                    <p className="text-sm text-stone-500">
                      By {activity.user} •{" "}
                      {new Date(activity.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                    {activity.action}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
