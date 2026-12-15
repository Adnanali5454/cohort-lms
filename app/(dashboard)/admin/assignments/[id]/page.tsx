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
  Paperclip,
} from "lucide-react";

interface Submission {
  id: string;
  learner: { id: string; name: string; email: string; avatarUrl: string | null };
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
  cohort: { id: string; name: string } | null;
  course: { id: string; title: string } | null;
  submissions: Submission[];
  totalLearners: number;
  pendingCount: number;
  gradedCount: number;
}

export default function AdminAssignmentSubmissionsPage() {
  const params = useParams();
  const router = useRouter();
  const [assignment, setAssignment] = useState<AssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    if (params.id) fetchAssignment();
  }, [params.id]);

  const fetchAssignment = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/mentor/assignments/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch");
      setAssignment(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = assignment?.submissions.filter(
    (s) => !statusFilter || s.status === statusFilter
  );

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-96 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="py-12 text-center">
        <p className="text-stone-500">Assignment not found</p>
        <button onClick={() => router.back()} className="mt-4 text-blue-600 hover:underline text-sm">
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">{assignment.title}</h1>
          <p className="text-stone-500 dark:text-stone-400">
            {assignment.cohort?.name || assignment.course?.title || ""}
          </p>
        </div>
      </div>

      {assignment.attachmentUrls?.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="mb-3 text-sm font-medium text-stone-500 flex items-center gap-1.5">
            <Paperclip className="h-4 w-4" />
            Attachments
          </h3>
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

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Submissions", value: `${assignment.submissions.length} / ${assignment.totalLearners}`, icon: <Users className="h-5 w-5 text-blue-600" />, bg: "bg-blue-100 dark:bg-blue-900/30" },
          { label: "Pending Review", value: assignment.pendingCount, icon: <AlertCircle className="h-5 w-5 text-amber-600" />, bg: "bg-amber-100 dark:bg-amber-900/30" },
          { label: "Graded", value: assignment.gradedCount, icon: <CheckCircle className="h-5 w-5 text-green-600" />, bg: "bg-green-100 dark:bg-green-900/30" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-3">
              <div className={`rounded-lg p-2 ${s.bg}`}>{s.icon}</div>
              <div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{s.value}</p>
                <p className="text-sm text-stone-500">{s.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-stone-700 dark:text-stone-300">Filter:</span>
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

      <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800">
                {["Learner", "Submitted", "Status", "Score", "Actions"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-sm font-medium text-stone-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-400">
                    <FileText className="mx-auto mb-2 h-8 w-8" />
                    No submissions yet
                  </td>
                </tr>
              ) : filtered?.map((sub) => (
                <tr key={sub.id} className="border-b border-stone-100 dark:border-stone-800">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 text-sm font-medium text-stone-600 dark:bg-stone-700 dark:text-stone-300">
                        {sub.learner.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-stone-900 dark:text-white">{sub.learner.name}</p>
                        <p className="text-sm text-stone-500">{sub.learner.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-600 dark:text-stone-300">
                    {new Date(sub.submittedAt).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                      sub.status === "graded"
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                    }`}>
                      {sub.status === "graded" ? "Graded" : "Pending"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-stone-900 dark:text-white">
                    {sub.status === "graded" ? (
                      <span>{sub.score} / {assignment.maxScore}</span>
                    ) : (
                      <span className="text-stone-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {sub.fileUrl && (
                        <a href={sub.fileUrl} target="_blank" rel="noopener noreferrer"
                          className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800">
                          <Download className="h-4 w-4 text-stone-500" />
                        </a>
                      )}
                      <Link
                        href={`/admin/assignments/${assignment.id}/submissions/${sub.id}`}
                        className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {sub.status === "graded" ? "View" : "Grade"}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
