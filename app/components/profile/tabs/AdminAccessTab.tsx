"use client";

import { useState, useEffect } from "react";
import {
  Shield,
  Users,
  BookOpen,
  GraduationCap,
  Activity,
  Loader2,
  Clock,
  AlertCircle,
} from "lucide-react";

interface AdminData {
  accessScope: {
    role: "admin";
    organizationId: string;
    organizationName: string;
    permissions: string[];
  };
  recentActions: Array<{
    id: string;
    action: string;
    entityType: string;
    description: string;
    createdAt: string;
  }>;
  orgStats: {
    totalUsers: number;
    totalCourses: number;
    totalCohorts: number;
    totalLearners: number;
    totalMentors: number;
  };
}

const PERMISSION_LABELS: Record<string, { label: string; description: string }> = {
  manage_users: {
    label: "Manage Users",
    description: "Create, edit, and deactivate user accounts",
  },
  manage_courses: {
    label: "Manage Courses",
    description: "Create and configure courses and modules",
  },
  manage_cohorts: {
    label: "Manage Cohorts",
    description: "Create cohorts and assign mentors/learners",
  },
  view_reports: {
    label: "View Reports",
    description: "Access analytics and reporting dashboards",
  },
  manage_settings: {
    label: "Manage Settings",
    description: "Configure organization settings and features",
  },
  manage_announcements: {
    label: "Manage Announcements",
    description: "Create and publish announcements",
  },
};

export default function AdminAccessTab() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/profile/admin");
      if (!res.ok) throw new Error("Failed to fetch admin data");
      const { data } = await res.json();
      setData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const formatActionType = (action: string) => {
    return action
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-900/20">
        <p className="text-red-600 dark:text-red-400">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const { accessScope, recentActions, orgStats } = data;

  return (
    <div className="space-y-6">
      {/* Access Scope */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="h-5 w-5 text-stone-500" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Access Scope
          </h3>
        </div>

        <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 mb-4">
          <p className="font-medium text-blue-800 dark:text-blue-200">
            Organization Administrator
          </p>
          <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
            Full administrative access to {accessScope.organizationName}
          </p>
        </div>

        <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 mb-3">
          Permissions
        </h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {accessScope.permissions.map((permission) => {
            const permInfo = PERMISSION_LABELS[permission] || {
              label: permission,
              description: "",
            };
            return (
              <div
                key={permission}
                className="flex items-start gap-3 p-3 rounded-lg bg-stone-50 dark:bg-stone-800"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-stone-900 dark:text-white text-sm">
                    {permInfo.label}
                  </p>
                  <p className="text-xs text-stone-500">{permInfo.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Organization Stats */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Organization Overview
        </h3>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Users}
            label="Total Users"
            value={orgStats.totalUsers}
            color="blue"
          />
          <StatCard
            icon={BookOpen}
            label="Courses"
            value={orgStats.totalCourses}
            color="green"
          />
          <StatCard
            icon={GraduationCap}
            label="Cohorts"
            value={orgStats.totalCohorts}
            color="amber"
          />
          <StatCard
            icon={Users}
            label="Learners"
            value={orgStats.totalLearners}
            color="purple"
          />
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-5 w-5 text-stone-500" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Recent Activity
          </h3>
        </div>

        {recentActions.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-stone-500">
            <AlertCircle className="h-5 w-5 mr-2" />
            <span>No recent activity recorded</span>
          </div>
        ) : (
          <div className="space-y-3">
            {recentActions.map((action) => (
              <div
                key={action.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-stone-50 dark:bg-stone-800"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-200 text-stone-600 dark:bg-stone-700 dark:text-stone-400 flex-shrink-0">
                  <Activity className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-900 dark:text-white">
                    {action.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-stone-500">
                    <span className="px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-700">
                      {formatActionType(action.action)}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-700">
                      {action.entityType}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {getRelativeTime(action.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: "blue" | "green" | "amber" | "purple";
}) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    purple: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
  };

  return (
    <div className="flex items-center gap-3 p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
      <div className={`rounded-lg p-2 ${colorClasses[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
        <p className="text-xl font-semibold text-stone-900 dark:text-white">
          {value}
        </p>
      </div>
    </div>
  );
}
