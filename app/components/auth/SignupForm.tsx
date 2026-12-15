"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, User, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";
import type { SignupFormProps } from "./types";

export function SignupForm({
  onSubmit,
  onGoogleAuth,
  isLoading,
  error,
}: SignupFormProps) {
  const [companyName, setCompanyName] = useState("");
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    companyName?: string;
    adminName?: string;
    email?: string;
    password?: string;
    acceptTerms?: string;
  }>({});

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  };

  const validate = () => {
    const errors: typeof validationErrors = {};

    if (!companyName.trim()) {
      errors.companyName = "Company name is required";
    } else if (companyName.trim().length < 2) {
      errors.companyName = "Company name must be at least 2 characters";
    }

    if (!adminName.trim()) {
      errors.adminName = "Your name is required";
    }

    if (!email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Please enter a valid email";
    }

    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    } else if (!/\d/.test(password)) {
      errors.password = "Password must contain at least one number";
    } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.password = "Password must contain at least one special character";
    }

    if (!acceptTerms) {
      errors.acceptTerms = "You must accept the terms and conditions";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({
        companyName: companyName.trim(),
        adminName: adminName.trim(),
        email,
        password,
        acceptTerms,
      });
    }
  };

  const slug = generateSlug(companyName);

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
          <GoogleAuthButton
            onClick={onGoogleAuth}
            isLoading={isLoading}
            label="Sign up with Google"
          />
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

      {/* Company name field */}
      <div>
        <label
          htmlFor="companyName"
          className="mb-1.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          Company name
        </label>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            id="companyName"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Academy"
            className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 placeholder-stone-500 transition-colors focus:outline-none focus:ring-2 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400 ${
              validationErrors.companyName
                ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                : "border-stone-300 focus:border-neutral-500 focus:ring-neutral-500/20 dark:border-stone-700"
            }`}
          />
        </div>
        {validationErrors.companyName ? (
          <p className="mt-1.5 text-xs text-red-600">
            {validationErrors.companyName}
          </p>
        ) : (
          slug && (
            <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
              Your URL will be:{" "}
              <span className="font-medium text-neutral-900 dark:text-neutral-100">
                {slug}.example.com
              </span>
            </p>
          )
        )}
      </div>

      {/* Admin name field */}
      <div>
        <label
          htmlFor="adminName"
          className="mb-1.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          Your name
        </label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            id="adminName"
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            placeholder="John Doe"
            className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 placeholder-stone-500 transition-colors focus:outline-none focus:ring-2 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400 ${
              validationErrors.adminName
                ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                : "border-stone-300 focus:border-neutral-500 focus:ring-neutral-500/20 dark:border-stone-700"
            }`}
          />
        </div>
        {validationErrors.adminName && (
          <p className="mt-1.5 text-xs text-red-600">
            {validationErrors.adminName}
          </p>
        )}
      </div>

      {/* Email field */}
      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          Work email
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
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
            placeholder="Create a strong password"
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
        {validationErrors.password ? (
          <p className="mt-1.5 text-xs text-red-600">
            {validationErrors.password}
          </p>
        ) : (
          <PasswordStrengthIndicator password={password} />
        )}
      </div>

      {/* Terms checkbox */}
      <div>
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={acceptTerms}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-stone-300 text-neutral-900 focus:ring-neutral-500 dark:border-stone-700 dark:bg-stone-800"
          />
          <span className="text-sm text-stone-600 dark:text-stone-400">
            I agree to the{" "}
            <Link
              href="/terms"
              className="font-medium text-neutral-900 hover:underline dark:text-neutral-100"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-medium text-neutral-900 hover:underline dark:text-neutral-100"
            >
              Privacy Policy
            </Link>
          </span>
        </label>
        {validationErrors.acceptTerms && (
          <p className="mt-1.5 text-xs text-red-600">
            {validationErrors.acceptTerms}
          </p>
        )}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
      >
        {isLoading ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
