"use client";

import {
  BookOpen,
  Clock,
  ChevronRight,
  Users,
  CheckCircle2,
} from "lucide-react";

interface CourseCardProps {
  id: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  duration: string;
  moduleCount: number;
  progress: number;
  status: "active" | "upcoming" | "completed";
  cohortName?: string;
  mentorName?: string;
  onClick?: () => void;
}

export function CourseCard({
  id,
  title,
  description,
  thumbnailUrl,
  duration,
  moduleCount,
  progress,
  status,
  cohortName,
  mentorName,
  onClick,
}: CourseCardProps) {
  const getStatusBadge = () => {
    const styles = {
      active: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      upcoming: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
      completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    };
    const labels = {
      active: "In Progress",
      upcoming: "Upcoming",
      completed: "Completed",
    };
    return (
      <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <button
      onClick={onClick}
      className="group w-full rounded-xl border border-stone-200 bg-white text-left transition-all hover:border-stone-300 hover:shadow-lg dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden rounded-t-xl bg-stone-100 dark:bg-stone-800">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={title}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen className="h-12 w-12 text-stone-300 dark:text-stone-600" />
          </div>
        )}
        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-stone-200/80 dark:bg-stone-700/80">
          <div
            className="h-full bg-neutral-900 transition-all dark:bg-neutral-100"
            style={{ width: `${progress}%` }}
          />
        </div>
        {/* Status Badge Overlay */}
        {status === "completed" && (
          <div className="absolute right-3 top-3">
            <div className="flex items-center gap-1 rounded-full bg-green-500 px-2 py-1 text-xs font-medium text-white">
              <CheckCircle2 className="h-3 w-3" />
              Complete
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-2 flex items-start justify-between">
          {getStatusBadge()}
          <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {progress}%
          </span>
        </div>

        <h3 className="mb-2 line-clamp-2 text-lg font-semibold text-neutral-900 group-hover:text-stone-700 dark:text-neutral-100 dark:group-hover:text-stone-300">
          {title}
        </h3>

        {description && (
          <p className="mb-4 line-clamp-2 text-sm text-stone-500 dark:text-stone-400">
            {description}
          </p>
        )}

        <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {duration}
            </span>
            <span className="flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              {moduleCount} modules
            </span>
          </div>
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </div>

        {/* Cohort Info */}
        {(cohortName || mentorName) && (
          <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4 dark:border-stone-800">
            {mentorName && (
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-200 dark:bg-stone-700">
                  <Users className="h-3 w-3 text-stone-500" />
                </div>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {mentorName}
                </span>
              </div>
            )}
            {cohortName && (
              <span className="text-xs text-stone-400 dark:text-stone-500">
                {cohortName}
              </span>
            )}
          </div>
        )}
      </div>
    </button>
  );
}

export default CourseCard;
