"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  BookOpen,
  GraduationCap,
  Activity,
  Loader2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  ExternalLink,
} from "lucide-react";

interface PlatformData {
  platformMetrics: {
    totalOrganizations: number;
    totalUsers: number;
    totalCourses: number;
    totalCohorts: number;
    totalLearners: number;
    totalMentors: number;
    totalAdmins: number;
  };
  systemHealth: {
    status: "healthy" | "degraded" | "down";
    lastChecked: string;
  };
  recentAuditLogs: Array<{
    id: string;
    userId: string | null;
    userName: string | null;
    organizationId: string | null;
    organizationName: string | null;
    action: string;
    entityType: string;
    description: string;
    createdAt: string;
  }>;
}

export default function SuperAdminPlatformTab() {
  const [data, setData] = useState<PlatformData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/profile/superadmin");
      if (!res.ok) throw new Error("Failed to fetch platform data");
      const { data } = await res.json();
      setData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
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

  const getHealthStatus = (status: string) => {
    switch (status) {
      case "healthy":
        return {
          icon: CheckCircle,
          color: "text-green-600 dark:text-green-400",
          bg: "bg-green-100 dark:bg-green-900/30",
          label: "All Systems Operational",
        };
      case "degraded":
        return {
          icon: AlertTriangle,
          color: "text-amber-600 dark:text-amber-400",
          bg: "bg-amber-100 dark:bg-amber-900/30",
          label: "Degraded Performance",
        };
      case "down":
        return {
          icon: XCircle,
          color: "text-red-600 dark:text-red-400",
          bg: "bg-red-100 dark:bg-red-900/30",
          label: "System Down",
        };
      default:
        return {
          icon: Activity,
          color: "text-stone-600 dark:text-stone-400",
          bg: "bg-stone-100 dark:bg-stone-900/30",
          label: "Unknown Status",
        };
    }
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

  const { platformMetrics, systemHealth, recentAuditLogs } = data;
  const healthInfo = getHealthStatus(systemHealth.status);

  return (
    <div className="space-y-6">
      {/* System Health */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          System Health
        </h3>

        <div className={`flex items-center gap-4 p-4 rounded-lg ${healthInfo.bg}`}>
          <healthInfo.icon className={`h-8 w-8 ${healthInfo.color}`} />
          <div>
            <p className={`font-semibold ${healthInfo.color}`}>{healthInfo.label}</p>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Last checked: {new Date(systemHealth.lastChecked).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Platform Metrics */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Platform Metrics
        </h3>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Building2}
            label="Organizations"
            value={platformMetrics.totalOrganizations}
            color="purple"
          />
          <StatCard
            icon={Users}
            label="Total Users"
            value={platformMetrics.totalUsers}
            color="blue"
          />
          <StatCard
            icon={BookOpen}
            label="Courses"
            value={platformMetrics.totalCourses}
            color="green"
          />
          <StatCard
            icon={GraduationCap}
            label="Cohorts"
            value={platformMetrics.totalCohorts}
            color="amber"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3 mt-4">
          <div className="flex items-center gap-3 p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-stone-500 dark:text-stone-400">Learners</p>
              <p className="text-xl font-semibold text-stone-900 dark:text-white">
                {platformMetrics.totalLearners}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-stone-500 dark:text-stone-400">Mentors</p>
              <p className="text-xl font-semibold text-stone-900 dark:text-white">
                {platformMetrics.totalMentors}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-stone-500 dark:text-stone-400">Admins</p>
              <p className="text-xl font-semibold text-stone-900 dark:text-white">
                {platformMetrics.totalAdmins}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Quick Actions
        </h3>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/superadmin/organizations"
            className="flex items-center gap-3 p-4 rounded-lg border border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800 transition-colors"
          >
            <Building2 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            <span className="font-medium text-stone-900 dark:text-white">
              Manage Organizations
            </span>
            <ExternalLink className="h-4 w-4 text-stone-400 ml-auto" />
          </Link>

          <Link
            href="/superadmin/users"
            className="flex items-center gap-3 p-4 rounded-lg border border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800 transition-colors"
          >
            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span className="font-medium text-stone-900 dark:text-white">
              Manage Users
            </span>
            <ExternalLink className="h-4 w-4 text-stone-400 ml-auto" />
          </Link>

          <Link
            href="/superadmin/settings"
            className="flex items-center gap-3 p-4 rounded-lg border border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800 transition-colors"
          >
            <Activity className="h-5 w-5 text-green-600 dark:text-green-400" />
            <span className="font-medium text-stone-900 dark:text-white">
              Platform Settings
            </span>
            <ExternalLink className="h-4 w-4 text-stone-400 ml-auto" />
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Recent Platform Activity
          </h3>
          <a
            href="/superadmin/audit"
            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1"
          >
            View All
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {recentAuditLogs.length === 0 ? (
          <div className="text-center py-8 text-stone-500">
            No recent activity
          </div>
        ) : (
          <div className="space-y-3">
            {recentAuditLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-stone-50 dark:bg-stone-800"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-200 text-stone-600 dark:bg-stone-700 dark:text-stone-400 flex-shrink-0">
                  <Activity className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-900 dark:text-white">
                    {log.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-stone-500">
                    {log.userName && (
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                        {log.userName}
                      </span>
                    )}
                    {log.organizationName && (
                      <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                        {log.organizationName}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {getRelativeTime(log.createdAt)}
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
