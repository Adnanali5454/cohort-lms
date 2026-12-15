"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  TrendingUp,
  FileText,
  CheckCircle,
  XCircle,
  Plus,
  AlertTriangle,
  Award,
  MessageSquare,
} from "lucide-react";

interface LearnerProgress {
  learner: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  progress: {
    cohort: {
      id: string;
      name: string;
      course: { id: string; title: string };
      status: string;
    };
    enrollment: {
      progress: number;
      score: number;
      status: string;
      enrolledAt: string;
      completedAt: string | null;
    };
    submissions: {
      id: string;
      assignment: { id: string; title: string; maxScore: number; dueDate: string };
      submittedAt: string;
      status: string;
      score: number | null;
      feedback: string | null;
    }[];
    attendance: {
      totalSessions: number;
      attendedSessions: number;
      attendanceRate: number;
      sessions: {
        id: string;
        title: string;
        scheduledAt: string;
        attended: boolean;
        duration: number | null;
      }[];
    };
    contentProgress: {
      totalContents: number;
      completedContents: number;
      completionRate: number;
      modules: {
        id: string;
        title: string;
        totalContents: number;
        completedContents: number;
      }[];
    };
    notes: {
      id: string;
      content: string;
      isPrivate: boolean;
      flagType: string | null;
      createdAt: string;
    }[];
  }[];
}

export default function LearnerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const cohortId = searchParams.get("cohortId");

  const [data, setData] = useState<LearnerProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "submissions" | "attendance" | "notes"
  >("overview");
  const [newNote, setNewNote] = useState("");
  const [noteFlag, setNoteFlag] = useState<string>("");
  const [submittingNote, setSubmittingNote] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchData();
    }
  }, [params.id, cohortId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const url = cohortId
        ? `/api/mentor/learners/${params.id}/progress?cohortId=${cohortId}`
        : `/api/mentor/learners/${params.id}/progress`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch");
      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error("Failed to fetch learner data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim() || !cohortId) return;

    try {
      setSubmittingNote(true);
      const res = await fetch(`/api/mentor/learners/${params.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohortId,
          content: newNote,
          flagType: noteFlag || null,
          isPrivate: true,
        }),
      });

      if (res.ok) {
        setNewNote("");
        setNoteFlag("");
        fetchData();
      }
    } catch (error) {
      console.error("Failed to add note:", error);
    } finally {
      setSubmittingNote(false);
    }
  };

  const currentProgress = data?.progress?.[0];

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-32 rounded-xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-96 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!data || !currentProgress) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Learner not found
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
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-stone-200 dark:bg-stone-700">
            {data.learner.avatarUrl ? (
              <img
                src={data.learner.avatarUrl}
                alt={data.learner.name}
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-medium text-stone-600 dark:text-stone-300">
                {data.learner.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
              {data.learner.name}
            </h1>
            <p className="text-stone-500 dark:text-stone-400">
              {data.learner.email}
            </p>
            <p className="text-sm text-stone-500">
              {currentProgress.cohort.name} - {currentProgress.cohort.course.title}
            </p>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {currentProgress.enrollment.progress.toFixed(0)}%
              </p>
              <p className="text-sm text-stone-500">Progress</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <Award className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {currentProgress.enrollment.score.toFixed(0)}%
              </p>
              <p className="text-sm text-stone-500">Avg Score</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {currentProgress.attendance.attendanceRate.toFixed(0)}%
              </p>
              <p className="text-sm text-stone-500">Attendance</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900/30">
              <BookOpen className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {currentProgress.contentProgress.completedContents}/
                {currentProgress.contentProgress.totalContents}
              </p>
              <p className="text-sm text-stone-500">Content</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="-mb-px flex space-x-8">
          {["overview", "submissions", "attendance", "notes"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as typeof activeTab)}
              className={`border-b-2 pb-4 pt-2 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? "border-stone-900 text-stone-900 dark:border-white dark:text-white"
                  : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Module Progress */}
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h3 className="text-lg font-medium text-stone-900 dark:text-white">
              Module Progress
            </h3>
            <div className="mt-4 space-y-3">
              {currentProgress.contentProgress.modules.map((module) => (
                <div key={module.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone-700 dark:text-stone-300">
                      {module.title}
                    </span>
                    <span className="text-stone-500">
                      {module.completedContents}/{module.totalContents}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{
                        width: `${
                          module.totalContents > 0
                            ? (module.completedContents / module.totalContents) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h3 className="text-lg font-medium text-stone-900 dark:text-white">
              Recent Submissions
            </h3>
            <div className="mt-4 space-y-3">
              {currentProgress.submissions.slice(0, 5).map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-lg border border-stone-100 p-3 dark:border-stone-800"
                >
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {sub.assignment.title}
                    </p>
                    <p className="text-sm text-stone-500">
                      {new Date(sub.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    {sub.status === "graded" ? (
                      <p className="font-medium text-stone-900 dark:text-white">
                        {sub.score}/{sub.assignment.maxScore}
                      </p>
                    ) : (
                      <span className="text-sm text-amber-600">Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "submissions" && (
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800">
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Assignment
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Submitted
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Score
                </th>
              </tr>
            </thead>
            <tbody>
              {currentProgress.submissions.map((sub) => (
                <tr
                  key={sub.id}
                  className="border-b border-stone-100 dark:border-stone-800"
                >
                  <td className="px-6 py-4">
                    <p className="font-medium text-stone-900 dark:text-white">
                      {sub.assignment.title}
                    </p>
                    <p className="text-sm text-stone-500">
                      Due: {new Date(sub.assignment.dueDate).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-600 dark:text-stone-300">
                    {new Date(sub.submittedAt).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    {sub.status === "graded" ? (
                      <span className="flex items-center gap-1 text-sm text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        Graded
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-sm text-amber-600">
                        <FileText className="h-4 w-4" />
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-stone-900 dark:text-white">
                    {sub.status === "graded"
                      ? `${sub.score}/${sub.assignment.maxScore}`
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "attendance" && (
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800">
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Session
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Duration
                </th>
              </tr>
            </thead>
            <tbody>
              {currentProgress.attendance.sessions.map((session) => (
                <tr
                  key={session.id}
                  className="border-b border-stone-100 dark:border-stone-800"
                >
                  <td className="px-6 py-4 font-medium text-stone-900 dark:text-white">
                    {session.title}
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-600 dark:text-stone-300">
                    {new Date(session.scheduledAt).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    {session.attended ? (
                      <span className="flex items-center gap-1 text-sm text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        Present
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-sm text-red-600">
                        <XCircle className="h-4 w-4" />
                        Absent
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-500">
                    {session.duration ? `${session.duration} min` : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "notes" && (
        <div className="space-y-4">
          {/* Add Note */}
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <h3 className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Add Note
            </h3>
            <textarea
              rows={3}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="mt-2 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              placeholder="Add a private note about this learner..."
            />
            <div className="mt-2 flex items-center justify-between">
              <select
                value={noteFlag}
                onChange={(e) => setNoteFlag(e.target.value)}
                className="rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="">No Flag</option>
                <option value="at_risk">At Risk</option>
                <option value="needs_support">Needs Support</option>
                <option value="excellent">Excellent Progress</option>
              </select>
              <button
                onClick={handleAddNote}
                disabled={submittingNote || !newNote.trim()}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                <Plus className="h-4 w-4" />
                Add Note
              </button>
            </div>
          </div>

          {/* Notes List */}
          {currentProgress.notes.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-8 text-center dark:border-stone-800 dark:bg-stone-900">
              <MessageSquare className="mx-auto h-12 w-12 text-stone-400" />
              <p className="mt-2 text-stone-500">No notes yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {currentProgress.notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-stone-900 dark:text-white">{note.content}</p>
                    {note.flagType && (
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                          note.flagType === "at_risk"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            : note.flagType === "needs_support"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                              : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        }`}
                      >
                        {note.flagType.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-stone-500">
                    {new Date(note.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
