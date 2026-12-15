"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  Medal,
  Award,
  TrendingUp,
  Flame,
  Star,
  Crown,
  Users,
  Zap,
} from "lucide-react";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface LeaderboardEntry {
  rank: number;
  learnerId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  points: number;
  score: number;
  progress: number;
  streak: number;
  level: number;
  badges: any[];
  cohort: {
    id: string;
    name: string;
    course: {
      id: string;
      title: string;
    };
  };
  isCurrentUser: boolean;
}

interface LeaderboardData {
  topLearners: LeaderboardEntry[];
  currentUser: {
    rank: number;
    points: number;
    score: number;
    progress: number;
    streak: number;
    percentile: number;
    cohort?: {
      id: string;
      name: string;
    };
  } | null;
  totalLearners: number;
}

export function Leaderboard() {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      // Fetch cohort-specific leaderboard if user has a cohort
      // First get current cohort from dashboard or local context
      const res = await fetch("/api/learner/leaderboard?limit=6");
      if (res.ok) {
        const leaderboardData = await res.json();
        // If user has a cohort, fetch cohort-specific data
        if (leaderboardData.currentUser?.cohort?.id) {
          const cohortRes = await fetch(
            `/api/learner/leaderboard?limit=6&cohortId=${leaderboardData.currentUser.cohort.id}`
          );
          if (cohortRes.ok) {
            const cohortData = await cohortRes.json();
            setData(cohortData);
            return;
          }
        }
        setData(leaderboardData);
      }
    } catch (error) {
      console.error("Failed to fetch leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1)
      return <Crown className="h-5 w-5 text-yellow-500" />;
    if (rank === 2)
      return <Medal className="h-5 w-5 text-gray-400" />;
    if (rank === 3)
      return <Award className="h-5 w-5 text-amber-600" />;
    return null;
  };

  const getRankGradient = (rank: number) => {
    if (rank === 1) {
      return "from-yellow-400 to-yellow-600";
    }
    if (rank === 2) {
      return "from-gray-300 to-gray-500";
    }
    if (rank === 3) {
      return "from-amber-400 to-amber-600";
    }
    return "from-stone-400 to-stone-600";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 rounded-full border-4 border-stone-200 border-t-blue-600"
        />
      </div>
    );
  }

  if (!data || data.topLearners.length === 0) {
    return null;
  }

  return (
    <BackgroundGradient containerClassName="rounded-2xl">
      <div className="rounded-2xl bg-white p-6 dark:bg-stone-900">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
              className="rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 p-2"
            >
              <Trophy className="h-5 w-5 text-white" />
            </motion.div>
            <div>
              <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                Cohort Leaderboard
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Top performers in your cohort
              </p>
            </div>
          </div>
          {data.currentUser && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="text-right"
            >
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                You're better than
              </p>
              <p className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                {data.currentUser.percentile.toFixed(0)}%
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                of learners
              </p>
            </motion.div>
          )}
        </div>

        {/* Current User Stats - Horizontal */}
        {data.currentUser && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6 grid grid-cols-4 gap-3 rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-blue-500/5 p-4"
          >
            <div className="text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Trophy className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Rank
                </p>
              </div>
              <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                #{data.currentUser.rank}
              </p>
              <p className="text-[10px] text-stone-500 dark:text-stone-400">
                of {data.totalLearners}
              </p>
            </div>

            <div className="text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Star className="h-3 w-3 text-yellow-600 dark:text-yellow-400" />
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Points
                </p>
              </div>
              <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                {data.currentUser.points.toLocaleString()}
              </p>
            </div>

            <div className="text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Flame className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Streak
                </p>
              </div>
              <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                {data.currentUser.streak}
              </p>
              <p className="text-[10px] text-stone-500 dark:text-stone-400">days</p>
            </div>

            <div className="text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Zap className="h-3 w-3 text-green-600 dark:text-green-400" />
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Progress
                </p>
              </div>
              <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                {data.currentUser.progress.toFixed(0)}%
              </p>
            </div>
          </motion.div>
        )}

        {/* Top 3 Podium - Horizontal */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          {data.topLearners.slice(0, 3).map((entry, index) => {
            const displayOrder = [1, 0, 2]; // 2nd, 1st, 3rd for podium effect
            const actualEntry = data.topLearners[displayOrder[index]];
            if (!actualEntry) return null;

            return (
              <motion.div
                key={actualEntry.learnerId}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
                className={cn(
                  "relative rounded-xl border p-3 text-center",
                  actualEntry.isCurrentUser
                    ? "border-purple-500/30 bg-gradient-to-br from-purple-500/20 to-blue-500/10"
                    : "border-stone-200 bg-gradient-to-br from-white to-stone-50 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50",
                  actualEntry.rank === 1 ? "order-2" : actualEntry.rank === 2 ? "order-1" : "order-3"
                )}
                style={{
                  marginTop: actualEntry.rank === 1 ? "0" : actualEntry.rank === 2 ? "20px" : "30px",
                }}
              >
                {/* Rank Badge */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  {getRankIcon(actualEntry.rank) ? (
                    <div className={cn("rounded-full bg-gradient-to-br p-2 shadow-lg", getRankGradient(actualEntry.rank))}>
                      {getRankIcon(actualEntry.rank)}
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-stone-400 to-stone-600 text-sm font-bold text-white shadow-lg">
                      {actualEntry.rank}
                    </div>
                  )}
                </div>

                {/* Avatar */}
                <div className="mb-2 mt-6 flex justify-center">
                  <div className="relative">
                    {actualEntry.avatarUrl ? (
                      <img
                        src={actualEntry.avatarUrl}
                        alt={actualEntry.name}
                        className="h-12 w-12 rounded-full object-cover ring-2 ring-white dark:ring-stone-800"
                      />
                    ) : (
                      <div className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold ring-2 ring-white dark:ring-stone-800",
                        actualEntry.rank === 1
                          ? "bg-gradient-to-br from-yellow-400 to-yellow-600 text-white"
                          : actualEntry.rank === 2
                          ? "bg-gradient-to-br from-gray-300 to-gray-500 text-white"
                          : "bg-gradient-to-br from-amber-400 to-amber-600 text-white"
                      )}>
                        {actualEntry.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    {actualEntry.streak > 0 && (
                      <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-white">
                        <Flame className="h-3 w-3" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Name */}
                <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  {actualEntry.name.split(" ")[0]}
                  {actualEntry.isCurrentUser && (
                    <span className="ml-1 text-[10px] text-purple-600 dark:text-purple-400">
                      (You)
                    </span>
                  )}
                </p>

                {/* Points */}
                <p className="mt-1 text-lg font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
                  {actualEntry.points.toLocaleString()}
                </p>
                <p className="text-[10px] text-stone-500 dark:text-stone-400">points</p>
              </motion.div>
            );
          })}
        </div>

        {/* Remaining Learners - Compact List */}
        {data.topLearners.length > 3 && (
          <div className="space-y-2">
            {data.topLearners.slice(3, 6).map((entry, index) => (
              <motion.div
                key={entry.learnerId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-3",
                  entry.isCurrentUser
                    ? "border-purple-500/30 bg-gradient-to-r from-purple-500/20 to-blue-500/10"
                    : "border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-800/50"
                )}
              >
                {/* Rank */}
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-stone-400 to-stone-600 text-xs font-bold text-white">
                  {entry.rank}
                </div>

                {/* Avatar & Name */}
                <div className="relative">
                  {entry.avatarUrl ? (
                    <img
                      src={entry.avatarUrl}
                      alt={entry.name}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                      {entry.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {entry.streak > 0 && (
                    <div className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white">
                      <Flame className="h-2 w-2" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {entry.name}
                    {entry.isCurrentUser && (
                      <span className="ml-1 text-xs text-purple-600 dark:text-purple-400">
                        (You)
                      </span>
                    )}
                  </p>
                </div>

                {/* Points */}
                <div className="text-right">
                  <p className="text-sm font-bold text-yellow-600 dark:text-yellow-400">
                    {entry.points.toLocaleString()}
                  </p>
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">pts</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </BackgroundGradient>
  );
}
