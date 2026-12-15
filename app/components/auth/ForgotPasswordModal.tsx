"use client";

import { useState } from "react";
import { X, Mail, ArrowLeft, CheckCircle, KeyRound } from "lucide-react";
import type { ForgotPasswordModalProps } from "./types";

type Step = "email" | "otp" | "done";

export function ForgotPasswordModal({
  isOpen,
  onClose,
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setStep("email");
    setEmail("");
    setOtp("");
    setPassword("");
    setConfirm("");
    setError(null);
    setLoading(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || "Failed to send code. Please try again.");
        return;
      }
      // Always advances — the API returns success even for unknown emails so we
      // don't leak which addresses are registered.
      setStep("otp");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Enter the 6-digit code from your email");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otp.trim(), password }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(j.error || "Failed to reset password.");
        return;
      }
      setStep("done");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const inputBase =
    "w-full rounded-lg border bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 placeholder-stone-500 transition-colors focus:outline-none focus:ring-2 border-stone-300 focus:border-neutral-500 focus:ring-neutral-500/20 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400 dark:border-stone-700";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />
      <div className="relative w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-300"
        >
          <X className="h-5 w-5" />
        </button>

        {step === "done" ? (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-500" />
            </div>
            <h2 className="mb-2 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
              Password updated
            </h2>
            <p className="mb-6 text-sm text-stone-600 dark:text-stone-400">
              You can now sign in with your new password.
            </p>
            <button
              onClick={handleClose}
              className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Back to Login
            </button>
          </div>
        ) : step === "email" ? (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                Reset your password
              </h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                Enter your email and we&apos;ll send you a 6-digit code
              </p>
            </div>
            <form onSubmit={sendOtp} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputBase}
                />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {loading ? "Sending…" : "Send code"}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="flex w-full items-center justify-center gap-2 text-sm text-stone-600 transition-colors hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                Enter code & new password
              </h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                We sent a 6-digit code to{" "}
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {email}
                </span>
              </p>
            </div>
            <form onSubmit={submitReset} className="space-y-4">
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code"
                  className={`${inputBase} tracking-[0.4em]`}
                />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className={inputBase.replace("pl-10", "pl-4")}
              />
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm new password"
                className={inputBase.replace("pl-10", "pl-4")}
              />
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {loading ? "Resetting…" : "Reset password"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setError(null);
                }}
                className="flex w-full items-center justify-center gap-2 text-sm text-stone-600 transition-colors hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
              >
                <ArrowLeft className="h-4 w-4" />
                Use a different email
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
