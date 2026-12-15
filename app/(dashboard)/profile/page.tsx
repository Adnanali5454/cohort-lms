"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { User, Loader2 } from "lucide-react";
import ProfileHeader from "@/app/components/profile/ProfileHeader";
import {
  ProfileDetailsTab,
  SettingsTab,
  SecurityTab,
  LearnerLearningTab,
  MentorProfessionalTab,
  MentorAvailabilityTab,
  AdminAccessTab,
  SuperAdminPlatformTab,
  SuperAdminAuditTab,
} from "@/app/components/profile/tabs";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  role: string;
  status: string;
  avatarUrl: string | null;
  createdAt: string;
  lastLogin: string | null;
  hasPassword: boolean;
  organization: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
  } | null;
  preference: {
    timezone: string;
    language: string;
    emailNotifications: boolean;
    productUpdates: boolean;
    meetingReminders: boolean;
    weeklyDigest: boolean;
  } | null;
}

type TabKey =
  | "profile"
  | "learning"
  | "professional"
  | "availability"
  | "access"
  | "platform"
  | "audit"
  | "settings"
  | "security";

interface TabConfig {
  key: TabKey;
  label: string;
  roles: string[];
}

const TABS: TabConfig[] = [
  { key: "profile", label: "Profile", roles: ["learner", "mentor", "admin", "super_admin"] },
  { key: "learning", label: "Learning", roles: ["learner"] },
  { key: "professional", label: "Professional", roles: ["mentor"] },
  { key: "availability", label: "Availability", roles: ["mentor"] },
  { key: "access", label: "Access & Activity", roles: ["admin"] },
  { key: "platform", label: "Platform", roles: ["super_admin"] },
  { key: "audit", label: "Audit", roles: ["super_admin"] },
  { key: "settings", label: "Settings", roles: ["learner", "mentor", "admin", "super_admin"] },
  { key: "security", label: "Security", roles: ["learner", "mentor", "admin", "super_admin"] },
];

export default function ProfilePage() {
  const { data: session } = useSession();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/profile");
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      }
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (data: { name?: string; email?: string; phone?: string; bio?: string }) => {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const responseData = await res.json();
      throw new Error(responseData.error || "Failed to update profile");
    }

    const responseData = await res.json();
    setProfile((prev) => (prev ? { ...prev, ...responseData } : null));
    setSuccess("Profile updated successfully");
    setTimeout(() => setSuccess(null), 3000);
  };

  const handleAvatarChange = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "profile_avatar");

    try {
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload image");
      }

      const { url } = await uploadRes.json();

      // Update profile with new avatar URL
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: url }),
      });

      if (!res.ok) {
        throw new Error("Failed to update avatar");
      }

      const data = await res.json();
      setProfile((prev) => (prev ? { ...prev, avatarUrl: data.avatarUrl } : null));
      setSuccess("Avatar updated successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update avatar");
      setTimeout(() => setError(null), 3000);
    }
  };

  // Get available tabs for the current role
  const availableTabs = profile
    ? TABS.filter((tab) => tab.roles.includes(profile.role))
    : [];

  // Determine auth method
  const getAuthMethod = (): "credentials" | "google" | "oauth" => {
    if (profile?.hasPassword) {
      return "credentials";
    }
    // Could be enhanced to check the actual provider from account data
    return "google";
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-12 animate-pulse rounded-lg bg-stone-200 dark:bg-stone-800" />
        <div className="h-96 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
        <User className="mx-auto h-12 w-12 text-stone-400" />
        <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
          Profile not found
        </h3>
        <p className="mt-2 text-stone-500">Unable to load profile data.</p>
      </div>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case "profile":
        return (
          <ProfileDetailsTab
            profile={profile}
            onUpdate={handleUpdateProfile}
          />
        );

      case "learning":
        return <LearnerLearningTab />;

      case "professional":
        return <MentorProfessionalTab />;

      case "availability":
        return <MentorAvailabilityTab />;

      case "access":
        return <AdminAccessTab />;

      case "platform":
        return <SuperAdminPlatformTab />;

      case "audit":
        return <SuperAdminAuditTab />;

      case "settings":
        return <SettingsTab initialPreferences={profile.preference} />;

      case "security":
        return (
          <SecurityTab
            hasPassword={profile.hasPassword}
            authMethod={getAuthMethod()}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          My Profile
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          View and manage your account information
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="rounded-lg bg-green-50 p-4 text-green-700 dark:bg-green-900/20 dark:text-green-400">
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Profile Header Card */}
      <ProfileHeader
        profile={profile}
        onAvatarChange={handleAvatarChange}
      />

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="-mb-px flex gap-6 overflow-x-auto">
          {availableTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "border-neutral-900 text-neutral-900 dark:border-white dark:text-white"
                  : "border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>{renderTabContent()}</div>
    </div>
  );
}
