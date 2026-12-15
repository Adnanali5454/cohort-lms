"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Users,
  CheckCircle,
  AlertCircle,
  FileText,
  Download,
} from "lucide-react";

interface Submission {
  id: string;
  learner: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  content: string | null;
  fileUrl: string | null;
  submittedAt: string;
  status: "pending_review" | "graded";
  score: number | null;
  feedback: string | null;
  gradedAt: string | null;
  maxScore: number;
}

interface AssignmentDetail {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  maxScore: number;
  submissionType: string;
  attachmentUrls: string[];
  cohort: {
    id: string;
    name: string;
  } | null;
  submissions: Submission[];
  totalLearners: number;
  pendingCount: number;
  gradedCount: number;
}

export default function AssignmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [assignment, setAssignment] = useState<AssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");

  useEffect(() => {
    if (params.id) {
      fetchAssignment();
    }
  }, [params.id]);

  const fetchAssignment = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/mentor/assignments/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch assignment");
      const data = await res.json();
      setAssignment(data);
    } catch (error) {
      console.error("Failed to fetch assignment:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSubmissions = assignment?.submissions.filter((s) => {
    if (!statusFilter) return true;
    return s.status === statusFilter;
  });

  const isPastDue = assignment && new Date(assignment.dueDate) < new Date();

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-32 rounded-xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-96 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Assignment not found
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
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
              {assignment.title}
            </h1>
            {isPastDue && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                Past Due
              </span>
            )}
          </div>
          {assignment.cohort && (
            <p className="text-stone-500 dark:text-stone-400">
              {assignment.cohort.name}
            </p>
          )}
        </div>
      </div>

      {/* Assignment Info */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-medium text-stone-500">Description</h3>
            <p className="mt-1 text-stone-900 dark:text-white">
              {assignment.description || "No description provided"}
            </p>
            {assignment.attachmentUrls?.length > 0 && (
              <div className="mt-3 border-t border-stone-100 pt-3 dark:border-stone-800">
                <h4 className="mb-2 text-xs font-medium text-stone-500">Attachments</h4>
                <div className="flex flex-wrap gap-2">
                  {assignment.attachmentUrls.map((url, i) => {
                    const name = decodeURIComponent(url.split("/").pop() || `File ${i + 1}`);
                    return (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800">
                        <FileText className="h-3.5 w-3.5" />
                        {name.slice(0, 40)}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-stone-400" />
                <span className="text-sm">
                  Due: {new Date(assignment.dueDate).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-stone-400" />
                <span className="text-sm">
                  Type: {assignment.submissionType}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm">Max Score: {assignment.maxScore}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {assignment.submissions.length} / {assignment.totalLearners}
              </p>
              <p className="text-sm text-stone-500">Submissions</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900/30">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {assignment.pendingCount}
              </p>
              <p className="text-sm text-stone-500">Pending Review</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {assignment.gradedCount}
              </p>
              <p className="text-sm text-stone-500">Graded</p>
            </div>
          </div>
        </div>
      </div>

      {/* Submissions Filter */}
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
          Filter:
        </span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Submissions</option>
          <option value="pending_review">Pending Review</option>
          <option value="graded">Graded</option>
        </select>
      </div>

      {/* Submissions Table */}
      <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800">
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Learner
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
                <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredSubmissions?.map((submission) => (
                <tr
                  key={submission.id}
                  className="border-b border-stone-100 dark:border-stone-800"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-stone-200 dark:bg-stone-700">
                        {submission.learner.avatarUrl ? (
                          <img
                            src={submission.learner.avatarUrl}
                            alt={submission.learner.name}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium text-stone-600 dark:text-stone-300">
                            {submission.learner.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-stone-900 dark:text-white">
                          {submission.learner.name}
                        </p>
                        <p className="text-sm text-stone-500">
                          {submission.learner.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-600 dark:text-stone-300">
                    {new Date(submission.submittedAt).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                        submission.status === "graded"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      }`}
                    >
                      {submission.status === "graded" ? "Graded" : "Pending"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-stone-900 dark:text-white">
                    {submission.status === "graded" ? (
                      <span>
                        {submission.score} / {assignment.maxScore}
                      </span>
                    ) : (
                      <span className="text-stone-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {submission.fileUrl && (
                        <a
                          href={submission.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <Download className="h-4 w-4 text-stone-500" />
                        </a>
                      )}
                      <Link
                        href={`/mentor/assignments/${assignment.id}/submissions/${submission.id}`}
                        className="text-sm font-medium text-blue-600 hover:underline"
                      >
                        {submission.status === "graded" ? "View" : "Grade"}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSubmissions?.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <p className="text-stone-500">No submissions found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
