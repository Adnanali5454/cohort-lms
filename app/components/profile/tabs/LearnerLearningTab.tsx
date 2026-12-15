"use client";

import { useState, useEffect } from "react";
import {
  BookOpen,
  Award,
  Calendar,
  Users,
  TrendingUp,
  FileText,
  Loader2,
  ChevronRight,
  Download,
} from "lucide-react";

interface EnrolledProgram {
  cohortId: string;
  cohortName: string;
  courseName: string;
  mentorName: string | null;
  mentorAvatarUrl: string | null;
  progress: number;
  startDate: string;
  endDate: string;
  status: string;
}

interface Certificate {
  id: string;
  courseName: string;
  issuedAt: string;
  downloadUrl: string | null;
}

interface UpcomingMeeting {
  sessionId: string;
  title: string;
  scheduledAt: string;
  mentorName: string | null;
}

interface AssignedMentor {
  id: string;
  name: string;
  avatarUrl: string | null;
}

interface LearnerData {
  enrolledPrograms: EnrolledProgram[];
  progressSnapshot: {
    overallProgress: number;
    completedModules: number;
    totalModules: number;
    pendingAssignments: number;
  };
  certificates: Certificate[];
  upcomingMeetings: UpcomingMeeting[];
  assignedMentors: AssignedMentor[];
}

export default function LearnerLearningTab() {
  const [data, setData] = useState<LearnerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/profile/learner");
      if (!res.ok) {
        throw new Error("Failed to fetch learning data");
      }
      const { data } = await res.json();
      setData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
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

  const { enrolledPrograms, progressSnapshot, certificates, upcomingMeetings, assignedMentors } = data;

  return (
    <div className="space-y-6">
      {/* Progress Snapshot */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={TrendingUp}
          label="Overall Progress"
          value={`${progressSnapshot.overallProgress}%`}
          color="blue"
        />
        <StatCard
          icon={BookOpen}
          label="Modules"
          value={`${progressSnapshot.completedModules}/${progressSnapshot.totalModules}`}
          color="green"
        />
        <StatCard
          icon={FileText}
          label="Pending Assignments"
          value={progressSnapshot.pendingAssignments}
          color="amber"
        />
        <StatCard
          icon={Award}
          label="Certificates"
          value={certificates.length}
          color="purple"
        />
      </div>

      {/* Enrolled Programs */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Enrolled Programs
        </h3>

        {enrolledPrograms.length === 0 ? (
          <p className="text-stone-500 text-center py-8">No enrolled programs yet</p>
        ) : (
          <div className="space-y-4">
            {enrolledPrograms.map((program) => (
              <div
                key={program.cohortId}
                className="flex items-center justify-between p-4 rounded-lg border border-stone-100 bg-stone-50 dark:border-stone-700 dark:bg-stone-800"
              >
                <div className="flex-1">
                  <h4 className="font-medium text-stone-900 dark:text-white">
                    {program.courseName}
                  </h4>
                  <p className="text-sm text-stone-500">{program.cohortName}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-stone-500">
                    {program.mentorName && (
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {program.mentorName}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(program.startDate).toLocaleDateString()} -{" "}
                      {new Date(program.endDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-stone-900 dark:text-white">
                      {program.progress}%
                    </p>
                    <div className="w-24 h-2 bg-stone-200 rounded-full mt-1 dark:bg-stone-700">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${program.progress}%` }}
                      />
                    </div>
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

      {/* Upcoming Sessions */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
          Upcoming Sessions
        </h3>

        {upcomingMeetings.length === 0 ? (
          <p className="text-stone-500 text-center py-8">No upcoming sessions</p>
        ) : (
          <div className="space-y-3">
            {upcomingMeetings.map((meeting) => (
              <div
                key={meeting.sessionId}
                className="flex items-center justify-between p-3 rounded-lg bg-stone-50 dark:bg-stone-800"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {meeting.title}
                    </p>
                    <p className="text-xs text-stone-500">
                      {meeting.mentorName && `with ${meeting.mentorName} • `}
                      {new Date(meeting.scheduledAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-stone-400" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assigned Mentors */}
      {assignedMentors.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
            Your Mentors
          </h3>

          <div className="flex flex-wrap gap-4">
            {assignedMentors.map((mentor) => (
              <div
                key={mentor.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-stone-50 dark:bg-stone-800"
              >
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white font-medium overflow-hidden">
                  {mentor.avatarUrl ? (
                    <img
                      src={mentor.avatarUrl}
                      alt={mentor.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    mentor.name.charAt(0).toUpperCase()
                  )}
                </div>
                <span className="font-medium text-stone-900 dark:text-white">
                  {mentor.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Certificates */}
      {certificates.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
            Earned Certificates
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex items-center justify-between p-4 rounded-lg border border-stone-100 bg-gradient-to-r from-purple-50 to-blue-50 dark:border-stone-700 dark:from-purple-900/20 dark:to-blue-900/20"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {cert.courseName}
                    </p>
                    <p className="text-xs text-stone-500">
                      Issued {new Date(cert.issuedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {cert.downloadUrl && (
                  <a
                    href={cert.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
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
  value: string | number;
  color: "blue" | "green" | "amber" | "purple";
}) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    purple: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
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
        </div>
      </div>
    </div>
  );
}
