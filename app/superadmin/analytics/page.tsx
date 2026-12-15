"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  Users,
  Building2,
  TrendingUp,
  BookOpen,
} from "lucide-react";

interface AnalyticsData {
  period: number;
  trends: {
    userRegistrations: { date: string; count: number }[];
    organizationCreations: { date: string; count: number }[];
    enrollments: { date: string; count: number }[];
  };
  distributions: {
    usersByRole: Record<string, number>;
    organizationsByStatus: Record<string, number>;
    coursesByStatus: Record<string, number>;
    submissionsByStatus: Record<string, number>;
  };
  metrics: {
    overallCompletionRate: number | string;
    totalEnrollments: number;
    completedEnrollments: number;
  };
  topCourses: {
    id: string;
    title: string;
    organization: string;
    cohortCount: number;
  }[];
}

export default function SuperAdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("30");

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/superadmin/analytics?period=${period}`);
      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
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
        <p className="text-stone-500">Failed to load analytics</p>
      </div>
    );
  }

  const totalUsers = Object.values(data.distributions.usersByRole).reduce(
    (a, b) => a + b,
    0
  );
  const totalOrgs = Object.values(data.distributions.organizationsByStatus).reduce(
    (a, b) => a + b,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Platform Analytics
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Platform-wide metrics and insights
          </p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {totalUsers}
              </p>
              <p className="text-sm text-stone-500">Total Users</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <Building2 className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {totalOrgs}
              </p>
              <p className="text-sm text-stone-500">Organizations</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <BookOpen className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {data.metrics.totalEnrollments}
              </p>
              <p className="text-sm text-stone-500">Total Enrollments</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-100 p-2 dark:bg-orange-900/30">
              <TrendingUp className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {data.metrics.overallCompletionRate}%
              </p>
              <p className="text-sm text-stone-500">Completion Rate</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* User Distribution */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Users by Role
          </h2>
          <div className="mt-4 space-y-3">
            {Object.entries(data.distributions.usersByRole).map(
              ([role, count]) => (
                <div key={role} className="flex items-center justify-between">
                  <span className="capitalize text-stone-600 dark:text-stone-400">
                    {role.replace("_", " ")}
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-32 rounded-full bg-stone-100 dark:bg-stone-800">
                      <div
                        className="h-2 rounded-full bg-blue-500"
                        style={{
                          width: `${(count / totalUsers) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="w-12 text-right font-medium text-stone-900 dark:text-white">
                      {count}
                    </span>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Organization Distribution */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Organizations by Status
          </h2>
          <div className="mt-4 space-y-3">
            {Object.entries(data.distributions.organizationsByStatus).map(
              ([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <span className="capitalize text-stone-600 dark:text-stone-400">
                    {status}
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-32 rounded-full bg-stone-100 dark:bg-stone-800">
                      <div
                        className="h-2 rounded-full bg-green-500"
                        style={{
                          width: `${totalOrgs > 0 ? (count / totalOrgs) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="w-12 text-right font-medium text-stone-900 dark:text-white">
                      {count}
                    </span>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Submissions Distribution */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Submissions by Status
          </h2>
          <div className="mt-4 space-y-3">
            {Object.entries(data.distributions.submissionsByStatus).map(
              ([status, count]) => {
                const totalSubmissions = Object.values(
                  data.distributions.submissionsByStatus
                ).reduce((a, b) => a + b, 0);
                return (
                  <div
                    key={status}
                    className="flex items-center justify-between"
                  >
                    <span className="capitalize text-stone-600 dark:text-stone-400">
                      {status}
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-32 rounded-full bg-stone-100 dark:bg-stone-800">
                        <div
                          className="h-2 rounded-full bg-purple-500"
                          style={{
                            width: `${totalSubmissions > 0 ? (count / totalSubmissions) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <span className="w-12 text-right font-medium text-stone-900 dark:text-white">
                        {count}
                      </span>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Top Courses */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Top Courses by Cohorts
          </h2>
          {data.topCourses.length === 0 ? (
            <p className="mt-4 text-center text-stone-500">No courses yet</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.topCourses.map((course, index) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-100 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-stone-900 dark:text-white">
                        {course.title}
                      </p>
                      <p className="text-xs text-stone-500">
                        {course.organization}
                      </p>
                    </div>
                  </div>
                  <span className="font-medium text-stone-900 dark:text-white">
                    {course.cohortCount} cohorts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Growth Trends */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
          Growth Trends (Last {data.period} days)
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          <div>
            <p className="text-sm text-stone-500">New Users</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">
              {data.trends.userRegistrations.reduce((sum, d) => sum + d.count, 0)}
            </p>
          </div>
          <div>
            <p className="text-sm text-stone-500">New Organizations</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">
              {data.trends.organizationCreations.reduce(
                (sum, d) => sum + d.count,
                0
              )}
            </p>
          </div>
          <div>
            <p className="text-sm text-stone-500">New Enrollments</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white">
              {data.trends.enrollments.reduce((sum, d) => sum + d.count, 0)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
