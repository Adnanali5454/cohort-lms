"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import {
  AuthLayout,
  LoginForm,
  ForgotPasswordModal,
} from "@/app/components/auth";
import type { LoginCredentials } from "@/app/components/auth";

type LoginRole = "admin" | "mentor" | "learner" | "super_admin";

// Set to true to re-enable the self-signup link on the login page
const ENABLE_SELF_SIGNUP = false;

function LoginContent() {
  const searchParams = useSearchParams();

  // Get callback URL but sanitize it to prevent redirect loops
  const rawCallbackUrl = searchParams.get("callbackUrl") || "";
  let callbackUrl = "";
  try {
    const decoded = decodeURIComponent(rawCallbackUrl);
    // Only use callback if it's a simple path that doesn't include login/signup/callbackUrl
    // Also reject if it's too long (indicates nested redirects)
    if (
      decoded &&
      decoded.length < 100 &&
      !decoded.includes('login') &&
      !decoded.includes('signup') &&
      !decoded.includes('callbackUrl') &&
      decoded.startsWith('/')
    ) {
      callbackUrl = decoded;
    }
  } catch {
    // If decoding fails, ignore the callback URL
    callbackUrl = "";
  }

  // If we have a problematic URL, redirect to clean login
  useEffect(() => {
    if (rawCallbackUrl && rawCallbackUrl.includes('callbackUrl')) {
      // Clean up the URL by removing the callback chain
      window.history.replaceState({}, '', '/login');
    }
  }, [rawCallbackUrl]);

  const [selectedRole, setSelectedRole] = useState<LoginRole>("learner");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [isGoogleAvailable, setIsGoogleAvailable] = useState(false);

  // Check if Google OAuth is available
  useEffect(() => {
    fetch('/api/auth/providers')
      .then(res => res.json())
      .then(data => {
        setIsGoogleAvailable(data.providers?.google || false);
      })
      .catch(() => {
        setIsGoogleAvailable(false);
      });
  }, []);

  const handleLogin = async (credentials: LoginCredentials) => {
    setError(null);
    setIsLoading(true);

    try {
      // First, get the CSRF token
      const csrfRes = await fetch('/api/auth/csrf', { credentials: 'include' });
      const { csrfToken } = await csrfRes.json();

      // Submit credentials directly to the callback
      const res = await fetch('/api/auth/callback/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          csrfToken,
          email: credentials.email,
          password: credentials.password,
        }),
        credentials: 'include', // Important: include cookies
      });

      // Check if we now have a session (check session first, before URL errors)
      const sessionRes = await fetch('/api/auth/session', { credentials: 'include' });
      const session = await sessionRes.json();

      if (session?.user) {
        // We have a session, redirect based on actual role from DB
        const userRole = session.user.role;
        const redirectUrl = callbackUrl || (
          userRole === 'super_admin' ? '/superadmin' :
          userRole === 'admin' ? '/admin' :
          userRole === 'mentor' ? '/mentor' :
          '/learner'
        );
        window.location.href = redirectUrl;
        return;
      }

      // No session - check the final URL for error details
      const finalUrl = res.url;
      if (finalUrl.includes('error=')) {
        const url = new URL(finalUrl);
        const errorType = url.searchParams.get('error');
        switch (errorType) {
          case 'CredentialsSignin':
            setError("Invalid email or password. Please check your credentials and try again.");
            break;
          case 'Configuration':
            setError("Invalid email or password. Please check your credentials and try again.");
            break;
          case 'AccessDenied':
            setError("Access denied. Your account may be deactivated.");
            break;
          default:
            setError("Sign in failed. Please check your credentials and try again.");
        }
        setIsLoading(false);
        return;
      }

      setError("Sign in failed. Please check your credentials and try again.");
      setIsLoading(false);
    } catch (err) {
      console.error("Login error:", err);
      setError("An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const getDefaultRedirect = (role: LoginRole) => {
    switch (role) {
      case "super_admin": return "/superadmin";
      case "admin": return "/admin";
      case "mentor": return "/mentor";
      default: return "/learner";
    }
  };

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    try {
      await signIn("google", {
        callbackUrl: callbackUrl || getDefaultRedirect(selectedRole),
      });
    } catch {
      setError("Failed to sign in with Google");
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (email: string) => {
    setIsForgotLoading(true);
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your account to continue"
    >

      {/* Login form */}
      <LoginForm
        onSubmit={handleLogin}
        onForgotPassword={() => setShowForgotPassword(true)}
        onGoogleAuth={isGoogleAvailable ? handleGoogleAuth : undefined}
        isLoading={isLoading}
        error={error}
      />

      {/* Signup link — controlled by ENABLE_SELF_SIGNUP flag */}
      {ENABLE_SELF_SIGNUP && (
        <p className="mt-6 text-center text-sm text-stone-600 dark:text-stone-400">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-medium text-neutral-900 hover:underline dark:text-neutral-100"
          >
            Create one
          </Link>
        </p>
      )}

      {/* Forgot password modal */}
      <ForgotPasswordModal
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
      />
    </AuthLayout>
  );
}

function LoginFallback() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your account to continue"
    >
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900" />
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginContent />
    </Suspense>
  );
}
