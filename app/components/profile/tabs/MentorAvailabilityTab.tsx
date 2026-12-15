"use client";

import { useState, useEffect } from "react";
import { Loader2, Save, Calendar, AlertCircle } from "lucide-react";
import { AvailabilityGrid } from "../shared";

type TimeSlot = {
  start: string;
  end: string;
};

type AvailabilityData = {
  [day: string]: TimeSlot[];
};

const DEFAULT_AVAILABILITY: AvailabilityData = {
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
  saturday: [],
  sunday: [],
};

export default function MentorAvailabilityTab() {
  const [availability, setAvailability] = useState<AvailabilityData>(DEFAULT_AVAILABILITY);
  const [_calendarSyncStatus, setCalendarSyncStatus] = useState<string>("not_connected");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    fetchAvailability();
  }, []);

  const fetchAvailability = async () => {
    try {
      const res = await fetch("/api/profile/mentor/availability");
      if (!res.ok) throw new Error("Failed to fetch availability");
      const { data } = await res.json();
      setAvailability(data.availability);
      setCalendarSyncStatus(data.calendarSyncStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load availability");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (newAvailability: AvailabilityData) => {
    setAvailability(newAvailability);
    setHasChanges(true);
    setSuccess(false);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const res = await fetch("/api/profile/mentor/availability", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save availability");
      }

      setHasChanges(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calendar Sync Status */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-stone-900 dark:text-white">
                Calendar Sync
              </p>
              <p className="text-sm text-stone-500">
                Sync your availability with Google Calendar
              </p>
            </div>
          </div>
          <span className="px-3 py-1 text-xs font-medium rounded-full bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400">
            Coming Soon
          </span>
        </div>
      </div>

      {/* Availability Grid */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-6">
          Weekly Availability
        </h3>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <AvailabilityGrid
          availability={availability}
          onChange={handleChange}
        />

        {/* Save Button */}
        {(hasChanges || success) && (
          <div className="mt-6 flex items-center justify-between pt-4 border-t border-stone-200 dark:border-stone-700">
            <div>
              {success && (
                <p className="text-sm text-green-600 dark:text-green-400">
                  Availability saved successfully
                </p>
              )}
              {hasChanges && !success && (
                <p className="text-sm text-stone-500">You have unsaved changes</p>
              )}
            </div>
            <button
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Availability
            </button>
          </div>
        )}
      </div>

      {/* Info Note */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-800 dark:text-blue-200">
              About Availability
            </p>
            <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
              Set your regular availability for live sessions. Learners will be able to
              see when you&apos;re typically available. You can always adjust specific sessions
              through the cohort management area.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
