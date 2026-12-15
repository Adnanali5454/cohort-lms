"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { User } from "@/app/lib/store";

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<User, "id" | "createdAt" | "lastLogin">) => void;
  user?: User | null;
  title?: string;
}

export function UserModal({
  isOpen,
  onClose,
  onSubmit,
  user,
  title = "Add User",
}: UserModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "learner" as User["role"],
    status: "active" as User["status"],
    avatarUrl: null as string | null,
    organizationId: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        avatarUrl: user.avatarUrl,
        organizationId: user.organizationId || "",
      });
    } else {
      setFormData({
        name: "",
        email: "",
        role: "learner",
        status: "active",
        avatarUrl: null,
        organizationId: "",
      });
    }
    setErrors({});
  }, [user, isOpen]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      // New users get a random one-time password; they set their own via "Forgot password".
      const submitData = { ...formData };
      if (!user) {
        const bytes = crypto.getRandomValues(new Uint8Array(12));
        (submitData as any).password =
          Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("") + "A1!";
      }
      onSubmit(submitData);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.name
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="Enter full name"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-500">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors dark:bg-neutral-800 ${
                errors.email
                  ? "border-red-500"
                  : "border-stone-300 focus:border-neutral-900 dark:border-stone-700 dark:focus:border-neutral-400"
              }`}
              placeholder="email@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-500">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Role
            </label>
            <select
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value as User["role"] })
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
            >
              <option value="learner">Learner</option>
              <option value="mentor">Mentor</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as User["status"] })
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900 dark:border-stone-700 dark:bg-neutral-800 dark:focus:border-neutral-400"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-neutral-100 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              {user ? "Update" : "Add"} User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
