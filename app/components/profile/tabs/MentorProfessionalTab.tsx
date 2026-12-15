"use client";

import { useState, useEffect } from "react";
import {
  Users,
  BookOpen,
  AlertTriangle,
  Calendar,
  Briefcase,
  Link as LinkIcon,
  Loader2,
  Save,
  Edit2,
  X,
} from "lucide-react";
import { ExpertiseTagInput } from "../shared";

interface MentorData {
  professional: {
    bio: string | null;
    expertise: string[];
    yearsExperience: number | null;
    linkedinUrl: string | null;
    websiteUrl: string | null;
  };
  teachingLoad: {
    totalCohorts: number;
    activeCohorts: number;
    totalLearners: number;
    monthlySessionCount: number;
  };
  performance: {
    avgAttendanceRate: number;
    assignmentReviewCompletion: number;
    atRiskLearners: number;
  };
  assignedPrograms: Array<{
    cohortId: string;
    cohortName: string;
    courseName: string;
    learnerCount: number;
    status: string;
  }>;
}

export default function MentorProfessionalTab() {
  const [data, setData] = useState<MentorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    bio: "",
    expertise: [] as string[],
    yearsExperience: null as number | null,
    linkedinUrl: "",
    websiteUrl: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/profile/mentor");
      if (!res.ok) throw new Error("Failed to fetch mentor data");
      const { data } = await res.json();
      setData(data);
      setEditData({
        bio: data.professional.bio || "",
        expertise: data.professional.expertise || [],
        yearsExperience: data.professional.yearsExperience,
        linkedinUrl: data.professional.linkedinUrl || "",
        websiteUrl: data.professional.websiteUrl || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await fetch("/api/profile/mentor", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });

      if (!res.ok) throw new Error("Failed to update profile");

      const { data: updatedData } = await res.json();
      setData((prev) =>
        prev
          ? {
              ...prev,
              professional: {
                ...updatedData,
              },
            }
          : null
      );
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (data) {
      setEditData({
        bio: data.professional.bio || "",
        expertise: data.professional.expertise || [],
        yearsExperience: data.professional.yearsExperience,
        linkedinUrl: data.professional.linkedinUrl || "",
        websiteUrl: data.professional.websiteUrl || "",
      });
    }
    setIsEditing(false);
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

  const { teachingLoad, performance, assignedPrograms } = data;

  return (
    <div className="space-y-6">
      {/* Teaching Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total Cohorts"
          value={teachingLoad.totalCohorts}
          subtext={`${teachingLoad.activeCohorts} active`}
          color="blue"
        />
        <StatCard
          icon={BookOpen}
          label="Total Learners"
          value={teachingLoad.totalLearners}
          subtext="Across all cohorts"
          color="green"
        />
        <StatCard
          icon={Calendar}
          label="Monthly Sessions"
          value={teachingLoad.monthlySessionCount}
          subtext="Last 30 days"
          color="amber"
        />
        <StatCard
          icon={AlertTriangle}
          label="At-Risk Learners"
          value={performance.atRiskLearners}
          subtext="Need attention"
          color="red"
        />
      </div>

      {/* Performance Metrics */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Performance Metrics
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
            <p className="text-sm text-stone-500">Average Attendance Rate</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-2 bg-stone-200 rounded-full dark:bg-stone-700">
                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{ width: `${performance.avgAttendanceRate}%` }}
                />
              </div>
              <span className="text-sm font-medium text-stone-900 dark:text-white">
                {performance.avgAttendanceRate}%
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
            <p className="text-sm text-stone-500">Assignment Review Completion</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-2 bg-stone-200 rounded-full dark:bg-stone-700">
                <div
                  className="h-full bg-green-500 rounded-full"
                  style={{ width: `${performance.assignmentReviewCompletion}%` }}
                />
              </div>
              <span className="text-sm font-medium text-stone-900 dark:text-white">
                {performance.assignmentReviewCompletion}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Professional Info */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Professional Information
          </h3>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <Edit2 className="h-4 w-4" />
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                className="flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Expertise Areas
            </label>
            <ExpertiseTagInput
              tags={isEditing ? editData.expertise : data.professional.expertise}
              onChange={(tags) => setEditData({ ...editData, expertise: tags })}
              disabled={!isEditing}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                <Briefcase className="inline h-4 w-4 mr-1" />
                Years of Experience
              </label>
              {isEditing ? (
                <input
                  type="number"
                  min="0"
                  value={editData.yearsExperience ?? ""}
                  onChange={(e) =>
                    setEditData({
                      ...editData,
                      yearsExperience: e.target.value ? parseInt(e.target.value) : null,
                    })
                  }
                  placeholder="Enter years"
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                />
              ) : (
                <p className="text-stone-900 dark:text-white">
                  {data.professional.yearsExperience ?? (
                    <span className="text-stone-400">Not set</span>
                  )}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                <LinkIcon className="inline h-4 w-4 mr-1" />
                LinkedIn URL
              </label>
              {isEditing ? (
                <input
                  type="url"
                  value={editData.linkedinUrl}
                  onChange={(e) =>
                    setEditData({ ...editData, linkedinUrl: e.target.value })
                  }
                  placeholder="https://linkedin.com/in/..."
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                />
              ) : (
                <p className="text-stone-900 dark:text-white">
                  {data.professional.linkedinUrl ? (
                    <a
                      href={data.professional.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {data.professional.linkedinUrl}
                    </a>
                  ) : (
                    <span className="text-stone-400">Not set</span>
                  )}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                <LinkIcon className="inline h-4 w-4 mr-1" />
                Website URL
              </label>
              {isEditing ? (
                <input
                  type="url"
                  value={editData.websiteUrl}
                  onChange={(e) =>
                    setEditData({ ...editData, websiteUrl: e.target.value })
                  }
                  placeholder="https://yourwebsite.com"
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                />
              ) : (
                <p className="text-stone-900 dark:text-white">
                  {data.professional.websiteUrl ? (
                    <a
                      href={data.professional.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {data.professional.websiteUrl}
                    </a>
                  ) : (
                    <span className="text-stone-400">Not set</span>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Assigned Programs */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Assigned Programs
        </h3>

        {assignedPrograms.length === 0 ? (
          <p className="text-stone-500 text-center py-8">No assigned programs</p>
        ) : (
          <div className="space-y-3">
            {assignedPrograms.map((program) => (
              <div
                key={program.cohortId}
                className="flex items-center justify-between p-4 rounded-lg border border-stone-100 bg-stone-50 dark:border-stone-700 dark:bg-stone-800"
              >
                <div>
                  <h4 className="font-medium text-stone-900 dark:text-white">
                    {program.courseName}
                  </h4>
                  <p className="text-sm text-stone-500">{program.cohortName}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-stone-900 dark:text-white">
                      {program.learnerCount} learners
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      program.status === "active"
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : program.status === "completed"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                    }`}
                  >
                    {program.status}
                  </span>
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
    green: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    red: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center gap-3">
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
