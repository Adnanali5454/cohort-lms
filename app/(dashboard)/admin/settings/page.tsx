"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Save, Building2, Palette, Globe, Video, Check, Loader2 } from "lucide-react";

interface OrganizationSettings {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  customDomain: string | null;
}

interface FeatureFlags {
  id: string;
  aiAssistant: boolean;
  certificates: boolean;
  placements: boolean;
  analytics: boolean;
}

interface Integration {
  id: string;
  name: string;
  type: string;
  status: string;
  connectedAt: string | null;
  accountEmail?: string | null;
}

export default function AdminSettingsPage() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("general");
  const [zohoDisconnecting, setZohoDisconnecting] = useState(false);

  const [organization, setOrganization] = useState<OrganizationSettings | null>(
    null
  );
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);

  const [formData, setFormData] = useState({
    name: "",
    logoUrl: "",
    primaryColor: "#1c1917",
    secondaryColor: "#f5f5f4",
    customDomain: "",
  });

  // Handle redirect back from Zoho OAuth
  useEffect(() => {
    const zohoStatus = searchParams.get("zoho");
    const tab = searchParams.get("tab");
    if (tab === "integrations") setActiveTab("integrations");
    if (zohoStatus === "connected") {
      setSuccess("Zoho Meeting connected successfully!");
    } else if (zohoStatus === "error") {
      const reason = searchParams.get("reason") || "unknown error";
      setError(`Failed to connect Zoho Meeting: ${reason}`);
    }
  }, [searchParams]);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/settings");
      const data = await res.json();

      setOrganization(data.organization);
      setFeatureFlags(data.featureFlags);
      setIntegrations(data.integrations || []);

      setFormData({
        name: data.organization.name || "",
        logoUrl: data.organization.logoUrl || "",
        primaryColor: data.organization.primaryColor || "#1c1917",
        secondaryColor: data.organization.secondaryColor || "#f5f5f4",
        customDomain: data.organization.customDomain || "",
      });
    } catch {
      setError("Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleZohoDisconnect = async () => {
    if (!confirm("Disconnect Zoho Meeting? Session auto-generation will stop working.")) return;
    try {
      setZohoDisconnecting(true);
      const res = await fetch("/api/zoho/disconnect", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to disconnect");
      setSuccess("Zoho Meeting disconnected.");
      fetchSettings();
    } catch {
      setError("Failed to disconnect Zoho Meeting.");
    } finally {
      setZohoDisconnecting(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save settings");
      }

      setSuccess("Settings saved successfully");
      await fetchSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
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
          Settings
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          Manage your organization settings and preferences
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

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="flex gap-4">
          {["general", "branding", "features", "integrations"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`border-b-2 px-4 py-2 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? "border-stone-900 text-stone-900 dark:border-white dark:text-white"
                  : "border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "general" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Building2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Organization Details
            </h2>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Organization Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Slug
              </label>
              <input
                type="text"
                value={organization?.slug || ""}
                disabled
                className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-4 py-2 text-stone-500 dark:border-stone-700 dark:bg-stone-800"
              />
              <p className="mt-1 text-sm text-stone-500">
                This is your unique organization identifier
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {activeTab === "branding" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <Palette className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Branding
            </h2>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Logo URL
              </label>
              <input
                type="url"
                value={formData.logoUrl}
                onChange={(e) =>
                  setFormData({ ...formData, logoUrl: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="https://example.com/logo.png"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Primary Color
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.primaryColor}
                    onChange={(e) =>
                      setFormData({ ...formData, primaryColor: e.target.value })
                    }
                    className="h-10 w-10 cursor-pointer rounded border border-stone-200 dark:border-stone-700"
                  />
                  <input
                    type="text"
                    value={formData.primaryColor}
                    onChange={(e) =>
                      setFormData({ ...formData, primaryColor: e.target.value })
                    }
                    className="flex-1 rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Secondary Color
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.secondaryColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        secondaryColor: e.target.value,
                      })
                    }
                    className="h-10 w-10 cursor-pointer rounded border border-stone-200 dark:border-stone-700"
                  />
                  <input
                    type="text"
                    value={formData.secondaryColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        secondaryColor: e.target.value,
                      })
                    }
                    className="flex-1 rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  />
                </div>
              </div>
            </div>

            {/* Preview */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Preview
              </label>
              <div className="mt-2 flex items-center gap-4 rounded-lg border border-stone-200 p-4 dark:border-stone-700">
                <div
                  className="h-10 w-10 rounded-lg"
                  style={{ backgroundColor: formData.primaryColor }}
                />
                <div
                  className="h-10 w-10 rounded-lg"
                  style={{ backgroundColor: formData.secondaryColor }}
                />
                <button
                  className="rounded-lg px-4 py-2 text-sm font-medium text-white"
                  style={{ backgroundColor: formData.primaryColor }}
                >
                  Sample Button
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {activeTab === "features" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            Feature Flags
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Enable or disable features for your organization
          </p>

          {featureFlags ? (
            <div className="mt-6 space-y-4">
              {[
                {
                  key: "aiAssistant",
                  label: "AI Assistant",
                  description: "Enable AI-powered learning assistant",
                },
                {
                  key: "certificates",
                  label: "Certificates",
                  description: "Generate completion certificates",
                },
                {
                  key: "placements",
                  label: "Placements",
                  description: "Track learner job placements",
                },
                {
                  key: "analytics",
                  label: "Advanced Analytics",
                  description: "Access detailed analytics and reports",
                },
              ].map((feature) => (
                <div
                  key={feature.key}
                  className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700"
                >
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {feature.label}
                    </p>
                    <p className="text-sm text-stone-500">
                      {feature.description}
                    </p>
                  </div>
                  <div
                    className={`relative h-6 w-11 rounded-full transition-colors ${
                      featureFlags[feature.key as keyof FeatureFlags]
                        ? "bg-green-500"
                        : "bg-stone-300 dark:bg-stone-600"
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                        featureFlags[feature.key as keyof FeatureFlags]
                          ? "translate-x-5"
                          : "translate-x-0.5"
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-stone-500">No feature flags configured</p>
          )}

          <p className="mt-4 text-sm text-stone-500">
            Contact support to modify feature flags
          </p>
        </div>
      )}

      {activeTab === "integrations" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <Globe className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
                Integrations
              </h2>
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Connect external services for live session auto-generation
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {/* ── Zoho Meeting Card ── */}
            {(() => {
              const zoho = integrations.find((i) => i.name === "zoho_meeting");
              const isConnected = zoho?.status === "connected";
              return (
                <div className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-50 dark:bg-red-900/20">
                      <Video className="h-6 w-6 text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-stone-900 dark:text-white">
                          Zoho Meeting
                        </p>
                        {isConnected && (
                          <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            <Check className="h-3 w-3" />
                            Connected
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        Auto-generate Zoho meeting links when scheduling sessions
                      </p>
                      {isConnected && zoho?.accountEmail && (
                        <p className="mt-0.5 text-xs text-stone-400 dark:text-stone-500">
                          {zoho.accountEmail}
                        </p>
                      )}
                      {isConnected && zoho?.connectedAt && (
                        <p className="mt-0.5 text-xs text-stone-400 dark:text-stone-500">
                          Connected {new Date(zoho.connectedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                  {isConnected ? (
                    <button
                      onClick={handleZohoDisconnect}
                      disabled={zohoDisconnecting}
                      className="flex items-center gap-2 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
                    >
                      {zohoDisconnecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Disconnect
                    </button>
                  ) : (
                    <a
                      href="/api/zoho/connect"
                      className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                    >
                      Connect
                    </a>
                  )}
                </div>
              );
            })()}

            {/* ── Other existing integrations ── */}
            {integrations
              .filter((i) => i.name !== "zoho_meeting")
              .map((integration) => (
                <div
                  key={integration.id}
                  className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700"
                >
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white capitalize">
                      {integration.name.replace(/_/g, " ")}
                    </p>
                    <p className="text-sm text-stone-500">{integration.type.replace(/_/g, " ")}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      integration.status === "connected"
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                    }`}
                  >
                    {integration.status}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Custom Domain */}
      {activeTab === "general" && (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <Globe className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Custom Domain
            </h2>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
              Domain
            </label>
            <input
              type="text"
              value={formData.customDomain}
              onChange={(e) =>
                setFormData({ ...formData, customDomain: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              placeholder="learn.yourcompany.com"
            />
            <p className="mt-1 text-sm text-stone-500">
              Configure a custom domain for your LMS
            </p>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
