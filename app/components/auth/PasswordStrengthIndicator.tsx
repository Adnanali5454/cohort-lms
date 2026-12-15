"use client";

import { Check, X } from "lucide-react";
import type { PasswordStrengthIndicatorProps } from "./types";

interface PasswordRequirement {
  label: string;
  test: (password: string) => boolean;
}

const requirements: PasswordRequirement[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "Contains a number", test: (p) => /\d/.test(p) },
  { label: "Contains a special character", test: (p) => /[!@#$%^&*(),.?":{}|<>]/.test(p) },
  { label: "Contains uppercase letter", test: (p) => /[A-Z]/.test(p) },
];

export function PasswordStrengthIndicator({
  password,
}: PasswordStrengthIndicatorProps) {
  const passedCount = requirements.filter((req) => req.test(password)).length;
  const strength = passedCount / requirements.length;

  const getStrengthLabel = () => {
    if (strength === 0) return "";
    if (strength <= 0.25) return "Weak";
    if (strength <= 0.5) return "Fair";
    if (strength <= 0.75) return "Good";
    return "Strong";
  };

  const getStrengthColor = () => {
    if (strength <= 0.25) return "bg-red-500";
    if (strength <= 0.5) return "bg-orange-500";
    if (strength <= 0.75) return "bg-yellow-500";
    return "bg-green-500";
  };

  if (!password) return null;

  return (
    <div className="mt-2 space-y-3">
      {/* Strength bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-stone-500 dark:text-stone-400">
            Password strength
          </span>
          <span
            className={`font-medium ${
              strength <= 0.25
                ? "text-red-600"
                : strength <= 0.5
                ? "text-orange-600"
                : strength <= 0.75
                ? "text-yellow-600"
                : "text-green-600"
            }`}
          >
            {getStrengthLabel()}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
          <div
            className={`h-full transition-all duration-300 ${getStrengthColor()}`}
            style={{ width: `${strength * 100}%` }}
          />
        </div>
      </div>

      {/* Requirements list */}
      <ul className="space-y-1">
        {requirements.map((req) => {
          const passed = req.test(password);
          return (
            <li
              key={req.label}
              className={`flex items-center gap-2 text-xs ${
                passed
                  ? "text-green-600 dark:text-green-500"
                  : "text-stone-500 dark:text-stone-400"
              }`}
            >
              {passed ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <X className="h-3.5 w-3.5" />
              )}
              {req.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
