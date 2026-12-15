"use client";

import { useState, useEffect } from "react";
import {
  Users,
  TrendingUp,
  Target,
  AlertTriangle,
  Award,
  Calendar,
  FileText,
  CheckCircle,
  BarChart3,
  Filter,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface StudentPerformance {
  learnerId: string;
  learnerName: string;
  learnerEmail: string;
  avatarUrl: string | null;
  enrolledAt: string;
  status: string;
  courseProgress: {
    progress: number;
    score: number;
    completedAt: string | null;
  };
  assignmentMetrics: {
    total: number;
    submitted: number;
    graded: number;
    pending: number;
    missing: number;
    submissionRate: number;
    onTimeRate: number;
    avgScore: number;
  };
  attendanceMetrics: {
    total: number;
    present: number;
    late: number;
    absent: number;
    attendanceRate: number;
  };
  assessmentMetrics: {
    total: number;
    attempted: number;
    passed: number;
    avgScore: number;
  };
  efficiencyScore: number;
  performanceTier: "excellent" | "good" | "average" | "at_risk";
}

interface BatchAnalytics {
  cohort: {
    id: string;
    name: string;
    courseName: string;
    status: string;
    startDate: string;
    endDate: string;
  };
  summary: {
    learnerCount: number;
    avgProgress: number;
    avgScore: number;
    avgEfficiency: number;
    attendanceRate: number;
    submissionRate: number;
    performanceDistribution: {
      excellent: number;
      good: number;
      average: number;
      at_risk: number;
    };
  };
  students: StudentPerformance[];
  topPerformers: StudentPerformance[];
  needsAttention: StudentPerformance[];
}

interface AnalyticsData {
  overallStats: {
    totalCohorts: number;
    activeCohorts: number;
    totalLearners: number;
    uniqueLearners: number;
    avgProgress: number;
    avgScore: number;
    overallPerformanceDistribution: {
      excellent: number;
      good: number;
      average: number;
      at_risk: number;
    };
  };
  batchAnalytics: BatchAnalytics[];
}

export default function MentorAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCohort, setSelectedCohort] = useState<string>("all");
  const [expandedBatch, setExpandedBatch] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"efficiency" | "progress" | "attendance">(
    "efficiency"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    fetchAnalytics();
  }, [selectedCohort]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCohort !== "all") params.set("cohortId", selectedCohort);

      const res = await fetch(`/api/mentor/analytics?${params}`);
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "excellent":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "good":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "average":
        return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "at_risk":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400";
    }
  };

  const getTierLabel = (tier: string) => {
    switch (tier) {
      case "excellent":
        return "Excellent";
      case "good":
        return "Good";
      case "average":
        return "Average";
      case "at_risk":
        return "At Risk";
      default:
        return tier;
    }
  };

  const getEfficiencyColor = (score: number) => {
    if (score >= 85) return "text-green-600 dark:text-green-400";
    if (score >= 70) return "text-blue-600 dark:text-blue-400";
    if (score >= 50) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  const sortStudents = (students: StudentPerformance[]) => {
    return [...students].sort((a, b) => {
      let valueA: number, valueB: number;
      switch (sortBy) {
        case "efficiency":
          valueA = a.efficiencyScore;
          valueB = b.efficiencyScore;
          break;
        case "progress":
          valueA = a.courseProgress.progress;
          valueB = b.courseProgress.progress;
          break;
        case "attendance":
          valueA = a.attendanceMetrics.attendanceRate;
          valueB = b.attendanceMetrics.attendanceRate;
          break;
        default:
          valueA = a.efficiencyScore;
          valueB = b.efficiencyScore;
      }
      return sortOrder === "desc" ? valueB - valueA : valueA - valueB;
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
        <BarChart3 className="mx-auto h-12 w-12 text-stone-400" />
        <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
          No analytics data
        </h3>
        <p className="mt-2 text-stone-500">
          Start managing cohorts to see student performance analytics.
        </p>
      </div>
    );
  }

  const { overallStats, batchAnalytics } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Student Performance Analytics
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          Track and analyze student efficiency across your cohorts
        </p>
      </div>

      {/* Overall Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total Learners"
          value={overallStats.totalLearners}
          subtext={`${overallStats.activeCohorts} active cohorts`}
          color="blue"
        />
        <StatCard
          icon={TrendingUp}
          label="Avg Progress"
          value={`${overallStats.avgProgress}%`}
          subtext={`Avg score: ${overallStats.avgScore}%`}
          color="green"
        />
        <StatCard
          icon={Award}
          label="Top Performers"
          value={overallStats.overallPerformanceDistribution.excellent}
          subtext={`${overallStats.overallPerformanceDistribution.good} good performers`}
          color="amber"
        />
        <StatCard
          icon={AlertTriangle}
          label="Needs Attention"
          value={overallStats.overallPerformanceDistribution.at_risk}
          subtext="Students at risk"
          color="red"
        />
      </div>

      {/* Performance Distribution */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-white">
          Overall Performance Distribution
        </h3>
        <div className="flex h-8 overflow-hidden rounded-lg">
          {overallStats.totalLearners > 0 && (
            <>
              <div
                className="flex items-center justify-center bg-green-500 text-xs font-medium text-white"
                style={{
                  width: `${(overallStats.overallPerformanceDistribution.excellent / overallStats.totalLearners) * 100}%`,
                }}
              >
                {overallStats.overallPerformanceDistribution.excellent > 0 &&
                  overallStats.overallPerformanceDistribution.excellent}
              </div>
              <div
                className="flex items-center justify-center bg-blue-500 text-xs font-medium text-white"
                style={{
                  width: `${(overallStats.overallPerformanceDistribution.good / overallStats.totalLearners) * 100}%`,
                }}
              >
                {overallStats.overallPerformanceDistribution.good > 0 &&
                  overallStats.overallPerformanceDistribution.good}
              </div>
              <div
                className="flex items-center justify-center bg-amber-500 text-xs font-medium text-white"
                style={{
                  width: `${(overallStats.overallPerformanceDistribution.average / overallStats.totalLearners) * 100}%`,
                }}
              >
                {overallStats.overallPerformanceDistribution.average > 0 &&
                  overallStats.overallPerformanceDistribution.average}
              </div>
              <div
                className="flex items-center justify-center bg-red-500 text-xs font-medium text-white"
                style={{
                  width: `${(overallStats.overallPerformanceDistribution.at_risk / overallStats.totalLearners) * 100}%`,
                }}
              >
                {overallStats.overallPerformanceDistribution.at_risk > 0 &&
                  overallStats.overallPerformanceDistribution.at_risk}
              </div>
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-green-500" />
            <span className="text-sm text-stone-600 dark:text-stone-400">
              Excellent (85%+)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-blue-500" />
            <span className="text-sm text-stone-600 dark:text-stone-400">
              Good (70-84%)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-amber-500" />
            <span className="text-sm text-stone-600 dark:text-stone-400">
              Average (50-69%)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <span className="text-sm text-stone-600 dark:text-stone-400">
              At Risk (&lt;50%)
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />
          <select
            value={selectedCohort}
            onChange={(e) => setSelectedCohort(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="all">All Cohorts</option>
            {batchAnalytics.map((batch) => (
              <option key={batch.cohort.id} value={batch.cohort.id}>
                {batch.cohort.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-stone-500">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "efficiency" | "progress" | "attendance")
            }
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="efficiency">Efficiency Score</option>
            <option value="progress">Progress</option>
            <option value="attendance">Attendance</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
            className="rounded-lg border border-stone-200 p-2 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            {sortOrder === "desc" ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Batch Analytics */}
      <div className="space-y-6">
        {batchAnalytics.map((batch) => (
          <div
            key={batch.cohort.id}
            className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
          >
            {/* Batch Header */}
            <div
              className="cursor-pointer p-6"
              onClick={() =>
                setExpandedBatch(
                  expandedBatch === batch.cohort.id ? null : batch.cohort.id
                )
              }
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                      {batch.cohort.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        batch.cohort.status === "active"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {batch.cohort.status}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500">{batch.cohort.courseName}</p>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-sm text-stone-500">Learners</p>
                    <p className="text-xl font-semibold text-stone-900 dark:text-white">
                      {batch.summary.learnerCount}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-stone-500">Avg Efficiency</p>
                    <p
                      className={`text-xl font-semibold ${getEfficiencyColor(batch.summary.avgEfficiency)}`}
                    >
                      {batch.summary.avgEfficiency}%
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-stone-500">Attendance</p>
                    <p className="text-xl font-semibold text-stone-900 dark:text-white">
                      {batch.summary.attendanceRate}%
                    </p>
                  </div>
                  {expandedBatch === batch.cohort.id ? (
                    <ChevronUp className="h-5 w-5 text-stone-400" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-stone-400" />
                  )}
                </div>
              </div>

              {/* Quick Performance Distribution */}
              <div className="mt-4 flex h-2 overflow-hidden rounded-full">
                {batch.summary.learnerCount > 0 && (
                  <>
                    <div
                      className="bg-green-500"
                      style={{
                        width: `${(batch.summary.performanceDistribution.excellent / batch.summary.learnerCount) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-blue-500"
                      style={{
                        width: `${(batch.summary.performanceDistribution.good / batch.summary.learnerCount) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-amber-500"
                      style={{
                        width: `${(batch.summary.performanceDistribution.average / batch.summary.learnerCount) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-red-500"
                      style={{
                        width: `${(batch.summary.performanceDistribution.at_risk / batch.summary.learnerCount) * 100}%`,
                      }}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Expanded Student List */}
            {expandedBatch === batch.cohort.id && (
              <div className="border-t border-stone-200 p-6 dark:border-stone-700">
                {/* Top Performers & At Risk Summary */}
                <div className="mb-6 grid gap-4 md:grid-cols-2">
                  {/* Top Performers */}
                  <div className="rounded-lg bg-green-50 p-4 dark:bg-green-900/20">
                    <h4 className="mb-3 flex items-center gap-2 font-medium text-green-800 dark:text-green-400">
                      <Award className="h-4 w-4" />
                      Top Performers
                    </h4>
                    {batch.topPerformers.length > 0 ? (
                      <div className="space-y-2">
                        {batch.topPerformers.slice(0, 3).map((student, idx) => (
                          <div
                            key={student.learnerId}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-200 text-xs font-medium text-green-800 dark:bg-green-800 dark:text-green-200">
                                {idx + 1}
                              </span>
                              <span className="text-sm text-green-900 dark:text-green-300">
                                {student.learnerName}
                              </span>
                            </div>
                            <span className="text-sm font-medium text-green-700 dark:text-green-400">
                              {student.efficiencyScore}%
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-green-700 dark:text-green-400">
                        No top performers yet
                      </p>
                    )}
                  </div>

                  {/* Needs Attention */}
                  <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
                    <h4 className="mb-3 flex items-center gap-2 font-medium text-red-800 dark:text-red-400">
                      <AlertTriangle className="h-4 w-4" />
                      Needs Attention
                    </h4>
                    {batch.needsAttention.length > 0 ? (
                      <div className="space-y-2">
                        {batch.needsAttention.slice(0, 3).map((student) => (
                          <div
                            key={student.learnerId}
                            className="flex items-center justify-between"
                          >
                            <span className="text-sm text-red-900 dark:text-red-300">
                              {student.learnerName}
                            </span>
                            <span className="text-sm font-medium text-red-700 dark:text-red-400">
                              {student.efficiencyScore}%
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-red-700 dark:text-red-400">
                        No students at risk
                      </p>
                    )}
                  </div>
                </div>

                {/* Full Student List */}
                <h4 className="mb-3 font-medium text-stone-900 dark:text-white">
                  All Students
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-700">
                        <th className="pb-3 text-left font-medium text-stone-500">
                          Student
                        </th>
                        <th className="pb-3 text-center font-medium text-stone-500">
                          Progress
                        </th>
                        <th className="pb-3 text-center font-medium text-stone-500">
                          Assignments
                        </th>
                        <th className="pb-3 text-center font-medium text-stone-500">
                          On-Time
                        </th>
                        <th className="pb-3 text-center font-medium text-stone-500">
                          Attendance
                        </th>
                        <th className="pb-3 text-center font-medium text-stone-500">
                          Efficiency
                        </th>
                        <th className="pb-3 text-center font-medium text-stone-500">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortStudents(batch.students).map((student) => (
                        <tr
                          key={student.learnerId}
                          className="border-b border-stone-100 dark:border-stone-800"
                        >
                          <td className="py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-sm font-medium dark:bg-stone-800">
                                {student.avatarUrl ? (
                                  <img
                                    src={student.avatarUrl}
                                    alt={student.learnerName}
                                    className="h-full w-full rounded-full object-cover"
                                  />
                                ) : (
                                  student.learnerName?.charAt(0).toUpperCase() ||
                                  "S"
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-stone-900 dark:text-white">
                                  {student.learnerName}
                                </p>
                                <p className="text-xs text-stone-500">
                                  {student.learnerEmail}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 text-center">
                            <div className="flex flex-col items-center">
                              <span className="font-medium">
                                {student.courseProgress.progress}%
                              </span>
                              <div className="mt-1 h-1.5 w-16 rounded-full bg-stone-200 dark:bg-stone-700">
                                <div
                                  className="h-1.5 rounded-full bg-blue-500"
                                  style={{
                                    width: `${student.courseProgress.progress}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3 text-center">
                            <span className="font-medium">
                              {student.assignmentMetrics.submitted}/
                              {student.assignmentMetrics.total}
                            </span>
                            <p className="text-xs text-stone-500">
                              Avg: {student.assignmentMetrics.avgScore}%
                            </p>
                          </td>
                          <td className="py-3 text-center">
                            <span
                              className={`font-medium ${
                                student.assignmentMetrics.onTimeRate >= 80
                                  ? "text-green-600"
                                  : student.assignmentMetrics.onTimeRate >= 60
                                    ? "text-amber-600"
                                    : "text-red-600"
                              }`}
                            >
                              {student.assignmentMetrics.onTimeRate}%
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            <span
                              className={`font-medium ${
                                student.attendanceMetrics.attendanceRate >= 80
                                  ? "text-green-600"
                                  : student.attendanceMetrics.attendanceRate >= 60
                                    ? "text-amber-600"
                                    : "text-red-600"
                              }`}
                            >
                              {student.attendanceMetrics.attendanceRate}%
                            </span>
                            <p className="text-xs text-stone-500">
                              {student.attendanceMetrics.present}/
                              {student.attendanceMetrics.total}
                            </p>
                          </td>
                          <td className="py-3 text-center">
                            <span
                              className={`text-lg font-bold ${getEfficiencyColor(student.efficiencyScore)}`}
                            >
                              {student.efficiencyScore}%
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${getTierColor(student.performanceTier)}`}
                            >
                              {getTierLabel(student.performanceTier)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subtext: string;
  color: "blue" | "green" | "amber" | "red";
}) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green:
      "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    amber:
      "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    red: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-start gap-3">
        <div className={`rounded-lg p-2 ${colorClasses[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
          <p className="text-xl font-semibold text-stone-900 dark:text-white">
            {value}
          </p>
          <p className="text-xs text-stone-500">{subtext}</p>
        </div>
      </div>
    </div>
  );
}
