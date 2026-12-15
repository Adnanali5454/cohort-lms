"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  User,
  FileText,
  Download,
  CheckCircle,
  Send,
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

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  maxScore: number;
  submissionType: string;
  cohort: {
    id: string;
    name: string;
  };
}

export default function GradeSubmissionPage() {
  const params = useParams();
  const router = useRouter();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [score, setScore] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [editingGrade, setEditingGrade] = useState(false);

  useEffect(() => {
    if (params.id && params.subId) {
      fetchData();
    }
  }, [params.id, params.subId]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch assignment
      const assignmentRes = await fetch(`/api/mentor/assignments/${params.id}`);
      if (!assignmentRes.ok) throw new Error("Failed to fetch assignment");
      const assignmentData = await assignmentRes.json();
      setAssignment(assignmentData);

      // Find the specific submission
      const sub = assignmentData.submissions.find(
        (s: Submission) => s.id === params.subId
      );
      if (sub) {
        setSubmission(sub);
        setScore(sub.score?.toString() || "");
        setFeedback(sub.feedback || "");
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitGrade = async () => {
    if (!score || isNaN(parseInt(score))) {
      alert("Please enter a valid score");
      return;
    }

    const scoreNum = parseInt(score);
    if (scoreNum < 0 || (assignment && scoreNum > assignment.maxScore)) {
      alert(`Score must be between 0 and ${assignment?.maxScore}`);
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/submissions/${params.subId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score: scoreNum,
          feedback: feedback || null,
        }),
      });

      if (res.ok) {
        router.push(`/mentor/assignments/${params.id}`);
      } else {
        const error = await res.json();
        alert(error.error || "Failed to submit grade");
      }
    } catch (error) {
      console.error("Failed to submit grade:", error);
      alert("Failed to submit grade");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-64 rounded-xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-48 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!assignment || !submission) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Submission not found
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
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            {submission.status === "graded" ? "View Submission" : "Grade Submission"}
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            {assignment.title}
          </p>
        </div>
      </div>

      {/* Learner Info */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-stone-200 dark:bg-stone-700">
            {submission.learner.avatarUrl ? (
              <img
                src={submission.learner.avatarUrl}
                alt={submission.learner.name}
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-medium text-stone-600 dark:text-stone-300">
                {submission.learner.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <h3 className="font-medium text-stone-900 dark:text-white">
              {submission.learner.name}
            </h3>
            <p className="text-sm text-stone-500">{submission.learner.email}</p>
          </div>
          <div className="ml-auto flex items-center gap-4 text-sm text-stone-500">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {new Date(submission.submittedAt).toLocaleString()}
            </span>
            {submission.status === "graded" && (
              <span className="flex items-center gap-1 text-green-600">
                <CheckCircle className="h-4 w-4" />
                Graded
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Submission Content */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-medium text-stone-900 dark:text-white">
          Submission
        </h3>

        {submission.content && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-stone-500">Response</h4>
            <div className="mt-2 rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
              {/^https?:\/\//.test(submission.content) ? (
                <a
                  href={submission.content}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
                >
                  {submission.content}
                </a>
              ) : (
                <p className="whitespace-pre-wrap text-stone-900 dark:text-white">
                  {submission.content}
                </p>
              )}
            </div>
          </div>
        )}

        {submission.fileUrl && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-stone-500">Attached File</h4>
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Download className="h-4 w-4" />
              Download File
            </a>
          </div>
        )}

        {!submission.content && !submission.fileUrl && (
          <div className="mt-4 rounded-lg bg-stone-50 p-8 text-center dark:bg-stone-800">
            <FileText className="mx-auto h-12 w-12 text-stone-400" />
            <p className="mt-2 text-stone-500">No submission content</p>
          </div>
        )}
      </div>

      {/* Grading Form */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-stone-900 dark:text-white">
            {submission.status === "graded" ? "Grade Details" : "Enter Grade"}
          </h3>
          {submission.status === "graded" && !editingGrade && (
            <button
              onClick={() => setEditingGrade(true)}
              className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Edit Grade
            </button>
          )}
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
              Score (out of {assignment.maxScore})
            </label>
            <input
              type="number"
              min="0"
              max={assignment.maxScore}
              value={score}
              onChange={(e) => setScore(e.target.value)}
              disabled={submission.status === "graded" && !editingGrade}
              className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:disabled:bg-stone-900"
              placeholder="Enter score"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
              Feedback (Optional)
            </label>
            <textarea
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              disabled={submission.status === "graded" && !editingGrade}
              className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:disabled:bg-stone-900"
              placeholder="Enter feedback for the learner..."
            />
          </div>

          {(submission.status !== "graded" || editingGrade) && (
            <div className="flex items-center justify-end gap-3">
              {editingGrade && (
                <button
                  onClick={() => {
                    setEditingGrade(false);
                    setScore(submission.score?.toString() || "");
                    setFeedback(submission.feedback || "");
                  }}
                  className="text-sm text-stone-500 hover:text-stone-700"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={handleSubmitGrade}
                disabled={submitting || !score}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-6 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : editingGrade ? "Update Grade" : "Submit Grade"}
              </button>
            </div>
          )}

          {submission.status === "graded" && !editingGrade && submission.gradedAt && (
            <p className="text-sm text-stone-500">
              Graded on {new Date(submission.gradedAt).toLocaleString()}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
