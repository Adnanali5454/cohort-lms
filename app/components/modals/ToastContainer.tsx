"use client";

import { CheckCircle, XCircle, AlertCircle, Info, X } from "lucide-react";
import { useAppStore } from "@/app/lib/store";

export function ToastContainer() {
  const { toasts, dismissToast } = useAppStore();

  if (toasts.length === 0) return null;

  const icons = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertCircle,
    info: Info,
  };

  const colors = {
    success: {
      bg: "bg-green-50 dark:bg-green-900/20",
      border: "border-green-200 dark:border-green-800",
      icon: "text-green-600 dark:text-green-500",
      title: "text-green-900 dark:text-green-100",
    },
    error: {
      bg: "bg-red-50 dark:bg-red-900/20",
      border: "border-red-200 dark:border-red-800",
      icon: "text-red-600 dark:text-red-500",
      title: "text-red-900 dark:text-red-100",
    },
    warning: {
      bg: "bg-amber-50 dark:bg-amber-900/20",
      border: "border-amber-200 dark:border-amber-800",
      icon: "text-amber-600 dark:text-amber-500",
      title: "text-amber-900 dark:text-amber-100",
    },
    info: {
      bg: "bg-blue-50 dark:bg-blue-900/20",
      border: "border-blue-200 dark:border-blue-800",
      icon: "text-blue-600 dark:text-blue-500",
      title: "text-blue-900 dark:text-blue-100",
    },
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const Icon = icons[toast.type];
        const colorScheme = colors[toast.type];

        return (
          <div
            key={toast.id}
            className={`flex w-80 items-start gap-3 rounded-lg border p-4 shadow-lg ${colorScheme.bg} ${colorScheme.border}`}
            role="alert"
          >
            <Icon className={`h-5 w-5 flex-shrink-0 ${colorScheme.icon}`} />
            <div className="flex-1">
              <p className={`text-sm font-medium ${colorScheme.title}`}>
                {toast.title}
              </p>
              {toast.message && (
                <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="flex-shrink-0 rounded p-1 text-stone-400 hover:bg-white/50 hover:text-stone-600 dark:hover:bg-black/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
