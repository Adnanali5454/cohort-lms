"use client";

import { Mail, X } from "lucide-react";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HelpModal({ isOpen, onClose }: HelpModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">Help & Support</h2>
          <button
            onClick={onClose}
            className="rounded-md p-2 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="h-4 w-4 text-stone-500" />
          </button>
        </div>
        
        <div className="space-y-4">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Need assistance? Reach out to our support team. We typically respond within 1-2 business days.
          </p>

          <div
            className="flex items-center gap-4 rounded-lg border border-stone-200 p-4 dark:border-stone-800"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-medium text-stone-900 dark:text-white">Email Us</h3>
              <p className="text-sm text-stone-500">support@example.com</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
