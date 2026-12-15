"use client";

import { useState } from "react";
import { Edit2, X, Save, Loader2 } from "lucide-react";

interface ProfileDetailsTabProps {
  profile: {
    name: string;
    email: string;
    phone: string | null;
    bio: string | null;
    role: string;
  };
  onUpdate: (data: { name?: string; email?: string; phone?: string; bio?: string }) => Promise<void>;
}

const formatRole = (role: string) => {
  return role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

// Role-based field permissions
const canEditName = (role: string) => role === "admin" || role === "super_admin";
const canEditEmail = (role: string) => role === "admin" || role === "super_admin";
const canEditPhone = (role: string) => role !== "mentor";
const canEditAnyField = (role: string) => canEditName(role) || canEditPhone(role);

export default function ProfileDetailsTab({ profile, onUpdate }: ProfileDetailsTabProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone || "",
    bio: profile.bio || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const payload: { name?: string; email?: string; phone?: string; bio?: string } = {};
      if (canEditName(profile.role)) {
        payload.name = editData.name;
        payload.bio = editData.bio;
      }
      if (canEditEmail(profile.role)) {
        payload.email = editData.email;
      }
      if (canEditPhone(profile.role)) {
        payload.phone = editData.phone;
      }
      await onUpdate(payload);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({
      name: profile.name,
      email: profile.email,
      phone: profile.phone || "",
      bio: profile.bio || "",
    });
    setError(null);
  };

  const readOnlyField = (value: string | null, placeholder = "Not set") => (
    <p className="text-stone-900 dark:text-white">
      {value || <span className="text-stone-400">{placeholder}</span>}
    </p>
  );

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
          Personal Information
        </h3>
        {canEditAnyField(profile.role) && (
          !isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <Edit2 className="h-4 w-4" />
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                className="flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save
              </button>
            </div>
          )
        )}
      </div>

      {profile.role === "mentor" && (
        <div className="mb-4 rounded-lg bg-stone-50 px-4 py-3 text-sm text-stone-500 dark:bg-stone-800 dark:text-stone-400">
          Profile fields are managed by your administrator.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          {/* Full Name */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Full Name
            </label>
            {isEditing && canEditName(profile.role) ? (
              <input
                type="text"
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            ) : (
              readOnlyField(profile.name)
            )}
          </div>

          {/* Email Address */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Email Address
            </label>
            {isEditing && canEditEmail(profile.role) ? (
              <input
                type="email"
                value={editData.email}
                onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            ) : (
              <>
                <p className="text-stone-900 dark:text-white">{profile.email}</p>
                {!canEditEmail(profile.role) && (
                  <p className="text-xs text-stone-500 mt-1">Email cannot be changed</p>
                )}
              </>
            )}
          </div>

          {/* Phone Number */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Phone Number
            </label>
            {isEditing && canEditPhone(profile.role) ? (
              <input
                type="tel"
                value={editData.phone}
                onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            ) : (
              readOnlyField(profile.phone)
            )}
          </div>

          {/* Role */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Role
            </label>
            <p className="text-stone-900 dark:text-white">{formatRole(profile.role)}</p>
          </div>
        </div>

        {/* Bio — only shown/editable for admin and super_admin */}
        {(profile.role === "admin" || profile.role === "super_admin") && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
              Bio
            </label>
            {isEditing ? (
              <textarea
                value={editData.bio}
                onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                rows={4}
                placeholder="Tell us about yourself..."
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            ) : (
              readOnlyField(profile.bio, "No bio added")
            )}
          </div>
        )}
      </div>
    </div>
  );
}
