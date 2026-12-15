"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  ComposedChart,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  Users,
  BookOpen,
  GraduationCap,
  Award,
} from "lucide-react";
import type { Cohort, Reports } from "./types";

interface PlatformAnalyticsChartsProps {
  cohorts: Cohort[];
  reports: import("./types").Reports;
}

export function PlatformAnalyticsCharts({
  cohorts,
  reports: rawReports,
}: PlatformAnalyticsChartsProps) {
  // Calculate cohort performance tiers
  const getCohortTier = (cohort: Cohort) => {
    const attendance = cohort.averageAttendance ?? 0;
    const score = (cohort.averageProgress + attendance) / 2;
    if (score >= 80) return "Excellent";
    if (score >= 65) return "Good";
    if (score >= 50) return "Fair";
    return "Needs Attention";
  };

  // Performance distribution
  const performanceTiers = cohorts.reduce(
    (acc, cohort) => {
      const tier = getCohortTier(cohort);
      acc[tier] = (acc[tier] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const tierData = [
    { name: "Excellent", value: performanceTiers["Excellent"] || 0, color: "#10b981" },
    { name: "Good", value: performanceTiers["Good"] || 0, color: "#3b82f6" },
    { name: "Fair", value: performanceTiers["Fair"] || 0, color: "#f59e0b" },
    { name: "Needs Attention", value: performanceTiers["Needs Attention"] || 0, color: "#ef4444" },
  ];

  // Top and bottom performing cohorts
  const sortedCohorts = [...cohorts].sort(
    (a, b) => {
      const scoreA = (a.averageProgress + (a.averageAttendance ?? 0)) / 2;
      const scoreB = (b.averageProgress + (b.averageAttendance ?? 0)) / 2;
      return scoreB - scoreA;
    }
  );

  const topCohorts = sortedCohorts.slice(0, 5).map((c) => ({
    name: c.name.length > 20 ? c.name.substring(0, 20) + "..." : c.name,
    fullName: c.name,
    score: Math.round((c.averageProgress + (c.averageAttendance ?? 0)) / 2),
    progress: c.averageProgress,
    attendance: c.averageAttendance ?? 0,
    learners: c.learnerCount,
  }));

  const bottomCohorts = sortedCohorts.slice(-5).reverse().map((c) => ({
    name: c.name.length > 20 ? c.name.substring(0, 20) + "..." : c.name,
    fullName: c.name,
    score: Math.round((c.averageProgress + (c.averageAttendance ?? 0)) / 2),
    progress: c.averageProgress,
    attendance: c.averageAttendance ?? 0,
    learners: c.learnerCount,
  }));

  // Cohort status distribution
  const statusData = cohorts.reduce(
    (acc, cohort) => {
      acc[cohort.status] = (acc[cohort.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const statusChartData = [
    { name: "Active", value: statusData.active || 0, color: "#10b981" },
    { name: "Upcoming", value: statusData.upcoming || 0, color: "#3b82f6" },
    { name: "Completed", value: statusData.completed || 0, color: "#8b5cf6" },
    { name: "Archived", value: statusData.archived || 0, color: "#6b7280" },
  ].filter((d) => d.value > 0);

  // Course distribution
  const courseDistribution = cohorts.reduce((acc, cohort) => {
    const courseTitle = cohort.courseName;
    if (!acc[courseTitle]) {
      acc[courseTitle] = { course: courseTitle, cohorts: 0, learners: 0 };
    }
    acc[courseTitle].cohorts++;
    acc[courseTitle].learners += cohort.learnerCount;
    return acc;
  }, {} as Record<string, { course: string; cohorts: number; learners: number }>);

  const courseData = Object.values(courseDistribution)
    .sort((a, b) => b.learners - a.learners)
    .slice(0, 6);

  // Platform health metrics
  const platformHealth = [
    {
      metric: "Learner Engagement",
      value: rawReports.completionMetrics.averageCompletionRate || 0,
      target: 75,
    },
    {
      metric: "Completion Rate",
      value: rawReports.completionMetrics.averageCompletionRate || 0,
      target: 70,
    },
    {
      metric: "Satisfaction",
      value: rawReports.completionMetrics.averageCsat || 0,
      target: 80,
    },
    {
      metric: "Placement Rate",
      value: rawReports.overview.totalPlacements > 0
        ? Math.round((rawReports.overview.totalPlacements / Math.max(1, rawReports.overview.totalLearners)) * 100)
        : 0,
      target: 65,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Key Metrics Cards - Bubblicious Style */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Learners - Vibrant Blue Gradient */}
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 p-6 shadow-lg transition-all hover:scale-105 hover:shadow-xl">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-100">Total Learners</p>
              <p className="mt-2 text-4xl font-extrabold text-white">
                {rawReports.overview.totalLearners}
              </p>
              <p className="mt-2 flex items-center text-sm font-medium text-blue-100">
                <span className="mr-1 inline-block h-2 w-2 rounded-full bg-green-400 animate-pulse"></span>
                {rawReports.overview.totalLearners} active
              </p>
            </div>
            <div className="rounded-2xl bg-white/20 p-4 backdrop-blur-sm">
              <Users className="h-8 w-8 text-white drop-shadow-lg" />
            </div>
          </div>
        </div>

        {/* Active Cohorts - Vibrant Green Gradient */}
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-green-600 to-teal-600 p-6 shadow-lg transition-all hover:scale-105 hover:shadow-xl">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-emerald-100">Active Cohorts</p>
              <p className="mt-2 text-4xl font-extrabold text-white">
                {rawReports.overview.activeCohorts}
              </p>
              <p className="mt-2 text-sm font-medium text-emerald-100">
                {cohorts.length} total cohorts
              </p>
            </div>
            <div className="rounded-2xl bg-white/20 p-4 backdrop-blur-sm">
              <GraduationCap className="h-8 w-8 text-white drop-shadow-lg" />
            </div>
          </div>
        </div>

        {/* Avg Progress - Vibrant Purple Gradient */}
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-500 via-violet-600 to-fuchsia-600 p-6 shadow-lg transition-all hover:scale-105 hover:shadow-xl">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-100">Avg Progress</p>
              <p className="mt-2 text-4xl font-extrabold text-white">
                {rawReports.completionMetrics.averageCompletionRate}%
              </p>
              <p className="mt-2 flex items-center text-sm font-medium text-purple-100">
                <TrendingUp className="mr-1 h-4 w-4" />
                On track
              </p>
            </div>
            <div className="rounded-2xl bg-white/20 p-4 backdrop-blur-sm">
              <BookOpen className="h-8 w-8 text-white drop-shadow-lg" />
            </div>
          </div>
        </div>

        {/* Placement Rate - Vibrant Orange/Pink Gradient */}
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-pink-500 to-rose-600 p-6 shadow-lg transition-all hover:scale-105 hover:shadow-xl">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-100">Placement Rate</p>
              <p className="mt-2 text-4xl font-extrabold text-white">
                {rawReports.overview.totalPlacements > 0 
                  ? Math.round((rawReports.overview.totalPlacements / Math.max(1, rawReports.overview.totalLearners)) * 100) 
                  : 0}%
              </p>
              <p className="mt-2 text-sm font-medium text-orange-100">
                Success metric
              </p>
            </div>
            <div className="rounded-2xl bg-white/20 p-4 backdrop-blur-sm">
              <Award className="h-8 w-8 text-white drop-shadow-lg" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Performing Cohorts */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50 p-6 shadow-lg transition-all hover:shadow-xl dark:border-emerald-900/50 dark:from-stone-900 dark:to-emerald-950/30">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
              Top 5 Performing Cohorts
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topCohorts} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" stroke="#6b7280" fontSize={12} domain={[0, 100]} />
              <YAxis dataKey="name" type="category" stroke="#6b7280" fontSize={11} width={80} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
                formatter={(value: any, name: any) => [
                  `${value}${name === "learners" ? "" : "%"}`,
                  String(name).charAt(0).toUpperCase() + String(name).slice(1),
                ]}
              />
              <Bar dataKey="score" fill="url(#emeraldGradient)" radius={[0, 8, 8, 0]} />
              <defs>
                <linearGradient id="emeraldGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Bottom Performing Cohorts - Needs Attention */}
        <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-white to-rose-50 p-6 shadow-lg transition-all hover:shadow-xl dark:border-rose-900/50 dark:from-stone-900 dark:to-rose-950/30">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-bold text-rose-700 dark:text-rose-400">
              <AlertCircle className="h-6 w-6" />
              Cohorts Needing Attention
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={bottomCohorts} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" stroke="#6b7280" fontSize={12} domain={[0, 100]} />
              <YAxis dataKey="name" type="category" stroke="#6b7280" fontSize={11} width={80} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
                formatter={(value: any) => [`${value}%`, "Score"]}
              />
              <Bar dataKey="score" fill="url(#roseGradient)" radius={[0, 8, 8, 0]} />
              <defs>
                <linearGradient id="roseGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Performance Distribution Pie */}
        <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-white to-violet-50 p-6 shadow-lg transition-all hover:shadow-xl dark:border-violet-900/50 dark:from-stone-900 dark:to-violet-950/30">
          <h3 className="mb-4 text-lg font-bold text-violet-700 dark:text-violet-400">
            Cohort Performance Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={tierData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${percent ? (percent * 100).toFixed(0) : 0}%`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {tierData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {tierData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-stone-600 dark:text-stone-400">
                  {entry.name}: {entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Cohort Status Distribution */}
        <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-white to-sky-50 p-6 shadow-lg transition-all hover:shadow-xl dark:border-sky-900/50 dark:from-stone-900 dark:to-sky-950/30">
          <h3 className="mb-4 text-lg font-bold text-sky-700 dark:text-sky-400">
            Cohort Status Overview
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusChartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                fill="#8884d8"
                paddingAngle={5}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
              >
                {statusChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Course Distribution */}
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-white to-amber-50 p-6 shadow-lg transition-all hover:shadow-xl dark:border-amber-900/50 dark:from-stone-900 dark:to-amber-950/30">
          <h3 className="mb-4 text-lg font-bold text-amber-700 dark:text-amber-400">
            Learners by Course
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={courseData} margin={{ bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="course" stroke="#6b7280" fontSize={11} angle={-45} textAnchor="end" height={80} interval={0} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Bar dataKey="cohorts" fill="url(#purpleGradient)" name="Cohorts" radius={[8, 8, 0, 0]} />
              <Bar dataKey="learners" fill="url(#blueGradient)" name="Learners" radius={[8, 8, 0, 0]} />
              <defs>
                <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#7c3aed" />
                </linearGradient>
                <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60a5fa" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Platform Health Metrics */}
        <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-white to-cyan-50 p-6 shadow-lg transition-all hover:shadow-xl dark:border-cyan-900/50 dark:from-stone-900 dark:to-cyan-950/30">
          <h3 className="mb-4 text-lg font-bold text-cyan-700 dark:text-cyan-400">
            Platform Health vs Targets
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={platformHealth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="metric" stroke="#6b7280" fontSize={11} angle={-20} textAnchor="end" height={80} />
              <YAxis stroke="#6b7280" fontSize={12} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
                formatter={(value: any) => [`${value}%`]}
              />
              <Legend />
              <Bar dataKey="value" fill="url(#cyanGradient)" name="Current" radius={[8, 8, 0, 0]} />
              <Line type="monotone" dataKey="target" stroke="#10b981" strokeWidth={3} name="Target" dot={{ fill: "#10b981", r: 5 }} />
              <defs>
                <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#0891b2" />
                </linearGradient>
              </defs>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
