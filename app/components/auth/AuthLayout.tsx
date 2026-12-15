"use client";

import Link from "next/link";
import type { AuthLayoutProps } from "./types";

export function AuthLayout({
  children,
  title,
  subtitle,
  organization,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 dark:bg-stone-950">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            {organization?.logoUrl ? (
              <img
                src={organization.logoUrl}
                alt={organization.name}
                className="h-8 w-8 rounded object-contain"
              />
            ) : (
              <>
                <span className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {organization?.name || "Cohort LMS"}
                </span>
                {!organization && (
                  <span className="text-xl font-bold text-stone-400 dark:text-stone-600">
                    OS
                  </span>
                )}
              </>
            )}
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="rounded-xl border border-stone-200 bg-white p-8 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            {/* Title */}
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                  {subtitle}
                </p>
              )}
            </div>

            {/* Content */}
            {children}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white py-4 dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm text-stone-500 dark:text-stone-400">
            &copy; {new Date().getFullYear()} Cohort LMS OS. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
