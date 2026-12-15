"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Shield,
  AlertTriangle,
  Users,
  Activity,
  Lock,
  Eye,
} from "lucide-react";

interface SecurityData {
  securityScore: number;
  loginActivity: {
    loginsToday: number;
    loginsThisWeek: number;
    failedLoginsToday: number;
    suspiciousIPs: number;
  };
  recentEvents: {
    id: string;
    action: string;
    description: string;
    user: string;
    userEmail?: string;
    organization: string;
    ipAddress: string | null;
    createdAt: string;
  }[];
  privilegedUsers: {
    id: string;
    name: string;
    email: string;
    role: string;
    lastLogin: string | null;
    organization: string;
  }[];
  stats: {
    totalPrivilegedUsers: number;
    inactiveAdminAccounts: number;
  };
  alerts: {
    level: string;
    message: string;
    action?: string;
  }[];
}

export default function SuperAdminSecurityPage() {
  const [data, setData] = useState<SecurityData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSecurity();
  }, []);

  const fetchSecurity = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/superadmin/security");
      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error("Failed to fetch security data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getAlertColor = (level: string) => {
    switch (level) {
      case "critical":
        return "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400";
      case "warning":
        return "bg-yellow-50 border-yellow-200 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-400";
      default:
        return "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400";
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "super_admin":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      case "admin":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-stone-500">Failed to load security data</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Security Dashboard
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          Monitor platform security and access
        </p>
      </div>

      {/* Alerts */}
      {data.alerts.length > 0 && (
        <div className="space-y-2">
          {data.alerts.map((alert, index) => (
            <div
              key={index}
              className={`flex items-center justify-between rounded-lg border p-4 ${getAlertColor(alert.level)}`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5" />
                <span>{alert.message}</span>
              </div>
              {alert.action && (
                <span className="text-sm font-medium">{alert.action}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Security Score & Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-center">
            <div className="relative h-24 w-24">
              <svg className="h-24 w-24 -rotate-90 transform">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className="text-stone-200 dark:text-stone-700"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${(data.securityScore / 100) * 251} 251`}
                  className={getScoreColor(data.securityScore)}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span
                  className={`text-2xl font-bold ${getScoreColor(data.securityScore)}`}
                >
                  {data.securityScore}
                </span>
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-sm text-stone-500">
            Security Score
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <Activity className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {data.loginActivity.loginsToday}
              </p>
              <p className="text-sm text-stone-500">Logins Today</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <Lock className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {data.loginActivity.failedLoginsToday}
              </p>
              <p className="text-sm text-stone-500">Failed Logins</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {data.stats.totalPrivilegedUsers}
              </p>
              <p className="text-sm text-stone-500">Privileged Users</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-yellow-100 p-2 dark:bg-yellow-900/30">
              <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {data.stats.inactiveAdminAccounts}
              </p>
              <p className="text-sm text-stone-500">Inactive Admins</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Security Events */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Recent Security Events
            </h2>
            <Link
              href="/superadmin/logs"
              className="text-sm text-blue-600 hover:underline"
            >
              View all
            </Link>
          </div>

          {data.recentEvents.length === 0 ? (
            <p className="mt-4 text-center text-stone-500">No recent events</p>
          ) : (
            <div className="mt-4 space-y-3 max-h-96 overflow-y-auto">
              {data.recentEvents.slice(0, 10).map((event) => (
                <div
                  key={event.id}
                  className="flex items-start justify-between border-b border-stone-100 pb-3 last:border-0 dark:border-stone-800"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-stone-900 dark:text-white">
                      {event.description}
                    </p>
                    <p className="text-xs text-stone-500">
                      {event.user} • {event.organization}
                    </p>
                    <p className="text-xs text-stone-400">
                      {new Date(event.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                    {event.action}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Privileged Users */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Privileged Users
          </h2>

          {data.privilegedUsers.length === 0 ? (
            <p className="mt-4 text-center text-stone-500">
              No privileged users
            </p>
          ) : (
            <div className="mt-4 space-y-3 max-h-96 overflow-y-auto">
              {data.privilegedUsers.map((user) => (
                <Link
                  key={user.id}
                  href={`/superadmin/users/${user.id}`}
                  className="flex items-center justify-between rounded-lg border border-stone-100 p-3 hover:bg-stone-50 dark:border-stone-800 dark:hover:bg-stone-800"
                >
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-xs text-stone-500">{user.email}</p>
                    <p className="text-xs text-stone-400">{user.organization}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${getRoleBadgeColor(user.role)}`}
                    >
                      {user.role.replace("_", " ")}
                    </span>
                    <p className="mt-1 text-xs text-stone-500">
                      {user.lastLogin
                        ? `Last login: ${new Date(user.lastLogin).toLocaleDateString()}`
                        : "Never logged in"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
