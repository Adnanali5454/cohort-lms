"use client";

import { useState, useEffect, useRef } from "react";
import { X, Video, ExternalLink, Search, Mail, Plus, ChevronDown } from "lucide-react";
import type { Session } from "@/app/lib/store";
import {
  type MeetingProvider,
  getProviderName,
} from "@/app/lib/meeting";

interface CohortOption {
  id: string;
  name: string;
}

interface Invitee {
  email: string;
  name?: string;
}

// Format a Date as a "YYYY-MM-DDTHH:mm" string in the user's local timezone,
// suitable for the value of an <input type="datetime-local">. Using
// toISOString() here would emit UTC and shift the displayed time by the
// user's UTC offset, which is why edited sessions previously showed the
// wrong hour.
function formatLocalDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

interface SessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
  session?: Session | null;
  cohorts: CohortOption[];
  defaultCohortId?: string;
  defaultDate?: string; // ISO date string for pre-filling from calendar click
  title?: string;
}

export function SessionModal({
  isOpen,
  onClose,
  onSubmit,
  session,
  cohorts,
  defaultCohortId,
  defaultDate,
  title = "Schedule Session",
}: SessionModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    scheduledAt: "",
    duration: "",
    meetingLink: "",
    meetingProvider: "" as MeetingProvider | "",
    status: "scheduled" as Session["status"],
    sendScheduleEmail: true,
    sendReminder: true,
  });
  const [selectedCohortIds, setSelectedCohortIds] = useState<string[]>([]);
  const [invitees, setInvitees] = useState<Invitee[]>([]);
  const [inviteeInput, setInviteeInput] = useState("");
  const [cohortSearch, setCohortSearch] = useState("");
  const [showCohortDropdown, setShowCohortDropdown] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showFallbackLink, setShowFallbackLink] = useState(false);
  // Single-flight guard: prevents double-creating the session (and its Zoho/Zoom/Google meeting)
  // when an impatient user double-clicks the submit button on a slow network.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [providerConfig, setProviderConfig] = useState<Record<string, boolean>>({
    google_meet: false,
    zoom: false,
    zoho: false,
    custom: true,
  });
  const cohortDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session) {
      const scheduledDate = new Date(session.scheduledAt);
      // datetime-local inputs are LOCAL-time strings ("YYYY-MM-DDTHH:mm").
      // toISOString() returns UTC — feeding that into the input shifts the
      // displayed time by the user's UTC offset (e.g. IST sessions appear
      // 5h30m earlier). Format from local-time getters instead.
      const localDateTime = formatLocalDateTime(scheduledDate);
      setFormData({
        title: session.title,
        description: session.description || "",
        scheduledAt: localDateTime,
        duration: String(session.duration),
        meetingLink: session.meetingLink || "",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        meetingProvider: ((session as any).meetingProvider as MeetingProvider) || "",
        status: session.status,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        sendScheduleEmail: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        sendReminder: (session as any).sendReminder !== false,
      });
      // Extract cohort IDs from session
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sc = (session as any).sessionCohorts;
      if (sc?.length) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setSelectedCohortIds(sc.map((s: any) => s.cohort?.id || s.cohortId));
      } else if (session.cohortId) {
        setSelectedCohortIds([session.cohortId]);
      }
      // Extract invitees
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const inv = (session as any).invitees;
      if (inv?.length) {
        setInvitees(inv.map((i: Invitee) => ({ email: i.email, name: i.name })));
      } else {
        setInvitees([]);
      }
    } else {
      const initCohortIds: string[] = [];

      // Pre-fill date from calendar click — same local-time formatting as
      // the edit path so the user sees the right hour in their timezone.
      let scheduledAt = "";
      if (defaultDate) {
        const d = new Date(defaultDate);
        d.setHours(10, 0, 0, 0);
        scheduledAt = formatLocalDateTime(d);
      }

      // Default to first configured auto-generate provider
      const defaultProvider = providerConfig.zoho
        ? "zoho"
        : providerConfig.zoom
          ? "zoom"
          : providerConfig.google_meet
            ? "google_meet"
            : "custom";

      setFormData({
        title: "",
        description: "",
        scheduledAt,
        duration: "60",
        meetingLink: "",
        meetingProvider: defaultProvider as MeetingProvider,
        status: "scheduled",
        sendScheduleEmail: true,
        sendReminder: true,
      });
      setSelectedCohortIds(initCohortIds);
      setInvitees([]);
    }
    setInviteeInput("");
    setCohortSearch("");
    setErrors({});
  }, [session, isOpen, cohorts, defaultCohortId, defaultDate, providerConfig]);

  // Fetch configured meeting providers
  useEffect(() => {
    fetch("/api/sessions/providers")
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (data && typeof data === "object") setProviderConfig(data);
      })
      .catch(() => {});
  }, []);

  // Close cohort dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (cohortDropdownRef.current && !cohortDropdownRef.current.contains(e.target as Node)) {
        setShowCohortDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (selectedCohortIds.length === 0) newErrors.cohorts = "Select at least one cohort";
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.scheduledAt) newErrors.scheduledAt = "Date and time is required";
    if (!formData.duration) newErrors.duration = "Duration is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isAutoProvider =
    (formData.meetingProvider === "zoom" && providerConfig.zoom) ||
    (formData.meetingProvider === "zoho" && providerConfig.zoho) ||
    (formData.meetingProvider === "google_meet" && providerConfig.google_meet);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // guard against double-clicks
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: formData.title,
        description: formData.description || undefined,
        scheduledAt: new Date(formData.scheduledAt).toISOString(),
        duration: parseInt(formData.duration, 10) || 60,
        cohortIds: selectedCohortIds,
        cohortId: selectedCohortIds[0], // backward compat
        // When auto-generate provider is selected, don't send manual link
        meetingLink: formData.meetingLink || null,
        meetingProvider: formData.meetingProvider || undefined,
        invitees: invitees.length > 0 ? invitees : undefined,
        sendScheduleEmail: formData.sendScheduleEmail,
        sendReminder: formData.sendReminder,
        ...(session ? { status: formData.status } : {}),
      });
      onClose();
    } catch (err) {
      // Parent surfaces the error via toast/alert. Keep the modal open so the
      // user can fix the issue (e.g. duplicate session, invalid cohort) and
      // retry without losing what they typed.
      console.error("Session submit failed:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCohort = (id: string) => {
    setSelectedCohortIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const addInvitee = () => {
    const email = inviteeInput.trim().toLowerCase();
    if (!email) return;
    // Simple email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    if (invitees.some((inv) => inv.email === email)) return;
    setInvitees((prev) => [...prev, { email }]);
    setInviteeInput("");
  };

  const removeInvitee = (email: string) => {
    setInvitees((prev) => prev.filter((inv) => inv.email !== email));
  };

  const handleInviteeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addInvitee();
    }
  };

  const filteredCohorts = cohorts.filter((c) =>
    c.name.toLowerCase().includes(cohortSearch.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => { if (!isSubmitting) onClose(); }}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-50 disabled:cursor-not-allowed dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ── Cohorts (multi-select) ── */}
          <div ref={cohortDropdownRef}>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Cohorts
            </label>
            {/* Selected cohort tags */}
            <div className="flex flex-wrap gap-1.5 mb-2">
              {selectedCohortIds.map((id) => {
                const cohort = cohorts.find((c) => c.id === id);
                return cohort ? (
                  <span
                    key={id}
                    className="flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                  >
                    {cohort.name}
                    <button
                      type="button"
                      onClick={() => toggleCohort(id)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-purple-200 dark:hover:bg-purple-800"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ) : null;
              })}
            </div>
            {/* Cohort search & dropdown */}
            <div className="relative">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={cohortSearch}
                  onChange={(e) => setCohortSearch(e.target.value)}
                  onFocus={() => setShowCohortDropdown(true)}
                  placeholder="Search cohorts..."
                  className={`w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${errors.cohorts
                      ? "border-red-500"
                      : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                    }`}
                />
              </div>
              {showCohortDropdown && (
                <div className="absolute z-20 mt-1 max-h-40 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-lg dark:border-stone-700 dark:bg-neutral-800">
                  {filteredCohorts.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-stone-400">No cohorts found</p>
                  ) : (
                    filteredCohorts.map((cohort) => {
                      const isChecked = selectedCohortIds.includes(cohort.id);
                      return (
                        <button
                          key={cohort.id}
                          type="button"
                          onClick={() => toggleCohort(cohort.id)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-left hover:bg-stone-50 dark:hover:bg-stone-700"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${isChecked
                                ? "border-purple-600 bg-purple-600 text-white"
                                : "border-stone-300 dark:border-stone-600"
                              }`}
                          >
                            {isChecked && (
                              <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
                                <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </span>
                          <span className="text-stone-700 dark:text-stone-300">{cohort.name}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
            {errors.cohorts && (
              <p className="mt-1 text-xs text-red-500">{errors.cohorts}</p>
            )}
          </div>

          {/* ── Title ── */}
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Session Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${errors.title
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                }`}
              placeholder="e.g., React Hooks Deep Dive"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-500">{errors.title}</p>
            )}
          </div>

          {/* ── Description ── */}
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Description (optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              placeholder="Brief description of the session"
            />
          </div>

          {/* ── Date & Duration ── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Date & Time
              </label>
              <input
                type="datetime-local"
                value={formData.scheduledAt}
                onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${errors.scheduledAt
                    ? "border-red-500"
                    : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                  }`}
              />
              {errors.scheduledAt && (
                <p className="mt-1 text-xs text-red-500">{errors.scheduledAt}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Duration
              </label>
              <select
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${errors.duration
                    ? "border-red-500"
                    : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                  }`}
              >
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
                <option value="90">1.5 hours</option>
                <option value="120">2 hours</option>
                <option value="180">3 hours</option>
              </select>
              {errors.duration && (
                <p className="mt-1 text-xs text-red-500">{errors.duration}</p>
              )}
            </div>
          </div>

          {/* ── Custom Invitees ── */}
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <Mail className="mr-1 inline h-3.5 w-3.5" />
              Custom Invitees (optional)
            </label>
            <p className="mb-2 text-[11px] text-stone-400 dark:text-stone-500">
              Add individual email addresses beyond cohort members
            </p>
            {/* Invitee tags */}
            {invitees.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {invitees.map((inv) => (
                  <span
                    key={inv.email}
                    className="flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                  >
                    {inv.email}
                    <button
                      type="button"
                      onClick={() => removeInvitee(inv.email)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-blue-200 dark:hover:bg-blue-800"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="email"
                value={inviteeInput}
                onChange={(e) => setInviteeInput(e.target.value)}
                onKeyDown={handleInviteeKeyDown}
                placeholder="email@example.com"
                className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              />
              <button
                type="button"
                onClick={addInvitee}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* ── Meeting Provider ── */}
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Meeting Provider
            </label>
            <div className="mb-2 flex flex-wrap gap-2">
              {(["zoho", "google_meet", "zoom", "custom"] as MeetingProvider[]).map((provider) => {
                const isConfigured = providerConfig[provider];
                const isSelected = formData.meetingProvider === provider;
                const isAuto = provider !== "custom" && isConfigured;
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, meetingProvider: provider })
                    }
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${isSelected
                        ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
                        : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                      }`}
                  >
                    {provider === "zoho" && <Video className="h-3 w-3" />}
                    {provider === "google_meet" && <Video className="h-3 w-3" />}
                    {provider === "zoom" && <Video className="h-3 w-3" />}
                    {provider === "custom" && <ExternalLink className="h-3 w-3" />}
                    {getProviderName(provider)}
                    {isAuto && (
                      <span className="rounded bg-green-100 px-1 py-0.5 text-[9px] font-bold text-green-700 dark:bg-green-900/40 dark:text-green-400">
                        Auto
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {isAutoProvider ? (
              <div>
                <p className="text-[11px] text-green-600 dark:text-green-400">
                  A meeting link will be auto-generated when you schedule the session
                </p>
                <button
                  type="button"
                  onClick={() => setShowFallbackLink(!showFallbackLink)}
                  className="mt-1.5 flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-600 dark:text-stone-500 dark:hover:text-stone-300"
                >
                  <ChevronDown className={`h-3 w-3 transition-transform ${showFallbackLink ? "rotate-180" : ""}`} />
                  Or paste a link manually (optional)
                </button>
                {showFallbackLink && (
                  <input
                    type="url"
                    value={formData.meetingLink}
                    onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
                    placeholder="Paste a fallback meeting link"
                  />
                )}
              </div>
            ) : (
              <>
                {(["google_meet", "zoom", "zoho"] as MeetingProvider[]).includes(formData.meetingProvider as MeetingProvider) &&
                  !providerConfig[formData.meetingProvider] && (
                  <p className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400">
                    {formData.meetingProvider === "google_meet"
                      ? "Google Meet auto-generation is not configured. Set up GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_CALENDAR_DELEGATED_EMAIL in your environment to enable it."
                      : formData.meetingProvider === "zoom"
                        ? "Zoom auto-generation is not configured. Set up ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET in your environment to enable it."
                        : "Zoho Meeting is not connected. Go to Admin Settings → Integrations and click Connect next to Zoho Meeting."}
                    {" "}Paste a meeting link manually below.
                  </p>
                )}
                <input
                  type="url"
                  value={formData.meetingLink}
                  onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
                  placeholder="Paste your meeting link here"
                />
              </>
            )}
          </div>

          {session && (
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as Session["status"] })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              >
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}

          {/* ── Email Notifications ── */}
          {!session && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-neutral-800/50">
              <p className="mb-2 text-xs font-medium text-neutral-900 dark:text-neutral-100">
                <Mail className="mr-1 inline h-3.5 w-3.5" />
                Email Notifications
              </p>
              <label className="flex items-center gap-2 py-1 text-sm text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.sendScheduleEmail}
                  onChange={(e) => setFormData({ ...formData, sendScheduleEmail: e.target.checked })}
                  className="h-4 w-4 rounded border-stone-300 text-neutral-900 focus:ring-neutral-900 dark:border-stone-600"
                />
                Send schedule email to learners now
              </label>
              <label className="flex items-center gap-2 py-1 text-sm text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.sendReminder}
                  onChange={(e) => setFormData({ ...formData, sendReminder: e.target.checked })}
                  className="h-4 w-4 rounded border-stone-300 text-neutral-900 focus:ring-neutral-900 dark:border-stone-600"
                />
                Send 1-hour reminder email before session
              </label>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent dark:border-stone-700 dark:text-neutral-100 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-neutral-900 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 dark:disabled:hover:bg-neutral-100"
            >
              {isSubmitting
                ? (session ? "Updating…" : "Scheduling…")
                : `${session ? "Update" : "Schedule"} Session`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
