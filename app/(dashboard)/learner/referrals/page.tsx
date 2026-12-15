"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Gift,
  Send,
  Wallet,
  Check,
  Loader2,
  Sparkles,
  User as UserIcon,
  Phone,
  Mail,
  AlertCircle,
} from "lucide-react";

interface Referral {
  id: string;
  refereeName: string;
  refereePhone: string;
  refereeEmail: string | null;
  status: "pending" | "contacted" | "enrolled" | "rewarded" | "dropped" | "duplicate";
  rewardAmount: number;
  rewardedAt: string | null;
  createdAt: string;
}

interface Stats {
  total: number;
  enrolled: number;
  rewarded: number;
  totalEarned: number;
  pendingReward: number;
}

const STATUS_LABEL: Record<Referral["status"], { label: string; classes: string }> = {
  pending: { label: "Submitted", classes: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  contacted: { label: "Team Contacting", classes: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  enrolled: { label: "Enrolled · Reward Due", classes: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  rewarded: { label: "Reward Paid", classes: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  dropped: { label: "Not Enrolled", classes: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400" },
  duplicate: { label: "Already Referred", classes: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400" },
};

function formatReferralCreatedAt(createdAt: string) {
  return new Date(createdAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function LearnerReferralsPage() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    enrolled: 0,
    rewarded: 0,
    totalEarned: 0,
    pendingReward: 0,
  });
  const [upiId, setUpiId] = useState<string>("");
  const [upiInput, setUpiInput] = useState<string>("");
  const [upiEditing, setUpiEditing] = useState(false);
  const [upiSaving, setUpiSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Submission form
  const [refereeName, setRefereeName] = useState("");
  const [refereePhone, setRefereePhone] = useState("");
  const [refereeEmail, setRefereeEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const fetchReferrals = useCallback(async () => {
    try {
      const res = await fetch("/api/learner/referrals");
      if (res.ok) {
        const data = await res.json();
        setReferrals(data.referrals || []);
        setStats(data.stats || stats);
      }
    } catch (err) {
      console.error("Failed to load referrals:", err);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchUpi = useCallback(async () => {
    try {
      const res = await fetch("/api/learner/profile/upi");
      if (res.ok) {
        const data = await res.json();
        setUpiId(data.upiId || "");
        setUpiInput(data.upiId || "");
      }
    } catch (err) {
      console.error("Failed to load UPI:", err);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchReferrals(), fetchUpi()]);
      setLoading(false);
    };
    load();
  }, [fetchReferrals, fetchUpi]);

  const handleSaveUpi = async () => {
    if (upiSaving) return;
    setUpiSaving(true);
    try {
      const res = await fetch("/api/learner/profile/upi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: upiInput.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setUpiId(data.upiId || "");
        setUpiInput(data.upiId || "");
        setUpiEditing(false);
      } else {
        const body = await res.json().catch(() => ({}));
        alert(body.error || "Failed to save UPI ID");
      }
    } finally {
      setUpiSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setFormNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/learner/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refereeName: refereeName.trim(),
          refereePhone: refereePhone.trim(),
          refereeEmail: refereeEmail.trim() || undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setRefereeName("");
        setRefereePhone("");
        setRefereeEmail("");
        if (body.duplicateWarning) {
          setFormNotice(body.duplicateWarning);
        } else {
          setFormNotice("Referral submitted — our team will reach out soon.");
        }
        await fetchReferrals();
      } else {
        setFormError(body.error || "Could not submit referral");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-pink-600 to-rose-600 p-6 text-white">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-90">
            <Sparkles className="h-4 w-4" />
            Refer & Earn
          </div>
          <h1 className="mt-2 text-3xl font-bold leading-tight">
            Refer a friend and win ₹3,000!
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/90">
            Know someone who&apos;d love this program? Drop their details below.
            When they enroll, we&apos;ll pay you ₹3,000 to your UPI.
          </p>
        </div>
        <Gift className="absolute -right-4 -top-2 h-40 w-40 rotate-12 text-white/10" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Referred" value={stats.total} />
        <StatCard label="Enrolled" value={stats.enrolled} />
        <StatCard label="Earned" value={`₹${stats.totalEarned.toLocaleString("en-IN")}`} />
        <StatCard
          label="Pending Reward"
          value={`₹${stats.pendingReward.toLocaleString("en-IN")}`}
          accent
        />
      </div>

      {/* UPI row */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-950">
        <Wallet className="h-5 w-5 text-stone-400" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-stone-800 dark:text-stone-200">UPI ID for payouts</p>
          {!upiEditing ? (
            <p className="mt-1 text-xs text-stone-500">
              {upiId ? (
                <>
                  <span className="font-mono text-stone-700 dark:text-stone-300">{upiId}</span>
                  <span className="ml-2">— rewards will be sent here</span>
                </>
              ) : (
                <span className="text-amber-700 dark:text-amber-400">
                  Not set yet. Add it so we can pay your rewards.
                </span>
              )}
            </p>
          ) : (
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={upiInput}
                onChange={(e) => setUpiInput(e.target.value)}
                placeholder="yourname@upi"
                className="w-full max-w-xs rounded-lg border border-stone-200 px-3 py-1.5 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
              <button
                onClick={handleSaveUpi}
                disabled={upiSaving}
                className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
              >
                {upiSaving ? "Saving..." : "Save"}
              </button>
              <button
                onClick={() => {
                  setUpiEditing(false);
                  setUpiInput(upiId);
                }}
                className="rounded-lg px-3 py-1.5 text-xs text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
        {!upiEditing && (
          <button
            onClick={() => setUpiEditing(true)}
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            {upiId ? "Change" : "Add UPI"}
          </button>
        )}
      </div>

      {/* Submission form */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-950">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
          Refer a new friend
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Phone number is required so our team can reach out. Email is optional.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-3">
          <FormField
            label="Friend's name"
            icon={<UserIcon className="h-4 w-4" />}
            value={refereeName}
            onChange={setRefereeName}
            required
            placeholder="Riya Sharma"
          />
          <FormField
            label="Phone number"
            icon={<Phone className="h-4 w-4" />}
            value={refereePhone}
            onChange={setRefereePhone}
            required
            placeholder="9876543210"
            type="tel"
          />
          <FormField
            label="Email (optional)"
            icon={<Mail className="h-4 w-4" />}
            value={refereeEmail}
            onChange={setRefereeEmail}
            placeholder="riya@example.com"
            type="email"
          />
          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              {formError && (
                <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                  <AlertCircle className="h-3 w-3" />
                  {formError}
                </span>
              )}
              {formNotice && (
                <span className="flex items-center gap-1 text-green-700 dark:text-green-400">
                  <Check className="h-3 w-3" />
                  {formNotice}
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting || !refereeName.trim() || !refereePhone.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting..." : "Submit Referral"}
            </button>
          </div>
        </form>
      </div>

      {/* List of past referrals */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-stone-900 dark:text-stone-100">
          Your referrals
        </h2>
        {referrals.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
            <Gift className="mb-2 h-6 w-6 text-stone-300" />
            <p className="text-sm text-stone-400">
              No referrals yet — submit your first one above.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
            {referrals.map((r, idx) => {
              const cfg = STATUS_LABEL[r.status];
              return (
                <div
                  key={r.id}
                  className={`flex flex-wrap items-center gap-3 px-4 py-3 ${
                    idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-stone-900 dark:text-stone-100">
                      {r.refereeName}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                      {r.refereePhone}
                      {r.refereeEmail && ` · ${r.refereeEmail}`}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${cfg.classes}`}
                  >
                    {cfg.label}
                  </span>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      ₹{r.rewardAmount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      {formatReferralCreatedAt(r.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        accent
          ? "border-amber-200 bg-amber-50 dark:border-amber-900/30 dark:bg-amber-900/10"
          : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950"
      }`}
    >
      <p className="text-xs text-stone-500 dark:text-stone-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ? "text-amber-800 dark:text-amber-400" : "text-stone-900 dark:text-stone-100"}`}>
        {value}
      </p>
    </div>
  );
}

function FormField({
  label,
  icon,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-stone-700 dark:text-stone-300">{label}</span>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
          {icon}
        </span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        />
      </div>
    </label>
  );
}
