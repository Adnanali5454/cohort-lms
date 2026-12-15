"use client";

import { useState, useEffect } from "react";
import { Loader2, Save, Globe, Bell } from "lucide-react";
import { NotificationToggle, TimezoneSelect } from "../shared";

interface UserPreference {
  timezone: string;
  language: string;
  emailNotifications: boolean;
  productUpdates: boolean;
  meetingReminders: boolean;
  weeklyDigest: boolean;
}

interface SettingsTabProps {
  initialPreferences?: UserPreference | null;
}

const DEFAULT_PREFERENCES: UserPreference = {
  timezone: "Asia/Kolkata",
  language: "en",
  emailNotifications: true,
  productUpdates: true,
  meetingReminders: true,
  weeklyDigest: true,
};

export default function SettingsTab({ initialPreferences }: SettingsTabProps) {
  const [preferences, setPreferences] = useState<UserPreference>(
    initialPreferences || DEFAULT_PREFERENCES
  );
  const [loading, setLoading] = useState(!initialPreferences);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!initialPreferences) {
      fetchPreferences();
    }
  }, [initialPreferences]);

  const fetchPreferences = async () => {
    try {
      const res = await fetch("/api/profile/preferences");
      if (res.ok) {
        const { data } = await res.json();
        setPreferences(data);
      }
    } catch (err) {
      console.error("Failed to fetch preferences:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key: keyof UserPreference, value: string | boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
    setSuccess(false);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const res = await fetch("/api/profile/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save preferences");
      }

      setHasChanges(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save preferences");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Timezone Settings */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 mb-4">
          <Globe className="h-5 w-5 text-stone-500" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Regional Settings
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Timezone
            </label>
            <TimezoneSelect
              value={preferences.timezone}
              onChange={(value) => handleChange("timezone", value)}
            />
            <p className="mt-1 text-xs text-stone-500">
              Used for session times and notifications
            </p>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="h-5 w-5 text-stone-500" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Notification Preferences
          </h3>
        </div>

        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          <NotificationToggle
            label="Email Notifications"
            description="Receive important updates about your account and courses"
            enabled={preferences.emailNotifications}
            onChange={(value) => handleChange("emailNotifications", value)}
          />
          <NotificationToggle
            label="Product Updates"
            description="Get notified about new features and improvements"
            enabled={preferences.productUpdates}
            onChange={(value) => handleChange("productUpdates", value)}
          />
          <NotificationToggle
            label="Meeting Reminders"
            description="Receive reminders before scheduled live sessions"
            enabled={preferences.meetingReminders}
            onChange={(value) => handleChange("meetingReminders", value)}
          />
          <NotificationToggle
            label="Weekly Digest"
            description="Weekly summary of your progress and upcoming activities"
            enabled={preferences.weeklyDigest}
            onChange={(value) => handleChange("weeklyDigest", value)}
          />
        </div>
      </div>

      {/* Save Button */}
      {(hasChanges || error || success) && (
        <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
            {success && (
              <p className="text-sm text-green-600 dark:text-green-400">
                Settings saved successfully
              </p>
            )}
            {hasChanges && !error && !success && (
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
            Save Changes
          </button>
        </div>
      )}
    </div>
  );
}
