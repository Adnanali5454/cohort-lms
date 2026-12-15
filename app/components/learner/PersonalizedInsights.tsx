"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Lightbulb,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Target,
  Flame,
  Clock,
  Star,
  Award,
  BookOpen,
  AlertCircle,
  ChevronRight,
  Zap,
} from "lucide-react";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface Insight {
  type: "success" | "warning" | "critical" | "info";
  title: string;
  description: string;
  icon: string;
}

interface Recommendation {
  title: string;
  description: string;
  priority: "critical" | "high" | "medium" | "low";
}

interface AreaItem {
  title: string;
  description: string;
  icon: string;
  actionable?: boolean;
}

interface InsightsData {
  insights: Insight[];
  recommendations: Recommendation[];
  weakAreas: AreaItem[];
  strengths: AreaItem[];
  stats: {
    totalAssignments: number;
    submittedAssignments: number;
    pendingAssignments: number;
    overdueAssignments: number;
    contentCompletionRate: number;
    currentStreak: number;
    longestStreak: number;
    rank: number | null;
    percentile: number | null;
  };
}

export function PersonalizedInsights() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      const res = await fetch("/api/learner/insights");
      if (res.ok) {
        const insightsData = await res.json();
        setData(insightsData);
      }
    } catch (error) {
      console.error("Failed to fetch insights:", error);
    } finally {
      setLoading(false);
    }
  };

  const getInsightIcon = (iconName: string) => {
    const icons: Record<string, React.ReactNode> = {
      flame: <Flame className="h-4 w-4" />,
      star: <Star className="h-4 w-4" />,
      "trending-down": <TrendingDown className="h-4 w-4" />,
      "trending-up": <TrendingUp className="h-4 w-4" />,
      "alert-circle": <AlertCircle className="h-4 w-4" />,
      clipboard: <BookOpen className="h-4 w-4" />,
      clock: <Clock className="h-4 w-4" />,
      trophy: <Award className="h-4 w-4" />,
      book: <BookOpen className="h-4 w-4" />,
      "check-circle": <CheckCircle2 className="h-4 w-4" />,
      alert: <AlertTriangle className="h-4 w-4" />,
    };
    return icons[iconName] || <Lightbulb className="h-4 w-4" />;
  };

  const getInsightStyle = (type: string) => {
    switch (type) {
      case "success":
        return {
          border: "border-green-500/20",
          bg: "bg-gradient-to-br from-green-500/10 to-emerald-500/5",
          text: "text-green-600 dark:text-green-400",
          icon: "bg-green-500/20 text-green-600 dark:text-green-400",
        };
      case "warning":
        return {
          border: "border-amber-500/20",
          bg: "bg-gradient-to-br from-amber-500/10 to-yellow-500/5",
          text: "text-amber-600 dark:text-amber-400",
          icon: "bg-amber-500/20 text-amber-600 dark:text-amber-400",
        };
      case "critical":
        return {
          border: "border-red-500/20",
          bg: "bg-gradient-to-br from-red-500/10 to-rose-500/5",
          text: "text-red-600 dark:text-red-400",
          icon: "bg-red-500/20 text-red-600 dark:text-red-400",
        };
      default:
        return {
          border: "border-blue-500/20",
          bg: "bg-gradient-to-br from-blue-500/10 to-indigo-500/5",
          text: "text-blue-600 dark:text-blue-400",
          icon: "bg-blue-500/20 text-blue-600 dark:text-blue-400",
        };
    }
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-500 text-white";
      case "high":
        return "bg-orange-500 text-white";
      case "medium":
        return "bg-yellow-500 text-white";
      default:
        return "bg-blue-500 text-white";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 rounded-full border-4 border-stone-200 border-t-purple-600"
        />
      </div>
    );
  }

  if (!data || (data.insights.length === 0 && data.recommendations.length === 0 && data.strengths.length === 0 && data.weakAreas.length === 0)) {
    return null;
  }

  return (
    <BackgroundGradient containerClassName="rounded-2xl">
      <div className="rounded-2xl bg-white p-6 dark:bg-stone-900">
        {/* Header */}
        <div className="mb-6 flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            className="rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 p-2"
          >
            <Lightbulb className="h-5 w-5 text-white" />
          </motion.div>
          <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
            AI-Powered Insights
          </h3>
        </div>

        <div className="space-y-4">
          {/* Key Insights - Horizontal Scroll */}
          {data.insights.length > 0 && (
            <div className="overflow-x-auto pb-2">
              <div className="flex gap-3" style={{ minWidth: "min-content" }}>
                {data.insights.map((insight, index) => {
                  const style = getInsightStyle(insight.type);
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={cn(
                        "flex min-w-[280px] items-start gap-3 rounded-xl border p-4",
                        style.border,
                        style.bg
                      )}
                    >
                      <div className={cn("rounded-lg p-2", style.icon)}>
                        {getInsightIcon(insight.icon)}
                      </div>
                      <div className="flex-1">
                        <p className={cn("text-sm font-semibold", style.text)}>
                          {insight.title}
                        </p>
                        <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                          {insight.description}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recommendations & Strengths/Weaknesses - Horizontal Layout */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Recommended Actions */}
            {data.recommendations.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-indigo-500/5 p-4"
              >
                <div className="mb-3 flex items-center gap-2">
                  <div className="rounded-lg bg-purple-500/20 p-1.5">
                    <Target className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    Recommended Actions
                  </h4>
                </div>
                <div className="space-y-2">
                  {data.recommendations.slice(0, 2).map((rec, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="flex items-start gap-2 rounded-lg bg-white/50 p-3 dark:bg-stone-800/50"
                    >
                      <ChevronRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-purple-600 dark:text-purple-400" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                            {rec.title}
                          </p>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              getPriorityStyle(rec.priority)
                            )}
                          >
                            {rec.priority}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
                          {rec.description}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Strengths & Improvements Combined */}
            <div className="space-y-4">
              {/* Strengths */}
              {data.strengths.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="rounded-xl border border-green-500/20 bg-gradient-to-br from-green-500/10 to-emerald-500/5 p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <div className="rounded-lg bg-green-500/20 p-1.5">
                      <Star className="h-4 w-4 text-green-600 dark:text-green-400" />
                    </div>
                    <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      Your Strengths
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {data.strengths.slice(0, 2).map((strength, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <div className="text-green-600 dark:text-green-400">
                          {getInsightIcon(strength.icon)}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            {strength.title}
                          </p>
                          <p className="text-xs text-stone-600 dark:text-stone-400">
                            {strength.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Weak Areas */}
              {data.weakAreas.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="rounded-xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <div className="rounded-lg bg-amber-500/20 p-1.5">
                      <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      Focus Areas
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {data.weakAreas.slice(0, 2).map((area, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <div className="text-amber-600 dark:text-amber-400">
                          {getInsightIcon(area.icon)}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            {area.title}
                          </p>
                          <p className="text-xs text-stone-600 dark:text-stone-400">
                            {area.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>
    </BackgroundGradient>
  );
}
