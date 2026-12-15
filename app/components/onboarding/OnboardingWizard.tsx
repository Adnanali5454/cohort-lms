"use client";

import { useState, useEffect } from "react";

interface OnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  userName: string;
}

const STEPS = [
  {
    title: "Welcome to Cohort LMS OS",
    icon: (
      <svg className="h-8 w-8 text-amber-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
      </svg>
    ),
    iconBg: "bg-amber-50 dark:bg-amber-900/20",
  },
  {
    title: "Create Courses",
    icon: (
      <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
    iconBg: "bg-blue-50 dark:bg-blue-900/20",
  },
  {
    title: "Manage Cohorts",
    icon: (
      <svg className="h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
      </svg>
    ),
    iconBg: "bg-purple-50 dark:bg-purple-900/20",
  },
  {
    title: "Assign Mentors & Track Progress",
    icon: (
      <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
    iconBg: "bg-green-50 dark:bg-green-900/20",
  },
];

export default function OnboardingWizard({
  isOpen,
  onClose,
  onComplete,
  userName,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("lms_tour_completed", "true");
    }
    onClose();
  };

  const handleFinish = async () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("lms_tour_completed", "true");
    }
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
    } catch {
      // non-blocking — don't prevent closing the wizard
    }
    onComplete();
  };

  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Card */}
      <div className="relative mx-4 w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-neutral-900">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-neutral-800 dark:hover:text-stone-300"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Step dots */}
        <div className="flex justify-center gap-2 pt-6">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-2 w-2 rounded-full transition-colors ${
                i <= step
                  ? "bg-neutral-900 dark:bg-white"
                  : "bg-stone-200 dark:bg-neutral-700"
              }`}
            />
          ))}
        </div>

        <div className="p-6 pt-4">
          {/* Step 1 — Welcome */}
          {step === 0 && (
            <div className="text-center">
              <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${STEPS[0].iconBg}`}>
                {STEPS[0].icon}
              </div>
              <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">
                Welcome, {userName}!
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Let&apos;s take a quick tour of your admin dashboard.
                You&apos;ll learn how to set up courses, manage cohorts, and track your learners.
              </p>
              <button
                onClick={() => {
                  if (typeof window !== "undefined") {
                    localStorage.setItem("lms_tour_completed", "true");
                  }
                  setStep(1);
                }}
                className="mt-6 rounded-lg bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
              >
                Start Tour
              </button>
            </div>
          )}

          {/* Step 2 — Courses */}
          {step === 1 && (
            <div className="text-center">
              <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${STEPS[1].iconBg}`}>
                {STEPS[1].icon}
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                Create Courses
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Courses are the foundation of your LMS. Each course can have multiple modules, assignments, and assessments.
              </p>
              <div className="mx-auto mt-4 max-w-md text-left">
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-blue-500">&#10003;</span>
                    Go to <span className="font-medium">Courses</span> tab and click <span className="font-medium">Create Course</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-blue-500">&#10003;</span>
                    Add modules with video, text, or live session content
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-blue-500">&#10003;</span>
                    Publish when ready to make it available for cohorts
                  </li>
                </ul>
              </div>
              <div className="mt-6 flex justify-between">
                <button
                  onClick={() => setStep(0)}
                  className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 dark:border-neutral-700 dark:text-stone-400 dark:hover:bg-neutral-800"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(2)}
                  className="rounded-lg bg-neutral-900 px-6 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {/* Step 3 — Cohorts */}
          {step === 2 && (
            <div className="text-center">
              <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${STEPS[2].iconBg}`}>
                {STEPS[2].icon}
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                Manage Cohorts
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Cohorts (batches) are groups of learners enrolled in a course with a defined schedule.
              </p>
              <div className="mx-auto mt-4 max-w-md text-left">
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-purple-500">&#10003;</span>
                    Go to <span className="font-medium">Cohorts</span> tab and click <span className="font-medium">Create Cohort</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-purple-500">&#10003;</span>
                    Link a course, set start/end dates, and assign a mentor
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-purple-500">&#10003;</span>
                    Add learners individually or invite them via email
                  </li>
                </ul>
              </div>
              <div className="mt-6 flex justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 dark:border-neutral-700 dark:text-stone-400 dark:hover:bg-neutral-800"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="rounded-lg bg-neutral-900 px-6 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {/* Step 4 — Mentors & Reports */}
          {step === 3 && (
            <div className="text-center">
              <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${STEPS[3].iconBg}`}>
                {STEPS[3].icon}
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                Assign Mentors & Track Progress
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Add mentors to guide your cohorts and use the Reports tab to monitor learner progress, attendance, and placements.
              </p>
              <div className="mx-auto mt-4 max-w-md text-left">
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-500">&#10003;</span>
                    Add mentors from the <span className="font-medium">Users</span> tab with the Mentor role
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-500">&#10003;</span>
                    View completion rates, attendance, and feedback in <span className="font-medium">Reports</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-500">&#10003;</span>
                    Track placement outcomes in the <span className="font-medium">Placements</span> tab
                  </li>
                </ul>
              </div>
              <div className="mt-6 flex justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 dark:border-neutral-700 dark:text-stone-400 dark:hover:bg-neutral-800"
                >
                  Back
                </button>
                <button
                  onClick={handleFinish}
                  className="rounded-lg bg-neutral-900 px-6 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
