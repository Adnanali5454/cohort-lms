"use client";

import { useState, useEffect } from "react";
import { Save, Settings, Shield, Bell, Database } from "lucide-react";

interface SettingsData {
  settings: Record<string, { key: string; value: any; description?: string }[]>;
}

export default function SuperAdminSettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeCategory, setActiveCategory] = useState("general");
  const [editedSettings, setEditedSettings] = useState<
    Record<string, any>
  >({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/superadmin/settings");
      const result = await res.json();
      setData(result);

      // Initialize edited settings with current values
      const initial: Record<string, any> = {};
      Object.values(result.settings)
        .flat()
        .forEach((setting: any) => {
          initial[setting.key] = setting.value;
        });
      setEditedSettings(initial);
    } catch (error) {
      setError("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (key: string, value: any, category: string) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const res = await fetch("/api/superadmin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value, category }),
      });

      if (!res.ok) throw new Error("Failed to save setting");

      setSuccess(`Setting "${key}" updated successfully`);
      fetchSettings();
    } catch (err) {
      setError("Failed to save setting");
    } finally {
      setSaving(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "security":
        return <Shield className="h-5 w-5" />;
      case "notifications":
        return <Bell className="h-5 w-5" />;
      case "limits":
        return <Database className="h-5 w-5" />;
      default:
        return <Settings className="h-5 w-5" />;
    }
  };

  const renderSettingInput = (setting: {
    key: string;
    value: any;
    description?: string;
  }) => {
    const value = editedSettings[setting.key] ?? setting.value;
    const hasChanged = value !== setting.value;

    if (typeof setting.value === "boolean") {
      return (
        <div className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700">
          <div>
            <p className="font-medium text-stone-900 dark:text-white">
              {setting.key.replace(/_/g, " ")}
            </p>
            {setting.description && (
              <p className="text-sm text-stone-500">{setting.description}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() =>
                setEditedSettings({ ...editedSettings, [setting.key]: !value })
              }
              className={`relative h-6 w-11 rounded-full transition-colors ${
                value
                  ? "bg-green-500"
                  : "bg-stone-300 dark:bg-stone-600"
              }`}
            >
              <div
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  value ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
            {hasChanged && (
              <button
                onClick={() =>
                  handleSave(setting.key, value, activeCategory)
                }
                disabled={saving}
                className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save
              </button>
            )}
          </div>
        </div>
      );
    }

    if (typeof setting.value === "number") {
      return (
        <div className="rounded-lg border border-stone-200 p-4 dark:border-stone-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900 dark:text-white">
                {setting.key.replace(/_/g, " ")}
              </p>
              {setting.description && (
                <p className="text-sm text-stone-500">{setting.description}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={value}
                onChange={(e) =>
                  setEditedSettings({
                    ...editedSettings,
                    [setting.key]: parseInt(e.target.value) || 0,
                  })
                }
                className="w-24 rounded-lg border border-stone-200 px-3 py-1 text-right focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
              {hasChanged && (
                <button
                  onClick={() =>
                    handleSave(setting.key, value, activeCategory)
                  }
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Save
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    // String input
    return (
      <div className="rounded-lg border border-stone-200 p-4 dark:border-stone-700">
        <div>
          <p className="font-medium text-stone-900 dark:text-white">
            {setting.key.replace(/_/g, " ")}
          </p>
          {setting.description && (
            <p className="text-sm text-stone-500">{setting.description}</p>
          )}
        </div>
        <div className="mt-2 flex items-center gap-3">
          <input
            type="text"
            value={value}
            onChange={(e) =>
              setEditedSettings({
                ...editedSettings,
                [setting.key]: e.target.value,
              })
            }
            className="flex-1 rounded-lg border border-stone-200 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
          {hasChanged && (
            <button
              onClick={() =>
                handleSave(setting.key, value, activeCategory)
              }
              disabled={saving}
              className="rounded-lg bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700"
            >
              Save
            </button>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-64 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Platform Settings
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          Configure platform-wide settings and defaults
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-4 text-green-700 dark:bg-green-900/30 dark:text-green-400">
          {success}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Categories */}
        <div className="space-y-2">
          {data &&
            Object.keys(data.settings).map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors ${
                  activeCategory === category
                    ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900"
                    : "bg-white text-stone-700 hover:bg-stone-50 dark:bg-stone-900 dark:text-stone-300 dark:hover:bg-stone-800"
                }`}
              >
                {getCategoryIcon(category)}
                <span className="font-medium capitalize">{category}</span>
              </button>
            ))}
        </div>

        {/* Settings */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-3">
              {getCategoryIcon(activeCategory)}
              <h2 className="text-lg font-semibold capitalize text-stone-900 dark:text-white">
                {activeCategory} Settings
              </h2>
            </div>

            <div className="mt-6 space-y-4">
              {data?.settings[activeCategory]?.map((setting) => (
                <div key={setting.key}>{renderSettingInput(setting)}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
