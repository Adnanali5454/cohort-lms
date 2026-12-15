"use client";

import { useState, useRef } from "react";
import {
  Mail,
  Building2,
  Calendar,
  Clock,
  Phone,
  Camera,
  Loader2,
} from "lucide-react";

interface ProfileHeaderProps {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    avatarUrl: string | null;
    createdAt: string;
    lastLogin: string | null;
    organization: {
      name: string;
    } | null;
  };
  onAvatarChange?: (file: File) => Promise<void>;
}

const getRoleBadgeColor = (role: string) => {
  switch (role) {
    case "super_admin":
      return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
    case "admin":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
    case "mentor":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
    case "learner":
      return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
    default:
      return "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400";
  }
};

const formatRole = (role: string) => {
  return role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export default function ProfileHeader({ profile, onAvatarChange }: ProfileHeaderProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onAvatarChange) {
      setUploading(true);
      try {
        await onAvatarChange(file);
      } finally {
        setUploading(false);
      }
    }
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
        {/* Avatar */}
        <div className="relative">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-3xl font-bold text-white overflow-hidden">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="h-full w-full object-cover"
              />
            ) : (
              profile.name?.charAt(0).toUpperCase() || "U"
            )}
          </div>
          <button
            onClick={handleAvatarClick}
            disabled={uploading}
            className="absolute bottom-0 right-0 rounded-full bg-white p-1.5 shadow-md hover:bg-stone-50 dark:bg-stone-800 dark:hover:bg-stone-700 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-stone-600 dark:text-stone-400" />
            ) : (
              <Camera className="h-4 w-4 text-stone-600 dark:text-stone-400" />
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Info */}
        <div className="flex-1 text-center md:text-left">
          <div className="flex items-center justify-center gap-2 md:justify-start">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
              {profile.name}
            </h2>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${getRoleBadgeColor(profile.role)}`}
            >
              {formatRole(profile.role)}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-center gap-2 text-stone-500 md:justify-start">
            <Mail className="h-4 w-4" />
            <span>{profile.email}</span>
          </div>

          {profile.phone && (
            <div className="mt-1 flex items-center justify-center gap-2 text-stone-500 md:justify-start">
              <Phone className="h-4 w-4" />
              <span>{profile.phone}</span>
            </div>
          )}

          {profile.organization && (
            <div className="mt-2 flex items-center justify-center gap-1.5 text-sm text-stone-600 dark:text-stone-400 md:justify-start">
              <Building2 className="h-4 w-4" />
              {profile.organization.name}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm text-stone-500 md:justify-start">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              Joined {new Date(profile.createdAt).toLocaleDateString()}
            </span>
            {profile.lastLogin && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                Last login {new Date(profile.lastLogin).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
