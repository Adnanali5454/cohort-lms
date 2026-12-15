"use client";

import { useState, useEffect, useCallback } from "react";
import { Fragment } from "react";
import {
  Gift,
  Filter,
  Loader2,
  Search,
  Phone,
  Mail,
  Wallet,
  Check,
  X,
  ArrowRight,
  Undo2,
  AlertOctagon,
  Copy as CopyIcon,
  PhoneCall,
  IndianRupee,
  ChevronRight,
  Download,
} from "lucide-react";

interface Referrer {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  upiId: string | null;
}

interface Referral {
  id: string;
  refereeName: string;
  refereePhone: string;
  refereeEmail: string | null;
  status: "pending" | "contacted" | "enrolled" | "rewarded" | "dropped" | "duplicate";
  rewardAmount: number;
  rewardedAt: string | null;
  paidVia: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  referrer: Referrer | null;
}

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "contacted", label: "Contacted" },
  { value: "enrolled", label: "Enrolled" },
  { value: "rewarded", label: "Rewarded" },
  { value: "dropped", label: "Dropped" },
  { value: "duplicate", label: "Duplicate" },
] as const;

const STATUS_BADGE: Record<Referral["status"], string> = {
  pending: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  contacted: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  enrolled: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  rewarded: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  dropped: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
  duplicate: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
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

// Happy-path lifecycle order, used by the stepper and the next-step CTA.
// Side branches (dropped, duplicate) are not part of this progression — they
// short-circuit out and can be undone back to the linear flow.
const FLOW = ["pending", "contacted", "enrolled", "rewarded"] as const;
type FlowStatus = (typeof FLOW)[number];

const FLOW_LABELS: Record<FlowStatus, string> = {
  pending: "Pending",
  contacted: "Contacted",
  enrolled: "Enrolled",
  rewarded: "Rewarded",
};

const NEXT_IN_FLOW: Partial<Record<FlowStatus, FlowStatus>> = {
  pending: "contacted",
  contacted: "enrolled",
  enrolled: "rewarded",
};
const PREV_IN_FLOW: Partial<Record<FlowStatus, FlowStatus>> = {
  contacted: "pending",
  enrolled: "contacted",
  rewarded: "enrolled",
};

const NEXT_CTA_LABEL: Partial<Record<FlowStatus, string>> = {
  pending: "Mark contacted",
  contacted: "Mark enrolled",
  enrolled: "Pay & mark rewarded",
};

export default function AdminReferralsPage() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [editing, setEditing] = useState<Referral | null>(null);

  const fetchReferrals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (statusFilter) params.set("status", statusFilter);
      if (createdFrom) params.set("createdFrom", createdFrom);
      if (createdTo) params.set("createdTo", createdTo);
      const res = await fetch(`/api/admin/referrals?${params}`);
      if (res.ok) {
        const data = await res.json();
        setReferrals(data.data ?? []);
      }
    } catch (err) {
      console.error("Failed to load referrals:", err);
    } finally {
      setLoading(false);
    }
  }, [createdFrom, createdTo, statusFilter]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  const filtered = referrals.filter((r) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      r.refereeName.toLowerCase().includes(s) ||
      r.refereePhone.includes(s) ||
      r.refereeEmail?.toLowerCase().includes(s) ||
      r.referrer?.name?.toLowerCase().includes(s) ||
      r.referrer?.email?.toLowerCase().includes(s)
    );
  });

  const totals = {
    total: referrals.length,
    enrolled: referrals.filter((r) => r.status === "enrolled" || r.status === "rewarded").length,
    pendingPayout: referrals
      .filter((r) => r.status === "enrolled")
      .reduce((sum, r) => sum + r.rewardAmount, 0),
    paid: referrals
      .filter((r) => r.status === "rewarded")
      .reduce((sum, r) => sum + r.rewardAmount, 0),
  };

  const handleExport = () => {
    // Honor the current filter chips + search box so the CSV matches what's
    // visible on screen (server applies status filter; search is repeated
    // server-side too as a safety net).
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    if (createdFrom) params.set("createdFrom", createdFrom);
    if (createdTo) params.set("createdTo", createdTo);
    const url = `/api/admin/referrals/export${params.toString() ? `?${params}` : ""}`;
    // Use a plain anchor click — browser handles the file download via the
    // Content-Disposition header from the endpoint.
    const a = document.createElement("a");
    a.href = url;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900 dark:text-stone-100">
            <Gift className="h-6 w-6 text-rose-500" />
            Referrals
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Track learner referrals and pay rewards manually via UPI.
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={loading || referrals.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Summary label="Total referrals" value={totals.total} />
        <Summary label="Enrolled" value={totals.enrolled} />
        <Summary label="Pending payout" value={`₹${totals.pendingPayout.toLocaleString("en-IN")}`} accent />
        <Summary label="Paid out" value={`₹${totals.paid.toLocaleString("en-IN")}`} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search referee or referrer..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-400">
            From Date
            <input
              type="date"
              value={createdFrom}
              onChange={(e) => setCreatedFrom(e.target.value)}
              max={createdTo || undefined}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-normal text-stone-700 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-400">
            To Date
            <input
              type="date"
              value={createdTo}
              onChange={(e) => setCreatedTo(e.target.value)}
              min={createdFrom || undefined}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-normal text-stone-700 outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </label>
          {(createdFrom || createdTo) && (
            <button
              onClick={() => {
                setCreatedFrom("");
                setCreatedTo("");
              }}
              className="rounded-lg px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              Clear dates
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white p-1 dark:border-stone-700 dark:bg-stone-900">
          <Filter className="ml-2 h-4 w-4 text-stone-400" />
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || "all"}
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === f.value
                  ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                  : "text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
          <Gift className="mb-2 h-8 w-8 text-stone-300" />
          <p className="text-sm text-stone-400">No referrals match this view.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
          {filtered.map((r, idx) => (
            <button
              key={r.id}
              onClick={() => setEditing(r)}
              className={`block w-full px-4 py-4 text-left transition-colors hover:bg-stone-50 dark:hover:bg-stone-900 ${
                idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-stone-900 dark:text-stone-100">
                      {r.refereeName}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {r.refereePhone}
                    </span>
                    {r.refereeEmail && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {r.refereeEmail}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    Referred by{" "}
                    <span className="font-medium text-stone-700 dark:text-stone-300">
                      {r.referrer?.name ?? "—"}
                    </span>
                    {r.referrer?.upiId && (
                      <span className="ml-2 inline-flex items-center gap-1">
                        <Wallet className="h-3 w-3" />
                        <span className="font-mono">{r.referrer.upiId}</span>
                      </span>
                    )}
                    {!r.referrer?.upiId && (
                      <span className="ml-2 italic text-amber-700 dark:text-amber-400">
                        UPI not set
                      </span>
                    )}
                  </p>
                  {r.adminNotes && (
                    <p className="mt-1 line-clamp-1 text-xs text-stone-500">
                      Note: {r.adminNotes}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                    ₹{r.rewardAmount.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {formatReferralCreatedAt(r.createdAt)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {editing && (
        <ReferralFlowModal
          referral={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await fetchReferrals();
          }}
          onSavedAndClose={async () => {
            setEditing(null);
            await fetchReferrals();
          }}
        />
      )}
    </div>
  );
}

function Summary({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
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

// ─────────────────────────────────────────────────────────────────────────────
// Flow-driven referral modal
// ─────────────────────────────────────────────────────────────────────────────
//
// Why a stepper instead of a dropdown: admins kept hunting through a status
// select to figure out "what happens next?". The lifecycle is actually linear
// (pending → contacted → enrolled → rewarded) with two terminal side-branches
// (dropped, duplicate). Surfacing the next step as the primary CTA and the
// branches as secondary actions removes a cognitive step. The same fields
// that the old form exposed (notes, reward amount, UPI receipt) are still
// here — they just appear when relevant.
//
// One save per click: every action button submits a PATCH with the current
// notes + reward + paidVia values. There is no implicit "save" — what the
// admin clicks is exactly what's persisted.

function ReferralFlowModal({
  referral,
  onClose,
  onSaved,
  onSavedAndClose,
}: {
  referral: Referral;
  onClose: () => void;
  onSaved: () => void;
  onSavedAndClose: () => void;
}) {
  // The modal mirrors the latest server state in-place so that after each
  // patch we can show the new stepper state without remounting the dialog.
  const [current, setCurrent] = useState<Referral>(referral);
  const [notes, setNotes] = useState(referral.adminNotes ?? "");
  const [paidVia, setPaidVia] = useState(referral.paidVia ?? "");
  const [rewardAmount, setRewardAmount] = useState(referral.rewardAmount);
  const [saving, setSaving] = useState<string | null>(null); // action key currently in flight
  const [error, setError] = useState<string | null>(null);

  const status = current.status;
  const inSideBranch = status === "dropped" || status === "duplicate";

  // Submit a status transition. `action` is just a label so we can disable
  // the right button while in flight; the actual change is `nextStatus`.
  const submit = async (
    action: string,
    nextStatus: Referral["status"],
    closeAfter: boolean,
    fieldOverrides?: Partial<{
      rewardAmount: number;
      paidVia: string;
      adminNotes: string;
    }>
  ) => {
    if (saving) return;
    setSaving(action);
    setError(null);
    try {
      const body = {
        status: nextStatus,
        adminNotes: fieldOverrides?.adminNotes ?? notes,
        paidVia: fieldOverrides?.paidVia ?? paidVia,
        rewardAmount: fieldOverrides?.rewardAmount ?? rewardAmount,
      };
      const res = await fetch(`/api/admin/referrals/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setError(errBody.error || "Failed to update referral");
        return;
      }
      // PATCH returns a flat patch object (no referrer/referee fields).
      // Merge over the existing state so the header keeps showing the
      // referee + referrer info we already had loaded.
      const json = await res.json().catch(() => ({}));
      const patch = (json.data ?? json) as Partial<Referral> | undefined;
      if (patch && patch.id) {
        setCurrent((prev) => ({ ...prev, ...patch }));
        if (typeof patch.rewardAmount === "number") {
          setRewardAmount(patch.rewardAmount);
        }
        if (typeof patch.paidVia === "string") setPaidVia(patch.paidVia ?? "");
        if (typeof patch.adminNotes === "string") setNotes(patch.adminNotes ?? "");
      }
      if (closeAfter) onSavedAndClose();
      else onSaved();
    } finally {
      setSaving(null);
    }
  };

  // The primary CTA depends on where we are in the flow.
  const nextStatus = NEXT_IN_FLOW[status as FlowStatus];
  const ctaLabel = nextStatus ? NEXT_CTA_LABEL[status as FlowStatus] : null;
  const prevStatus = PREV_IN_FLOW[status as FlowStatus];

  // Pay & mark rewarded requires concrete values — block the click until both
  // a non-zero amount and a paidVia receipt string are entered.
  const payoutReady =
    status !== "enrolled" || (rewardAmount > 0 && paidVia.trim().length > 0);

  const upiCopy = current.referrer?.upiId
    ? () => {
        navigator.clipboard?.writeText(current.referrer!.upiId!);
      }
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900">
        {/* ── Header: who and from whom ─────────────────────────────────── */}
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-stone-900 dark:text-stone-100">
              {current.refereeName}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3" /> {current.refereePhone}
              </span>
              {current.refereeEmail && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3" /> {current.refereeEmail}
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="-mt-1 rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ── Stepper ───────────────────────────────────────────────────── */}
        <div className="mt-5">
          {inSideBranch ? (
            <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-800">
              <AlertOctagon className="h-4 w-4 shrink-0 text-stone-500" />
              <span className="text-stone-700 dark:text-stone-300">
                This referral was marked{" "}
                <span className="font-semibold capitalize">{status}</span>. It is
                no longer in the active flow.
              </span>
            </div>
          ) : (
            <Stepper currentStatus={status as FlowStatus} />
          )}
        </div>

        {/* ── Referrer + payout context ────────────────────────────────── */}
        <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm dark:border-stone-700 dark:bg-stone-800/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-stone-500 dark:text-stone-400">
              Referred by{" "}
              <span className="font-medium text-stone-700 dark:text-stone-200">
                {current.referrer?.name ?? "—"}
              </span>
              {current.referrer?.phone && (
                <span className="ml-2 inline-flex items-center gap-1 text-stone-500">
                  <PhoneCall className="h-3 w-3" /> {current.referrer.phone}
                </span>
              )}
            </div>
            {current.referrer?.upiId ? (
              <button
                onClick={upiCopy ?? undefined}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-mono text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
                title="Copy UPI ID"
              >
                <Wallet className="h-3 w-3 text-stone-500" />
                {current.referrer.upiId}
                <CopyIcon className="h-3 w-3 text-stone-400" />
              </button>
            ) : (
              <span className="text-xs text-amber-700 dark:text-amber-400">
                UPI not set
              </span>
            )}
          </div>
        </div>

        {/* ── Conditional payout fields (only when about to mark rewarded) */}
        {status === "enrolled" && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-stone-700 dark:text-stone-300">
                Reward amount (₹)
              </label>
              <div className="relative mt-1">
                <IndianRupee className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="number"
                  min={0}
                  value={rewardAmount}
                  onChange={(e) => setRewardAmount(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-7 pr-3 text-sm tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-stone-700 dark:text-stone-300">
                Paid via (receipt)
              </label>
              <input
                type="text"
                value={paidVia}
                onChange={(e) => setPaidVia(e.target.value)}
                placeholder='e.g. "UPI 21 May Txn 4823"'
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>
          </div>
        )}

        {/* For the already-rewarded state, show the payout summary as read-only
            context but let the admin edit if they need to correct it. */}
        {status === "rewarded" && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-900/40 dark:bg-emerald-900/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-emerald-900 dark:text-emerald-200">
                Paid{" "}
                <span className="font-semibold">
                  ₹{current.rewardAmount.toLocaleString("en-IN")}
                </span>
                {current.paidVia && (
                  <>
                    {" "}via{" "}
                    <span className="font-medium">{current.paidVia}</span>
                  </>
                )}
                {current.rewardedAt && (
                  <>
                    {" "}on{" "}
                    {new Date(current.rewardedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </>
                )}
                .
              </div>
            </div>
          </div>
        )}

        {/* ── Admin notes (always editable) ─────────────────────────────── */}
        <div className="mt-4">
          <label className="text-xs font-medium text-stone-700 dark:text-stone-300">
            Admin notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Called on 21 May, asked about batch start dates…"
            className="mt-1 w-full resize-none rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          />
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        {/* ── Primary action ────────────────────────────────────────────── */}
        <div className="mt-5">
          {nextStatus && ctaLabel ? (
            <button
              onClick={() => submit("next", nextStatus, false)}
              disabled={saving !== null || !payoutReady}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              {saving === "next" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              {saving === "next" ? "Saving…" : ctaLabel}
            </button>
          ) : !inSideBranch ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
              <Check className="mr-1.5 inline h-4 w-4" />
              This referral has reached the end of the flow.
            </div>
          ) : null}

          {!payoutReady && status === "enrolled" && (
            <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
              Enter a non-zero reward amount and a payment receipt to enable payout.
            </p>
          )}
        </div>

        {/* ── Secondary actions ─────────────────────────────────────────── */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4 dark:border-stone-800">
          {prevStatus && !inSideBranch && (
            <button
              onClick={() => submit("undo", prevStatus, false)}
              disabled={saving !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Undo2 className="h-3 w-3" />
              {saving === "undo"
                ? "Saving…"
                : `Back to ${FLOW_LABELS[prevStatus]}`}
            </button>
          )}

          {inSideBranch ? (
            <button
              onClick={() => submit("reopen", "pending", false)}
              disabled={saving !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Undo2 className="h-3 w-3" />
              {saving === "reopen" ? "Saving…" : "Reopen as pending"}
            </button>
          ) : (
            <>
              {/* In this branch inSideBranch === false, so `status` is
                  guaranteed to be one of pending/contacted/enrolled/rewarded —
                  i.e. never already "dropped" or "duplicate" — so both
                  side-branch buttons always render here. */}
              <button
                onClick={() => submit("drop", "dropped", false)}
                disabled={saving !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
              >
                {saving === "drop" ? "Saving…" : "Mark dropped"}
              </button>
              <button
                onClick={() => submit("duplicate", "duplicate", false)}
                disabled={saving !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
              >
                {saving === "duplicate" ? "Saving…" : "Mark duplicate"}
              </button>
            </>
          )}

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => submit("notes", status, false)}
              disabled={saving !== null || notes === (current.adminNotes ?? "")}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-50 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              {saving === "notes" ? "Saving notes…" : "Save notes"}
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Stepper across the four-state happy path. Side branches don't render here —
// the parent shows a banner instead when in dropped/duplicate.
//
// Design: chip-style. Each step is a labelled pill colored by state:
//   • Completed → emerald fill + check
//   • Current   → dark fill + bold + ring, with a subtle pulsing dot
//   • Future    → muted fill + outline dot
// Tiny chevrons between chips show direction without taking much width, so
// the whole stepper fits inside the dialog's max-w-xl on mobile too.
function Stepper({ currentStatus }: { currentStatus: FlowStatus }) {
  const currentIdx = FLOW.indexOf(currentStatus);
  return (
    <div>
      {/* Step-count label, gives a quick "where am I" answer at a glance */}
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Status
        </p>
        <p className="text-[11px] tabular-nums text-stone-400 dark:text-stone-500">
          Step {currentIdx + 1} of {FLOW.length}
        </p>
      </div>

      <div className="flex items-center gap-1">
        {FLOW.map((step, idx) => {
          const done = idx < currentIdx;
          const active = idx === currentIdx;

          const chipClasses = active
            ? "bg-stone-900 text-white ring-2 ring-stone-900/15 dark:bg-stone-100 dark:text-stone-900 dark:ring-stone-100/20"
            : done
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
              : "bg-stone-50 text-stone-400 dark:bg-stone-800/70 dark:text-stone-500";

          return (
            <Fragment key={step}>
              <div
                className={`flex flex-1 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] sm:text-xs font-semibold transition-colors ${chipClasses}`}
                aria-current={active ? "step" : undefined}
              >
                {done ? (
                  <Check className="h-3 w-3 shrink-0" strokeWidth={3} />
                ) : active ? (
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    {/* Pulsing dot — calm reminder of "you are here" */}
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
                  </span>
                ) : (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full border border-current opacity-60" />
                )}
                <span className="truncate">{FLOW_LABELS[step]}</span>
              </div>
              {idx < FLOW.length - 1 && (
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    idx < currentIdx
                      ? "text-emerald-500/70 dark:text-emerald-400/70"
                      : "text-stone-300 dark:text-stone-600"
                  }`}
                  aria-hidden
                />
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
