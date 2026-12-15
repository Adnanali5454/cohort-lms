"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  FileQuestion,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Flag,
  Trophy,
  RotateCcw,
} from "lucide-react";

interface Question {
  id: string;
  questionText: string;
  type: string;
  options: string[] | null;
  points: number;
  order: number;
}

interface AttemptAnswer {
  questionId: string;
  answer: string | string[];
}

interface PastAttempt {
  id: string;
  attemptNumber: number;
  score: number | null;
  totalPoints: number;
  percentage: number | null;
  passed: boolean | null;
  startedAt: string;
  submittedAt: string | null;
  timeSpent: number | null;
}

interface Assessment {
  id: string;
  title: string;
  description: string | null;
  type: string;
  duration: number;
  passingScore: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  showResults: boolean;
  questionCount: number;
  totalPoints: number;
  cohort: { id: string; name: string };
  course: { id: string; title: string };
  status: string;
  available: boolean;
  availabilityMessage: string;
  canAttempt: boolean;
  attemptsUsed: number;
  inProgressAttempt: {
    id: string;
    startedAt: string;
    timeRemaining: number;
  } | null;
  bestAttempt: {
    id: string;
    score: number | null;
    percentage: number | null;
    passed: boolean | null;
    submittedAt: string | null;
  } | null;
  pastAttempts: PastAttempt[];
}

interface AttemptData {
  attemptId: string;
  questions: Question[];
  timeRemaining: number;
  startedAt: string;
}

interface SubmitResult {
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  timeSpent: number;
}

export default function LearnerAssessmentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "quiz" | "results">("overview");

  // Quiz state
  const [attemptData, setAttemptData] = useState<AttemptData | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, string | string[]>>(new Map());
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(new Set());
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    async function fetchAssessment() {
      try {
        const res = await fetch(`/api/learner/assessments/${assessmentId}`);
        if (res.ok) {
          const data = await res.json();
          setAssessment(data);

          // If there's an in-progress attempt, load it
          if (data.inProgressAttempt) {
            await resumeAttempt(data.inProgressAttempt.id);
          }
        }
      } catch (error) {
        console.error("Failed to fetch assessment:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAssessment();
  }, [assessmentId]);

  // Timer effect
  useEffect(() => {
    if (activeTab !== "quiz" || !attemptData || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Auto-submit when time runs out
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTab, attemptData, timeRemaining]);

  const resumeAttempt = async (attemptId: string) => {
    try {
      const res = await fetch(`/api/learner/assessments/${assessmentId}/attempt?attemptId=${attemptId}`);
      if (res.ok) {
        const data = await res.json();
        setAttemptData(data);
        setTimeRemaining(data.timeRemaining);
        setActiveTab("quiz");
      }
    } catch (error) {
      console.error("Failed to resume attempt:", error);
    }
  };

  const handleStartAttempt = async () => {
    setStarting(true);
    try {
      const res = await fetch(`/api/learner/assessments/${assessmentId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });

      if (res.ok) {
        const data = await res.json();
        setAttemptData(data);
        setTimeRemaining(data.timeRemaining);
        setCurrentQuestionIndex(0);
        setAnswers(new Map());
        setFlaggedQuestions(new Set());
        setActiveTab("quiz");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to start assessment");
      }
    } catch (error) {
      console.error("Failed to start attempt:", error);
      alert("Failed to start assessment");
    } finally {
      setStarting(false);
    }
  };

  const handleAnswerChange = (questionId: string, answer: string | string[]) => {
    setAnswers((prev) => new Map(prev).set(questionId, answer));
  };

  const toggleFlag = (questionId: string) => {
    setFlaggedQuestions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  const handleSubmit = async () => {
    if (!attemptData) return;

    const confirmed = timeRemaining > 0
      ? window.confirm("Are you sure you want to submit? You still have time remaining.")
      : true;

    if (!confirmed) return;

    setSubmitting(true);
    try {
      const answersArray: AttemptAnswer[] = [];
      answers.forEach((answer, questionId) => {
        answersArray.push({ questionId, answer });
      });

      const res = await fetch(`/api/learner/assessments/${assessmentId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          attemptId: attemptData.attemptId,
          answers: answersArray,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setSubmitResult(result);
        setActiveTab("results");

        // Refresh assessment data
        const assessmentRes = await fetch(`/api/learner/assessments/${assessmentId}`);
        if (assessmentRes.ok) {
          setAssessment(await assessmentRes.json());
        }
      } else {
        const error = await res.json();
        alert(error.error || "Failed to submit assessment");
      }
    } catch (error) {
      console.error("Failed to submit:", error);
      alert("Failed to submit assessment");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900" />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Assessment not found
          </h2>
          <button
            onClick={() => router.push("/learner/assessments")}
            className="mt-4 text-blue-600 hover:underline dark:text-blue-400"
          >
            Back to Assessments
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = attemptData?.questions[currentQuestionIndex];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="-mx-4 -mt-6 border-b border-stone-200 bg-white px-4 py-4 dark:border-stone-800 dark:bg-stone-900 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push("/learner/assessments")}
                className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <ArrowLeft className="h-5 w-5 text-stone-500" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {assessment.title}
                </h1>
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  {assessment.course.title} • {assessment.cohort.name}
                </p>
              </div>
            </div>

            {activeTab === "quiz" && (
              <div
                className={`flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-lg font-bold ${
                  timeRemaining < 60
                    ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    : timeRemaining < 300
                    ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                    : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                }`}
              >
                <Clock className="h-5 w-5" />
                {formatTime(timeRemaining)}
              </div>
            )}
          </div>
      </div>

      {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Assessment Info Card */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Assessment Details
              </h2>

              {assessment.description && (
                <p className="mb-6 text-stone-600 dark:text-stone-400">
                  {assessment.description}
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Questions</p>
                  <p className="mt-1 text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    {assessment.questionCount}
                  </p>
                </div>
                <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Duration</p>
                  <p className="mt-1 text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    {assessment.duration} min
                  </p>
                </div>
                <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Passing Score</p>
                  <p className="mt-1 text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    {assessment.passingScore}%
                  </p>
                </div>
                <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Attempts</p>
                  <p className="mt-1 text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    {assessment.attemptsUsed} / {assessment.maxAttempts}
                  </p>
                </div>
              </div>
            </div>

            {/* Best Score Card */}
            {assessment.bestAttempt && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                      Your Best Score
                    </h2>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      Submitted {formatDate(assessment.bestAttempt.submittedAt!)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`rounded-full px-4 py-2 text-2xl font-bold ${
                        assessment.bestAttempt.passed
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }`}
                    >
                      {assessment.bestAttempt.percentage}%
                    </div>
                    {assessment.bestAttempt.passed && (
                      <Trophy className="h-8 w-8 text-yellow-500" />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Start Button */}
            {assessment.canAttempt && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <div className="text-center">
                  {assessment.inProgressAttempt ? (
                    <>
                      <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500" />
                      <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                        You have an attempt in progress
                      </h3>
                      <p className="mt-2 text-stone-500 dark:text-stone-400">
                        Started {formatDate(assessment.inProgressAttempt.startedAt)}
                      </p>
                      <button
                        onClick={() => resumeAttempt(assessment.inProgressAttempt!.id)}
                        className="mt-4 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
                      >
                        Resume Attempt
                      </button>
                    </>
                  ) : (
                    <>
                      <FileQuestion className="mx-auto h-12 w-12 text-stone-400" />
                      <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                        Ready to begin?
                      </h3>
                      <p className="mt-2 text-stone-500 dark:text-stone-400">
                        You have {assessment.maxAttempts - assessment.attemptsUsed} attempt(s) remaining.
                        Once you start, you will have {assessment.duration} minutes to complete.
                      </p>
                      <button
                        onClick={handleStartAttempt}
                        disabled={starting}
                        className="mt-4 rounded-lg bg-neutral-900 px-6 py-3 font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                      >
                        {starting ? "Starting..." : "Start Assessment"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {!assessment.canAttempt && !assessment.available && (
              <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6 dark:border-yellow-900 dark:bg-yellow-900/20">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                  <p className="text-yellow-800 dark:text-yellow-300">
                    {assessment.availabilityMessage}
                  </p>
                </div>
              </div>
            )}

            {/* Past Attempts */}
            {assessment.pastAttempts.length > 0 && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Previous Attempts
                </h2>
                <div className="space-y-3">
                  {assessment.pastAttempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700"
                    >
                      <div className="flex items-center gap-4">
                        {attempt.passed ? (
                          <CheckCircle2 className="h-6 w-6 text-green-500" />
                        ) : (
                          <XCircle className="h-6 w-6 text-red-500" />
                        )}
                        <div>
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            Attempt #{attempt.attemptNumber}
                          </p>
                          <p className="text-sm text-stone-500 dark:text-stone-400">
                            {formatDate(attempt.submittedAt!)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-lg font-bold ${
                            attempt.passed
                              ? "text-green-600 dark:text-green-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {attempt.percentage}%
                        </p>
                        <p className="text-sm text-stone-500 dark:text-stone-400">
                          {attempt.score}/{attempt.totalPoints} points
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quiz Tab */}
        {activeTab === "quiz" && attemptData && currentQuestion && (
          <div className="space-y-6">
            {/* Question Navigator */}
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex flex-wrap gap-2">
                {attemptData.questions.map((q, idx) => {
                  const isAnswered = answers.has(q.id);
                  const isFlagged = flaggedQuestions.has(q.id);
                  const isCurrent = idx === currentQuestionIndex;

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(idx)}
                      className={`relative flex h-10 w-10 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                        isCurrent
                          ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                          : isAnswered
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <Flag className="absolute -right-1 -top-1 h-3 w-3 text-yellow-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Card */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-stone-500 dark:text-stone-400">
                  Question {currentQuestionIndex + 1} of {attemptData.questions.length}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    {currentQuestion.points} point{currentQuestion.points !== 1 ? "s" : ""}
                  </span>
                  <button
                    onClick={() => toggleFlag(currentQuestion.id)}
                    className={`rounded-lg p-2 transition-colors ${
                      flaggedQuestions.has(currentQuestion.id)
                        ? "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
                        : "hover:bg-stone-100 text-stone-400 dark:hover:bg-stone-800"
                    }`}
                    title="Flag for review"
                  >
                    <Flag className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <h3 className="mb-6 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                {currentQuestion.questionText}
              </h3>

              {/* Answer Input */}
              <div className="space-y-3">
                {currentQuestion.type === "multiple_choice" && currentQuestion.options && (
                  currentQuestion.options.map((option, optIdx) => (
                    <label
                      key={optIdx}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors ${
                        answers.get(currentQuestion.id) === option
                          ? "border-neutral-900 bg-neutral-50 dark:border-neutral-100 dark:bg-stone-800"
                          : "border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        value={option}
                        checked={answers.get(currentQuestion.id) === option}
                        onChange={() => handleAnswerChange(currentQuestion.id, option)}
                        className="h-4 w-4"
                      />
                      <span className="text-neutral-900 dark:text-neutral-100">{option}</span>
                    </label>
                  ))
                )}

                {currentQuestion.type === "true_false" && (
                  ["True", "False"].map((option) => (
                    <label
                      key={option}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors ${
                        answers.get(currentQuestion.id) === option
                          ? "border-neutral-900 bg-neutral-50 dark:border-neutral-100 dark:bg-stone-800"
                          : "border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        value={option}
                        checked={answers.get(currentQuestion.id) === option}
                        onChange={() => handleAnswerChange(currentQuestion.id, option)}
                        className="h-4 w-4"
                      />
                      <span className="text-neutral-900 dark:text-neutral-100">{option}</span>
                    </label>
                  ))
                )}

                {currentQuestion.type === "multiple_select" && currentQuestion.options && (
                  currentQuestion.options.map((option, optIdx) => {
                    const currentAnswers = (answers.get(currentQuestion.id) as string[]) || [];
                    const isSelected = currentAnswers.includes(option);

                    return (
                      <label
                        key={optIdx}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors ${
                          isSelected
                            ? "border-neutral-900 bg-neutral-50 dark:border-neutral-100 dark:bg-stone-800"
                            : "border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            const newAnswers = isSelected
                              ? currentAnswers.filter((a) => a !== option)
                              : [...currentAnswers, option];
                            handleAnswerChange(currentQuestion.id, newAnswers);
                          }}
                          className="h-4 w-4"
                        />
                        <span className="text-neutral-900 dark:text-neutral-100">{option}</span>
                      </label>
                    );
                  })
                )}

                {currentQuestion.type === "short_answer" && (
                  <input
                    type="text"
                    value={(answers.get(currentQuestion.id) as string) || ""}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                    placeholder="Type your answer here..."
                    className="w-full rounded-lg border border-stone-200 bg-white px-4 py-3 text-neutral-900 placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:focus:border-neutral-100"
                  />
                )}

                {currentQuestion.type === "essay" && (
                  <textarea
                    value={(answers.get(currentQuestion.id) as string) || ""}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                    placeholder="Type your answer here..."
                    rows={6}
                    className="w-full rounded-lg border border-stone-200 bg-white px-4 py-3 text-neutral-900 placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:focus:border-neutral-100"
                  />
                )}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 text-stone-600 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
              >
                <ChevronLeft className="h-5 w-5" />
                Previous
              </button>

              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-lg bg-green-600 px-6 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Assessment"}
              </button>

              <button
                onClick={() =>
                  setCurrentQuestionIndex((prev) =>
                    Math.min(attemptData.questions.length - 1, prev + 1)
                  )
                }
                disabled={currentQuestionIndex === attemptData.questions.length - 1}
                className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 text-stone-600 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
              >
                Next
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* Results Tab */}
        {activeTab === "results" && submitResult && (
          <div className="space-y-6">
            <div className="rounded-xl border border-stone-200 bg-white p-8 text-center dark:border-stone-800 dark:bg-stone-900">
              {submitResult.passed ? (
                <>
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                    <Trophy className="h-10 w-10 text-green-600 dark:text-green-400" />
                  </div>
                  <h2 className="mt-6 text-2xl font-bold text-green-600 dark:text-green-400">
                    Congratulations!
                  </h2>
                  <p className="mt-2 text-stone-600 dark:text-stone-400">
                    You passed the assessment!
                  </p>
                </>
              ) : (
                <>
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                    <XCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
                  </div>
                  <h2 className="mt-6 text-2xl font-bold text-red-600 dark:text-red-400">
                    Not Quite
                  </h2>
                  <p className="mt-2 text-stone-600 dark:text-stone-400">
                    You didn't reach the passing score this time.
                  </p>
                </>
              )}

              <div className="mt-8 flex justify-center gap-8">
                <div>
                  <p className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">
                    {submitResult.percentage}%
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">Your Score</p>
                </div>
                <div className="border-l border-stone-200 pl-8 dark:border-stone-700">
                  <p className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">
                    {submitResult.score}/{submitResult.totalPoints}
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">Points Earned</p>
                </div>
                <div className="border-l border-stone-200 pl-8 dark:border-stone-700">
                  <p className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">
                    {Math.floor(submitResult.timeSpent / 60)}:{(submitResult.timeSpent % 60).toString().padStart(2, "0")}
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">Time Spent</p>
                </div>
              </div>

              <div className="mt-8 flex justify-center gap-4">
                <button
                  onClick={() => router.push("/learner/assessments")}
                  className="rounded-lg border border-stone-200 px-6 py-2 font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                >
                  Back to Assessments
                </button>
                {assessment && assessment.attemptsUsed < assessment.maxAttempts && (
                  <button
                    onClick={() => {
                      setSubmitResult(null);
                      setAttemptData(null);
                      setActiveTab("overview");
                    }}
                    className="flex items-center gap-2 rounded-lg bg-neutral-900 px-6 py-2 font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Try Again
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
