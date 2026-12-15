"use client";

/**
 * Learner refer-and-earn nudge. Pops on every dashboard page until the learner
 * dismisses it. State lives in localStorage so it persists across browser
 * sessions — opening the LMS in a new browser shows the dialog again.
 *
 * Dismissal actions:
 *   • "Refer and Earn"  → navigate to /learner/referrals + mark closed
 *                         (won't pop again in this browser).
 *   • "Remind Me Later" → re-show after 3 days.
 *   • Close (×)         → mark closed (won't pop again in this browser).
 *
 * Overlap guard: if another full-screen overlay (e.g. the onboarding wizard)
 * is already on screen, we skip this load and try again next page.
 *
 * Reward amount: set `NEXT_PUBLIC_REFERRAL_REWARD_AMOUNT` in env to change
 * the headline number without redeploying the component. Defaults to 4000.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const STATE_KEY = "referPromoState"; // "closed" | "remind_later"
const REMIND_AT_KEY = "referPromoRemindAt"; // ms epoch
const REMIND_LATER_MS = 3 * 24 * 60 * 60 * 1000; // 3 days
const SHOW_DELAY_MS = 1500; // wait for other modals (onboarding) to settle

// Default reward amount when env var isn't set. Override per-deployment via
// NEXT_PUBLIC_REFERRAL_REWARD_AMOUNT — value is read at build time on the
// client bundle, so changing it requires a redeploy. The number is shown in
// Indian-grouped format (4000 → ₹4,000).
const DEFAULT_REWARD = 3000;
const REWARD_AMOUNT =
  Number(process.env.NEXT_PUBLIC_REFERRAL_REWARD_AMOUNT) || DEFAULT_REWARD;
const FORMATTED_REWARD = `₹${REWARD_AMOUNT.toLocaleString("en-IN")}`;

export function ReferPromoModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const state = localStorage.getItem(STATE_KEY);
      if (state === "closed") return;
      if (state === "remind_later") {
        const remindAt = parseInt(
          localStorage.getItem(REMIND_AT_KEY) || "0",
          10
        );
        if (Number.isFinite(remindAt) && Date.now() < remindAt) return;
      }
    } catch {
      // localStorage can throw in private mode — fall through and show it.
    }

    const t = window.setTimeout(() => {
      // Defer if any other full-screen overlay is already on screen (e.g. the
      // onboarding wizard renders `<div class="fixed inset-0 z-50 ...">`).
      if (document.querySelector("div.fixed.inset-0")) return;
      setOpen(true);
    }, SHOW_DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  const closePermanent = () => {
    try {
      localStorage.setItem(STATE_KEY, "closed");
    } catch { /* ignore */ }
    setOpen(false);
  };

  const remindLater = () => {
    try {
      localStorage.setItem(STATE_KEY, "remind_later");
      localStorage.setItem(
        REMIND_AT_KEY,
        String(Date.now() + REMIND_LATER_MS)
      );
    } catch { /* ignore */ }
    setOpen(false);
  };

  const goToRefer = () => {
    closePermanent();
    router.push("/learner/referrals");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closePermanent}
        >
          <motion.div
            className="relative w-full max-w-md"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", damping: 22, stiffness: 220 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button — sits OUTSIDE the card, top-right, like the
                reference. Floats above the dark surface in a white pill. */}
            <button
              onClick={closePermanent}
              aria-label="Close"
              className="absolute -right-2 -top-2 z-20 grid h-9 w-9 place-items-center rounded-full bg-white text-stone-700 shadow-lg transition-colors hover:bg-stone-100 sm:right-3 sm:top-3"
            >
              <X className="h-4 w-4" strokeWidth={2.5} />
            </button>

            {/* The card itself — deep navy with confetti triangles up top
                and the big amount headline as the focal point. */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#1a2855] via-[#15224a] to-[#0f1a3a] shadow-2xl shadow-black/40">
              {/* Confetti triangles — purely decorative, inline SVG. Sits at
                  the top half so the eye lands on the amount text below. */}
              <ConfettiTriangles />

              {/* Body */}
              <div className="relative px-7 pb-7 pt-44 text-center sm:pt-48">
                {/* The amount — the whole point of this dialog. */}
                <h2 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                  Earn{" "}
                  <span className="bg-gradient-to-r from-amber-300 to-yellow-200 bg-clip-text text-transparent">
                    {FORMATTED_REWARD}
                  </span>{" "}
                  on every successful referral!
                </h2>

                {/* Hairline divider */}
                <div className="mx-auto my-5 h-px w-32 bg-white/30" />

                <p className="text-base font-semibold text-white">
                  Start referring today!!
                </p>

                {/* Primary CTA — solid yellow, big, rounded */}
                <button
                  onClick={goToRefer}
                  className="mt-6 w-full rounded-full bg-amber-400 px-6 py-3.5 text-base font-bold text-[#1a2855] shadow-lg shadow-amber-500/30 transition-all hover:bg-amber-300 hover:shadow-amber-400/40 active:scale-[0.99]"
                >
                  Refer and Earn
                </button>

                {/* Secondary: text-only "Remind Me Later" */}
                <button
                  onClick={remindLater}
                  className="mt-4 text-sm font-semibold text-white/90 underline underline-offset-4 transition-colors hover:text-white"
                >
                  Remind Me Later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Decorative confetti triangles — five overlapping shapes with distinct
 * colors and rotations, positioned absolute at the top of the card. Static
 * (no motion) so it doesn't distract from the headline number.
 */
function ConfettiTriangles() {
  return (
    <svg
      viewBox="0 0 400 200"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-x-0 top-0 h-44 w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id="conf-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff5e7d" />
          <stop offset="100%" stopColor="#d6315a" />
        </linearGradient>
        <linearGradient id="conf-orange" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff8a3d" />
          <stop offset="100%" stopColor="#e26113" />
        </linearGradient>
        <linearGradient id="conf-yellow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd75e" />
          <stop offset="100%" stopColor="#f5a623" />
        </linearGradient>
        <linearGradient id="conf-teal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4fd1c5" />
          <stop offset="100%" stopColor="#2c9d93" />
        </linearGradient>
        <linearGradient id="conf-pink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff7eb6" />
          <stop offset="100%" stopColor="#e84393" />
        </linearGradient>
      </defs>

      {/* Big red triangle, top-left */}
      <polygon points="80,-20 200,80 60,90" fill="url(#conf-red)" />

      {/* Big yellow/orange triangle, top-center */}
      <polygon
        points="160,-30 280,30 200,120"
        fill="url(#conf-yellow)"
      />

      {/* Orange shard right */}
      <polygon points="240,-10 340,40 270,100" fill="url(#conf-orange)" />

      {/* Teal shard upper-right */}
      <polygon points="300,30 380,10 360,80" fill="url(#conf-teal)" />

      {/* Small pink triangle, left edge mid */}
      <polygon points="20,80 70,100 30,140" fill="url(#conf-pink)" />

      {/* Tiny accent triangles scattered for variety */}
      <polygon points="120,110 145,120 130,140" fill="url(#conf-orange)" opacity="0.95" />
      <polygon points="220,120 260,130 240,160" fill="url(#conf-red)" opacity="0.85" />
      <polygon points="350,110 390,135 360,150" fill="url(#conf-yellow)" opacity="0.9" />
      <polygon points="0,30 35,60 5,75" fill="url(#conf-orange)" opacity="0.75" />
    </svg>
  );
}
