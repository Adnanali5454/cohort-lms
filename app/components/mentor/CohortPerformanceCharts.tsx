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
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle2 } from "lucide-react";

interface CohortSummary {
  id: string;
  name: string;
  courseName: string;
  learnerCount: number;
  averageProgress: number;
  averageAttendance: number;
  averageScore?: number;
  status: "upcoming" | "active" | "completed" | "archived";
  pendingSubmissions: number;
}

interface CohortPerformanceChartsProps {
  cohorts: CohortSummary[];
}

export function CohortPerformanceCharts({
  cohorts,
}: CohortPerformanceChartsProps) {
  // Filter only active and upcoming cohorts for comparison
  const activeCohorts = cohorts.filter(
    (c) => c.status === "active" || c.status === "upcoming"
  );

  // Prepare data for comparison bar chart
  const comparisonData = activeCohorts.map((cohort) => ({
    name: cohort.name.length > 15 ? cohort.name.substring(0, 15) + "..." : cohort.name,
    fullName: cohort.name,
    Progress: cohort.averageProgress,
    Attendance: cohort.averageAttendance,
    Score: cohort.averageScore || 0,
    Learners: cohort.learnerCount,
  }));

  // Calculate performance health for each cohort
  const getPerformanceHealth = (cohort: CohortSummary) => {
    const avgMetric = (cohort.averageProgress + cohort.averageAttendance + (cohort.averageScore || 0)) / 3;
    if (avgMetric >= 80) return { label: "Excellent", color: "text-green-600", bgColor: "bg-green-100 dark:bg-green-900/30", icon: CheckCircle2 };
    if (avgMetric >= 65) return { label: "Good", color: "text-blue-600", bgColor: "bg-blue-100 dark:bg-blue-900/30", icon: TrendingUp };
    if (avgMetric >= 50) return { label: "Fair", color: "text-yellow-600", bgColor: "bg-yellow-100 dark:bg-yellow-900/30", icon: AlertCircle };
    return { label: "Needs Attention", color: "text-red-600", bgColor: "bg-red-100 dark:bg-red-900/30", icon: TrendingDown };
  };

  // Performance distribution data
  const performanceDistribution = activeCohorts.reduce(
    (acc, cohort) => {
      const health = getPerformanceHealth(cohort);
      if (health.label === "Excellent") acc.excellent++;
      else if (health.label === "Good") acc.good++;
      else if (health.label === "Fair") acc.fair++;
      else acc.needsAttention++;
      return acc;
    },
    { excellent: 0, good: 0, fair: 0, needsAttention: 0 }
  );

  const pieData = [
    { name: "Excellent", value: performanceDistribution.excellent, color: "#10b981" },
    { name: "Good", value: performanceDistribution.good, color: "#3b82f6" },
    { name: "Fair", value: performanceDistribution.fair, color: "#f59e0b" },
    { name: "Needs Attention", value: performanceDistribution.needsAttention, color: "#ef4444" },
  ].filter((d) => d.value > 0);

  // Radar chart data for top 3 cohorts
  const radarData = activeCohorts
    .sort((a, b) => b.averageProgress - a.averageProgress)
    .slice(0, 3)
    .map((cohort) => ({
      cohort: cohort.name.length > 12 ? cohort.name.substring(0, 12) + "..." : cohort.name,
      Progress: cohort.averageProgress,
      Attendance: cohort.averageAttendance,
      Engagement: cohort.averageScore || 70,
      Completion: Math.min(100, cohort.averageProgress + 10),
    }));

  if (activeCohorts.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-8 text-center dark:border-stone-800 dark:bg-stone-900">
        <p className="text-stone-500 dark:text-stone-400">
          No active cohorts to display performance metrics
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Performance Overview Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {activeCohorts.map((cohort) => {
          const health = getPerformanceHealth(cohort);
          const Icon = health.icon;
          return (
            <div
              key={cohort.id}
              className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="mb-2 flex items-start justify-between">
                <h4 className="text-sm font-medium text-stone-900 dark:text-stone-100">
                  {cohort.name}
                </h4>
                <Icon className={`h-4 w-4 ${health.color}`} />
              </div>
              <div className={`mb-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${health.color} ${health.bgColor}`}>
                {health.label}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-stone-500">Progress</p>
                  <p className="font-semibold text-stone-900 dark:text-stone-100">
                    {cohort.averageProgress}%
                  </p>
                </div>
                <div>
                  <p className="text-stone-500">Attend.</p>
                  <p className="font-semibold text-stone-900 dark:text-stone-100">
                    {cohort.averageAttendance}%
                  </p>
                </div>
                <div>
                  <p className="text-stone-500">Learners</p>
                  <p className="font-semibold text-stone-900 dark:text-stone-100">
                    {cohort.learnerCount}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cohort Comparison Bar Chart */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            Cohort Performance Comparison
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
                labelFormatter={(label) => {
                  const item = comparisonData.find((d) => d.name === label);
                  return item?.fullName || label;
                }}
              />
              <Legend />
              <Bar dataKey="Progress" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Attendance" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Performance Distribution Pie Chart */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            Overall Performance Health
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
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
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {pieData.map((entry) => (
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

        {/* Learner Enrollment Trend */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            Learner Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={comparisonData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" stroke="#6b7280" fontSize={12} />
              <YAxis dataKey="name" type="category" stroke="#6b7280" fontSize={12} width={100} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Bar dataKey="Learners" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Performers Radar Chart */}
        {radarData.length > 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
              Top 3 Cohorts - Multi-Metric View
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData[0] ? [{
                metric: 'Progress',
                ...radarData.reduce((acc, cohort, idx) => ({
                  ...acc,
                  [`Cohort ${idx + 1}`]: cohort.Progress
                }), {})
              }, {
                metric: 'Attendance',
                ...radarData.reduce((acc, cohort, idx) => ({
                  ...acc,
                  [`Cohort ${idx + 1}`]: cohort.Attendance
                }), {})
              }, {
                metric: 'Engagement',
                ...radarData.reduce((acc, cohort, idx) => ({
                  ...acc,
                  [`Cohort ${idx + 1}`]: cohort.Engagement
                }), {})
              }, {
                metric: 'Completion',
                ...radarData.reduce((acc, cohort, idx) => ({
                  ...acc,
                  [`Cohort ${idx + 1}`]: cohort.Completion
                }), {})
              }] : []}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="metric" stroke="#6b7280" fontSize={12} />
                <PolarRadiusAxis stroke="#6b7280" fontSize={10} />
                {radarData.map((_, idx) => (
                  <Radar
                    key={idx}
                    name={radarData[idx].cohort}
                    dataKey={`Cohort ${idx + 1}`}
                    stroke={["#3b82f6", "#10b981", "#f59e0b"][idx]}
                    fill={["#3b82f6", "#10b981", "#f59e0b"][idx]}
                    fillOpacity={0.3}
                  />
                ))}
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
