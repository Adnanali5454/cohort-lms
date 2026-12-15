"use client";

import { ExternalLink } from "lucide-react";
import { canShowJoinButton } from "@/app/lib/session-status";

interface Props {
  meetingLink: string | null | undefined;
  hasPendingFeedback: boolean;
  isLive?: boolean;
  /** Visual size variant — "sm" for session list rows, "md" for cohort detail */
  size?: "sm" | "md";
  label?: string;
  /** Session ID used to record attendance when the learner joins */
  sessionId?: string;
  /**
   * Session start time (ISO string or Date). When provided alongside
   * `durationMinutes`, the button hides itself once the session is past
   * `end + JOIN_BUTTON_GRACE_MS` (BT-273 extended the grace from 0 → 1h).
   */
  scheduledAt?: string | Date | null;
  /** Session duration in minutes. Pair with `scheduledAt`. */
  durationMinutes?: number | null;
  /**
   * 'cohort' | 'review'. For review sessions the pending-feedback gate is
   * skipped — they're 1-on-1, so the previous-session feedback dependency
   * we use for cohort sessions doesn't apply here.
   */
  sessionType?: string;
}

/**
 * Join button used across all learner session surfaces.
 *
 * - Past end time:        returns null (no Join button after session ends)
 * - Live sessions:        always enabled regardless of pending feedback
 * - No meeting link:      disabled, tooltip "Meeting link not available yet"
 * - Feedback pending:     disabled, tooltip prompting feedback submission
 * - Otherwise:            enabled <a> tag that opens the meeting link
 */
function recordAttendance(sessionId: string) {
  fetch("/api/learner/attendance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  }).catch(() => {
    // Fire-and-forget: attendance failure should not block joining
  });
}

export function JoinButton({
  meetingLink,
  hasPendingFeedback,
  isLive = false,
  size = "sm",
  label,
  sessionId,
  scheduledAt,
  durationMinutes,
  sessionType,
}: Props) {
  // Hide entirely once the Join grace window has elapsed (BT-273).
  if (scheduledAt && typeof durationMinutes === "number") {
    // eslint-disable-next-line react-hooks/purity
    if (!canShowJoinButton({ scheduledAt, duration: durationMinutes, status: "scheduled" })) {
      return null;
    }
  }

  // Review sessions are 1-on-1 — the cohort feedback gate doesn't apply.
  const isReview = sessionType === "review";
  const feedbackBlocked = !isReview && hasPendingFeedback && !isLive;
  const isDisabled = !meetingLink || feedbackBlocked;

  const tooltipText = !meetingLink
    ? "Meeting link not available yet"
    : feedbackBlocked
    ? "Please submit feedback for your previous session to join"
    : null;

  const buttonLabel = label ?? (isLive ? "Join Now" : "Join");

  const sizeClasses =
    size === "md"
      ? "px-4 py-2 text-sm gap-1.5"
      : "px-3 py-1.5 text-xs gap-1.5";

  const iconSize = size === "md" ? "h-4 w-4" : "h-3 w-3";

  const activeClasses = isLive
    ? "bg-green-600 hover:bg-green-700 text-white"
    : "bg-stone-900 hover:bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200";

  const disabledClasses =
    "bg-stone-200 text-stone-400 cursor-not-allowed dark:bg-stone-700 dark:text-stone-500";

  const baseClasses = `inline-flex shrink-0 items-center font-semibold rounded-lg transition-colors ${sizeClasses}`;

  if (isDisabled) {
    return (
      <span className="relative overflow-visible group/join-tooltip">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className={`${baseClasses} ${disabledClasses}`}
        >
          <ExternalLink className={iconSize} />
          {buttonLabel}
        </button>
        {tooltipText && (
          <span
            role="tooltip"
            className="
              pointer-events-none absolute right-full top-1/2 -translate-y-1/2 mr-2 z-50
              max-w-[220px] w-max whitespace-normal break-words
              rounded-lg bg-stone-900 px-3 py-1.5
              text-center text-xs leading-snug text-white opacity-0
              transition-opacity duration-150
              group-hover/join-tooltip:opacity-100
              dark:bg-stone-700
            "
          >
            {tooltipText}
          </span>
        )}
      </span>
    );
  }

  return (
    <a
      href={meetingLink!}
      target="_blank"
      rel="noopener noreferrer"
      className={`${baseClasses} ${activeClasses}`}
      onClick={() => { if (sessionId) recordAttendance(sessionId); }}
    >
      <ExternalLink className={iconSize} />
      {buttonLabel}
    </a>
  );
}
