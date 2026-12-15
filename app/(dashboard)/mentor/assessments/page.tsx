import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Assessments | Mentor Dashboard",
};

export default function MentorAssessmentsPage() {
  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex flex-col space-y-2 lg:flex-row lg:items-center lg:justify-between lg:space-y-0">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Assessments
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Create, manage, and grade assessments for your cohorts.
          </p>
        </div>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-12 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
        <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          No assessments module active
        </h3>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
          We are currently implementing the new Assessment Management Pipeline. Check back soon!
        </p>
      </div>
    </div>
  );
}
