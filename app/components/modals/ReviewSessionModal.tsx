"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { X, Video, ExternalLink, Search, Mail, ChevronDown, User, Calendar } from "lucide-react";
import {
  type MeetingProvider,
  getProviderName,
} from "@/app/lib/meeting";

interface UserOption {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

// Format a Date as a "YYYY-MM-DDTHH:mm" string in the user's local timezone,
// suitable for the value of an <input type="datetime-local">.
function formatLocalDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

interface ReviewSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  session?: any | null;
  defaultDate?: string; // ISO date string for pre-filling from calendar click
  title?: string;
}

export function ReviewSessionModal({
  isOpen,
  onClose,
  onSubmit,
  session,
  defaultDate,
  title = "Schedule Review Session",
}: ReviewSessionModalProps) {
  const { data: sessionData } = useSession();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    scheduledAt: "",
    duration: "60",
    meetingLink: "",
    meetingProvider: "" as MeetingProvider | "",
    status: "scheduled",
    sendScheduleEmail: true,
    sendReminder: true,
  });

  const [selectedMentor, setSelectedMentor] = useState<UserOption | null>(null);
  const [selectedLearner, setSelectedLearner] = useState<UserOption | null>(null);

  const [mentorSearch, setMentorSearch] = useState("");
  const [learnerSearch, setLearnerSearch] = useState("");
  const [mentorsList, setMentorsList] = useState<UserOption[]>([]);
  const [learnersList, setLearnersList] = useState<UserOption[]>([]);
  
  const [loadingMentors, setLoadingMentors] = useState(false);
  const [loadingLearners, setLoadingLearners] = useState(false);
  
  const [showMentorDropdown, setShowMentorDropdown] = useState(false);
  const [showLearnerDropdown, setShowLearnerDropdown] = useState(false);
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showFallbackLink, setShowFallbackLink] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [providerConfig, setProviderConfig] = useState<Record<string, boolean>>({
    google_meet: false,
    zoom: false,
    zoho: false,
    custom: true,
  });

  const mentorDropdownRef = useRef<HTMLDivElement>(null);
  const learnerDropdownRef = useRef<HTMLDivElement>(null);

  // Fetch configured meeting providers
  useEffect(() => {
    fetch("/api/sessions/providers")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === "object") setProviderConfig(data);
      })
      .catch(() => {});
  }, []);

  // Sync selected values when session changes or opens
  useEffect(() => {
    if (session) {
      const scheduledDate = new Date(session.scheduledAt);
      const localDateTime = formatLocalDateTime(scheduledDate);
      
      setFormData({
        title: session.title,
        description: session.description || "",
        scheduledAt: localDateTime,
        duration: "60",
        meetingLink: session.meetingLink || "",
        meetingProvider: session.isRequestedByStudent ? "google_meet" : ((session.meetingProvider as MeetingProvider) || ""),
        status: session.status,
        sendScheduleEmail: true,
        sendReminder: session.sendReminder !== false,
      });

      if (session.mentor) {
        setSelectedMentor({
          id: session.mentor.id,
          name: session.mentor.name,
          email: session.mentor.email,
          avatarUrl: session.mentor.avatarUrl,
        });
      } else {
        setSelectedMentor(null);
      }

      if (session.learner) {
        setSelectedLearner({
          id: session.learner.id,
          name: session.learner.name,
          email: session.learner.email,
          avatarUrl: session.learner.avatarUrl,
        });
      } else {
        setSelectedLearner(null);
      }
    } else {
      let scheduledAt = "";
      if (defaultDate) {
        const d = new Date(defaultDate);
        d.setHours(10, 0, 0, 0);
        scheduledAt = formatLocalDateTime(d);
      }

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
      setSelectedMentor(
        sessionData?.user && sessionData.user.role === "mentor"
          ? {
              id: sessionData.user.id,
              name: sessionData.user.name || "",
              email: sessionData.user.email || "",
              avatarUrl: sessionData.user.avatarUrl || null,
            }
          : null
      );
      setSelectedLearner(null);
    }
    setMentorSearch("");
    setLearnerSearch("");
    setErrors({});
  }, [session, isOpen, defaultDate, providerConfig, sessionData]);

  // Handle outside clicks to close dropdowns
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (mentorDropdownRef.current && !mentorDropdownRef.current.contains(e.target as Node)) {
        setShowMentorDropdown(false);
      }
      if (learnerDropdownRef.current && !learnerDropdownRef.current.contains(e.target as Node)) {
        setShowLearnerDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch mentors — preloads the full list on mount (so the dropdown shows
  // mentors immediately when opened, with no search required) and refetches
  // with the search term as the admin types.
  useEffect(() => {
    setLoadingMentors(true);
    const delayDebounce = setTimeout(() => {
      const q = mentorSearch.trim();
      const url = q
        ? `/api/admin/mentors?search=${encodeURIComponent(q)}&limit=20`
        : `/api/admin/mentors?limit=20`;
      fetch(url)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.data)) {
            setMentorsList(data.data);
          }
        })
        .catch((err) => console.error("Error fetching mentors:", err))
        .finally(() => setLoadingMentors(false));
    }, mentorSearch.trim() ? 300 : 0);

    return () => clearTimeout(delayDebounce);
  }, [mentorSearch]);

  // Debounced search for Learners
  useEffect(() => {
    const query = learnerSearch.trim();
    if (!query) {
      setLearnersList([]);
      return;
    }

    const isMentor = sessionData?.user?.role === "mentor";
    if (isMentor && query.length < 2) {
      setLearnersList([]);
      return;
    }

    setLoadingLearners(true);
    const delayDebounce = setTimeout(() => {
      const url = isMentor
        ? `/api/mentor/learners/search?search=${encodeURIComponent(query)}`
        : `/api/admin/learners?search=${encodeURIComponent(query)}&limit=10`;

      fetch(url)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) {
            if (Array.isArray(data)) {
              setLearnersList(data);
            } else if (Array.isArray(data.data)) {
              setLearnersList(data.data);
            }
          }
        })
        .catch((err) => console.error("Error fetching learners:", err))
        .finally(() => setLoadingLearners(false));
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [learnerSearch, sessionData]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!selectedMentor) newErrors.mentor = "Mentor selection is required";
    if (!selectedLearner) newErrors.learner = "Learner selection is required";
    if (!formData.scheduledAt) newErrors.scheduledAt = "Date and time is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isAutoProvider =
    (formData.meetingProvider === "zoom" && providerConfig.zoom) ||
    (formData.meetingProvider === "zoho" && providerConfig.zoho) ||
    (formData.meetingProvider === "google_meet" && providerConfig.google_meet);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        sessionType: "review",
        mentorId: selectedMentor?.id,
        learnerId: selectedLearner?.id,
        // Title is derived server-side from a placeholder; UI shows the
        // composed "Review session with <name>" per viewer.
        title: "Review session",
        description: formData.description || undefined,
        scheduledAt: new Date(formData.scheduledAt).toISOString(),
        duration: parseInt(formData.duration, 10) || 60,
        meetingLink: formData.meetingLink || null,
        meetingProvider: formData.meetingProvider || undefined,
        sendScheduleEmail: formData.sendScheduleEmail,
        sendReminder: formData.sendReminder,
        ...(session ? { status: formData.status } : {}),
      });
      onClose();
    } catch (err) {
      console.error("Review session submit failed:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-2xl transition-all dark:bg-neutral-900 border border-stone-200 dark:border-neutral-800">
        
        {/* Header */}
        <div className="mb-6 flex items-center justify-between border-b border-stone-100 pb-3 dark:border-neutral-800">
          <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <User className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-50 disabled:cursor-not-allowed dark:hover:bg-stone-850"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Mentor Selector */}
          <div ref={mentorDropdownRef} className="relative">
            <label className="mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              Mentor *
            </label>
            {selectedMentor ? (
              <div className="flex items-center justify-between rounded-lg border border-purple-200 bg-purple-50/50 p-3 dark:border-purple-900/30 dark:bg-purple-950/20">
                <div className="flex items-center gap-2.5">
                  {selectedMentor.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedMentor.avatarUrl}
                      alt={selectedMentor.name}
                      className="h-9 w-9 rounded-full object-cover border border-purple-200 dark:border-purple-800"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {selectedMentor.name}
                    </h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {selectedMentor.email}
                    </p>
                  </div>
                </div>
                {sessionData?.user?.role !== "mentor" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMentor(null);
                      setMentorSearch("");
                    }}
                    className="text-xs font-semibold text-purple-700 hover:underline dark:text-purple-400"
                  >
                    Change
                  </button>
                )}
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={mentorSearch}
                  onChange={(e) => {
                    setMentorSearch(e.target.value);
                    setShowMentorDropdown(true);
                  }}
                  onFocus={() => setShowMentorDropdown(true)}
                  placeholder="Search mentors by name or email..."
                  className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                    errors.mentor
                      ? "border-red-500"
                      : "border-stone-300 focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-400"
                  }`}
                />
                {showMentorDropdown && (
                  <div className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-800">
                    {loadingMentors ? (
                      <p className="px-4 py-3 text-xs text-stone-500">Loading mentors...</p>
                    ) : mentorsList.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-stone-500">
                        {mentorSearch.trim() ? "No mentors found" : "No mentors in your organization yet"}
                      </p>
                    ) : (
                      mentorsList.map((mentor) => (
                        <button
                          key={mentor.id}
                          type="button"
                          onClick={() => {
                            setSelectedMentor(mentor);
                            setShowMentorDropdown(false);
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-stone-50 dark:hover:bg-neutral-750 border-b border-stone-50 dark:border-neutral-750/50 last:border-b-0"
                        >
                          {mentor.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={mentor.avatarUrl}
                              alt={mentor.name}
                              className="h-7 w-7 rounded-full"
                            />
                          ) : (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                              <User className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-neutral-850 dark:text-neutral-250 block">
                              {mentor.name}
                            </span>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block -mt-0.5">
                              {mentor.email}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
            {errors.mentor && (
              <p className="mt-1 text-xs text-red-500">{errors.mentor}</p>
            )}
          </div>

          {/* Learner Selector */}
          <div ref={learnerDropdownRef} className="relative">
            <label className="mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              Learner *
            </label>
            {selectedLearner ? (
              <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900/30 dark:bg-blue-950/20">
                <div className="flex items-center gap-2.5">
                  {selectedLearner.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedLearner.avatarUrl}
                      alt={selectedLearner.name}
                      className="h-9 w-9 rounded-full object-cover border border-blue-200 dark:border-blue-800"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {selectedLearner.name}
                    </h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {selectedLearner.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLearner(null);
                    setLearnerSearch("");
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={learnerSearch}
                  onChange={(e) => {
                    setLearnerSearch(e.target.value);
                    setShowLearnerDropdown(true);
                  }}
                  onFocus={() => setShowLearnerDropdown(true)}
                  placeholder="Search learners by name or email..."
                  className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                    errors.learner
                      ? "border-red-500"
                      : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
                  }`}
                />
                {showLearnerDropdown && learnerSearch.trim() && (
                  <div className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-800">
                    {loadingLearners ? (
                      <p className="px-4 py-3 text-xs text-stone-500">Searching learners...</p>
                    ) : learnersList.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-stone-500">No learners found</p>
                    ) : (
                      learnersList.map((learner) => (
                        <button
                          key={learner.id}
                          type="button"
                          onClick={() => {
                            setSelectedLearner(learner);
                            setShowLearnerDropdown(false);
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-stone-50 dark:hover:bg-neutral-750 border-b border-stone-50 dark:border-neutral-750/50 last:border-b-0"
                        >
                          {learner.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={learner.avatarUrl}
                              alt={learner.name}
                              className="h-7 w-7 rounded-full"
                            />
                          ) : (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                              <User className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-neutral-850 dark:text-neutral-250 block">
                              {learner.name}
                            </span>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block -mt-0.5">
                              {learner.email}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
            {errors.learner && (
              <p className="mt-1 text-xs text-red-500">{errors.learner}</p>
            )}
          </div>

          {/* Title field removed — server derives "Review session" placeholder
              for review sessions and the UI composes a per-viewer display title
              (e.g. "Review session with <mentor>") at render time. */}

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              Description (optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              placeholder="Provide context or topics to cover"
            />
          </div>

          {/* Date & Time */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              <Calendar className="mr-1 inline h-4 w-4 -mt-0.5 text-stone-500" />
              Date & Time *
            </label>
            <input
              type="datetime-local"
              value={formData.scheduledAt}
              onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.scheduledAt
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
            />
            {errors.scheduledAt && (
              <p className="mt-1 text-xs text-red-500">{errors.scheduledAt}</p>
            )}
          </div>

          {/* Meeting Provider */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              Meeting Provider
            </label>
            <div className="mb-2 flex flex-wrap gap-2">
              {(["zoho", "google_meet", "zoom", "custom"] as MeetingProvider[])
                .filter((p) => !session?.isRequestedByStudent || p === "google_meet")
                .map((provider) => {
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
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950"
                        : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                    }`}
                  >
                    {provider === "zoho" && <Video className="h-3.5 w-3.5" />}
                    {provider === "google_meet" && <Video className="h-3.5 w-3.5" />}
                    {provider === "zoom" && <Video className="h-3.5 w-3.5" />}
                    {provider === "custom" && <ExternalLink className="h-3.5 w-3.5" />}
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
                  A meeting link will be auto-generated when you schedule the session.
                </p>
                <button
                  type="button"
                  onClick={() => setShowFallbackLink(!showFallbackLink)}
                  className="mt-1.5 flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-600 dark:text-stone-500 dark:hover:text-stone-300"
                >
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${showFallbackLink ? "rotate-180" : ""}`}
                  />
                  Or paste a link manually (optional)
                </button>
                {showFallbackLink && (
                  <input
                    type="url"
                    value={formData.meetingLink}
                    onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
                    placeholder="Paste a fallback meeting link"
                  />
                )}
              </div>
            ) : (
              <>
                {(["google_meet", "zoom", "zoho"] as MeetingProvider[]).includes(
                  formData.meetingProvider as MeetingProvider
                ) &&
                  !providerConfig[formData.meetingProvider] && (
                    <p className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400">
                      {formData.meetingProvider === "google_meet"
                        ? "Google Meet auto-generation is not configured."
                        : formData.meetingProvider === "zoom"
                        ? "Zoom auto-generation is not configured."
                        : "Zoho Meeting is not connected."}{" "}
                      Paste a meeting link manually below.
                    </p>
                  )}
                <input
                  type="url"
                  value={formData.meetingLink}
                  onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
                  placeholder="Paste your meeting link here"
                />
              </>
            )}
          </div>

          {/* Status field (only in edit mode) */}
          {session && (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
              >
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}

          {/* Email Notifications */}
          {!session && (
            <div className="rounded-xl border border-stone-200 bg-stone-50/55 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40">
              <p className="mb-2 text-xs font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-stone-550" />
                Email Notifications
              </p>
              <label className="flex items-center gap-2.5 py-1.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.sendScheduleEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, sendScheduleEmail: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-neutral-900 focus:ring-neutral-900 dark:border-neutral-600"
                />
                Send schedule email to mentor and learner now
              </label>
              <label className="flex items-center gap-2.5 py-1.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.sendReminder}
                  onChange={(e) =>
                    setFormData({ ...formData, sendReminder: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-neutral-900 focus:ring-neutral-900 dark:border-neutral-600"
                />
                Send 1-hour reminder email before session
              </label>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex gap-3 pt-4 border-t border-stone-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-stone-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-850 disabled:opacity-60 disabled:cursor-not-allowed dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {isSubmitting
                ? session
                  ? "Updating…"
                  : "Scheduling…"
                : `${session ? "Update" : "Schedule"} Review Session`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
