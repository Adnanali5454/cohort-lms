"use client";

import { useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { GoogleAuthButton } from "./GoogleAuthButton";
import type { LoginFormProps } from "./types";

export function LoginForm({
  onSubmit,
  onForgotPassword,
  onGoogleAuth,
  isLoading,
  error,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const validate = () => {
    const errors: { email?: string; password?: string } = {};

    if (!email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Please enter a valid email";
    }

    if (!password) {
      errors.password = "Password is required";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({ email, password, rememberMe });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Error message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Google Auth */}
      {onGoogleAuth && (
        <>
          <GoogleAuthButton onClick={onGoogleAuth} isLoading={isLoading} />
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-stone-200 dark:border-stone-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-4 text-stone-500 dark:bg-stone-900 dark:text-stone-400">
                or continue with email
              </span>
            </div>
          </div>
        </>
      )}

      {/* Email field */}
      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 placeholder-stone-500 transition-colors focus:outline-none focus:ring-2 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400 ${
              validationErrors.email
                ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                : "border-stone-300 focus:border-neutral-500 focus:ring-neutral-500/20 dark:border-stone-700"
            }`}
          />
        </div>
        {validationErrors.email && (
          <p className="mt-1.5 text-xs text-red-600">{validationErrors.email}</p>
        )}
      </div>

      {/* Password field */}
      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          Password
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type={showPassword ? "text" : "password"}
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-12 text-sm text-neutral-900 placeholder-stone-500 transition-colors focus:outline-none focus:ring-2 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400 ${
              validationErrors.password
                ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                : "border-stone-300 focus:border-neutral-500 focus:ring-neutral-500/20 dark:border-stone-700"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" />
            ) : (
              <Eye className="h-5 w-5" />
            )}
          </button>
        </div>
        {validationErrors.password && (
          <p className="mt-1.5 text-xs text-red-600">
            {validationErrors.password}
          </p>
        )}
      </div>

      {/* Remember me & Forgot password */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 text-neutral-900 focus:ring-neutral-500 dark:border-stone-700 dark:bg-stone-800"
          />
          <span className="text-sm text-stone-600 dark:text-stone-400">
            Remember me
          </span>
        </label>
        {onForgotPassword && (
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-sm font-medium text-neutral-900 hover:underline dark:text-neutral-100"
          >
            Forgot password?
          </button>
        )}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
      >
        {isLoading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
