"use client";

import { useState } from "react";
import { Shield, Key, LogOut, Loader2, AlertCircle } from "lucide-react";
import { signOut } from "next-auth/react";
import { PasswordChangeForm } from "../shared";

interface SecurityTabProps {
  hasPassword: boolean;
  authMethod: "credentials" | "google" | "oauth";
}

export default function SecurityTab({ hasPassword, authMethod }: SecurityTabProps) {
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handlePasswordChange = async (currentPassword: string, newPassword: string) => {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to change password");
    }
  };

  const handleLogoutAllDevices = async () => {
    try {
      setLoggingOutAll(true);
      // Sign out and redirect to login
      await signOut({ callbackUrl: "/login" });
    } catch (err) {
      console.error("Failed to logout:", err);
      setLoggingOutAll(false);
    }
  };

  const getAuthMethodDisplay = () => {
    switch (authMethod) {
      case "google":
        return {
          label: "Google Account",
          description: "You signed up using your Google account",
          icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          ),
        };
      case "credentials":
        return {
          label: "Email & Password",
          description: "You signed up with your email and password",
          icon: <Key className="h-5 w-5" />,
        };
      default:
        return {
          label: "OAuth Provider",
          description: "You signed up using a third-party provider",
          icon: <Key className="h-5 w-5" />,
        };
    }
  };

  const authDisplay = getAuthMethodDisplay();

  return (
    <div className="space-y-6">
      {/* Authentication Method */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="h-5 w-5 text-stone-500" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Authentication
          </h3>
        </div>

        <div className="flex items-center gap-4 p-4 rounded-lg bg-stone-50 dark:bg-stone-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-stone-600 dark:bg-stone-700 dark:text-stone-400">
            {authDisplay.icon}
          </div>
          <div>
            <p className="font-medium text-stone-900 dark:text-white">
              {authDisplay.label}
            </p>
            <p className="text-sm text-stone-500">{authDisplay.description}</p>
          </div>
        </div>
      </div>

      {/* Password Change (only for credential users) */}
      {hasPassword ? (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-2 mb-6">
            <Key className="h-5 w-5 text-stone-500" />
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
              Change Password
            </h3>
          </div>

          <PasswordChangeForm onSubmit={handlePasswordChange} />
        </div>
      ) : (
        <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-2 mb-4">
            <Key className="h-5 w-5 text-stone-500" />
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
              Password
            </h3>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200">
                OAuth Account
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                You signed in using an external provider. Password management is handled
                through that provider&apos;s settings.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Session Management */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 mb-4">
          <LogOut className="h-5 w-5 text-stone-500" />
          <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
            Session Management
          </h3>
        </div>

        <p className="text-sm text-stone-500 dark:text-stone-400 mb-4">
          Sign out from all devices and sessions. You will need to sign in again.
        </p>

        <button
          onClick={handleLogoutAllDevices}
          disabled={loggingOutAll}
          className="flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20 disabled:opacity-50"
        >
          {loggingOutAll ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          Sign Out from All Devices
        </button>
      </div>
    </div>
  );
}
