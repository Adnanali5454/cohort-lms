"use client";

import { Building2 } from "lucide-react";
import type { TenantSelectorProps } from "./types";

export function TenantSelector({ value, onChange, error }: TenantSelectorProps) {
  return (
    <div>
      <label
        htmlFor="tenant"
        className="mb-1.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
      >
        Organization Code
      </label>
      <div className="relative">
        <Building2 className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          id="tenant"
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s/g, "-"))}
          placeholder="e.g., acme-academy"
          className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 placeholder-stone-500 transition-colors focus:outline-none focus:ring-2 dark:bg-stone-900 dark:text-neutral-100 dark:placeholder-stone-400 ${
            error
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
              : "border-stone-300 focus:border-neutral-500 focus:ring-neutral-500/20 dark:border-stone-700"
          }`}
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
      <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
        Enter the organization code provided by your company
      </p>
    </div>
  );
}
