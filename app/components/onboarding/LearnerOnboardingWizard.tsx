"use client";

import { useState, useEffect } from "react";

interface LearnerOnboardingWizardProps {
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
    title: "Access Your Courses",
    icon: (
      <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
    iconBg: "bg-blue-50 dark:bg-blue-900/20",
  },
  {
    title: "Attend Live Sessions",
    icon: (
      <svg className="h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
      </svg>
    ),
    iconBg: "bg-purple-50 dark:bg-purple-900/20",
  },
  {
    title: "Assignments & Assessments",
    icon: (
      <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.03 0 1.9.693 2.166 1.638m-7.377 12.481A2.247 2.247 0 119 12.012h.008c.014 0 .028.006.038.017L9 16.119zm0-5.359a2.247 2.247 0 110-4.496H9c.014 0 .028.006.038.017L9 10.76z" />
      </svg>
    ),
    iconBg: "bg-green-50 dark:bg-green-900/20",
  },
];

export default function LearnerOnboardingWizard({
  isOpen,
  onClose,
  onComplete,
  userName,
}: LearnerOnboardingWizardProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("lms_learner_tour_completed", "true");
    }
    onClose();
  };

  const handleFinish = async () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("lms_learner_tour_completed", "true");
    }
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
    } catch {
      // non-blocking
    }
    onComplete();
  };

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
                Let&apos;s take a quick tour of your learning dashboard.
                You&apos;ll learn how to access your courses, attend live classes, and track your progress.
              </p>
              <button
                onClick={() => {
                  if (typeof window !== "undefined") {
                    localStorage.setItem("lms_learner_tour_completed", "true");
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
                Your Courses & Modules
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Access all your learning materials, watch recorded videos, and read course documents at your own pace.
              </p>
              <div className="mx-auto mt-4 max-w-md text-left">
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-blue-500">&#10003;</span>
                    Go to the <span className="font-medium">Courses</span> tab to view your enrolled courses.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-blue-500">&#10003;</span>
                    Track your completion status for each module and content item.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-blue-500">&#10003;</span>
                    Watch lessons, view links, and read resources anytime.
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

          {/* Step 3 — Live Sessions */}
          {step === 2 && (
            <div className="text-center">
              <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${STEPS[2].iconBg}`}>
                {STEPS[2].icon}
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                Live Classes & Sessions
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Join live webinars, ask questions, and attend scheduled classes.
              </p>
              <div className="mx-auto mt-4 max-w-md text-left">
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-purple-500">&#10003;</span>
                    Check upcoming classes in the <span className="font-medium">Sessions</span> or <span className="font-medium">Calendar</span> tab.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-purple-500">&#10003;</span>
                    Click the <span className="font-medium">Join Session</span> button to enter class directly.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-purple-500">&#10003;</span>
                    Keep an eye on attendance rates to stay eligible for certificates.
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

          {/* Step 4 — Tasks & Tests */}
          {step === 3 && (
            <div className="text-center">
              <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${STEPS[3].iconBg}`}>
                {STEPS[3].icon}
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                Assignments & Assessments
              </h2>
              <p className="mt-3 text-stone-500 dark:text-stone-400">
                Submit assignments on time and test your understanding with assessments to unlock certificates.
              </p>
              <div className="mx-auto mt-4 max-w-md text-left">
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-500">&#10003;</span>
                    Check pending tasks in the <span className="font-medium">Assignments</span> tab.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-500">&#10003;</span>
                    Submit homework before the due date to receive feedback and grades.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-500">&#10003;</span>
                    Complete quizzes and exams in the <span className="font-medium">Assessments</span> tab.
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
