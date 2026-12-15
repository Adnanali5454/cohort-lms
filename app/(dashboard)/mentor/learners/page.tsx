"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
} from "lucide-react";

interface Learner {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  progress: number;
  score: number;
  status: string;
  cohortId: string;
  cohortName: string;
}

interface Cohort {
  id: string;
  name: string;
  learners: {
    learnerId: string;
    learner: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
    };
    progress: number;
    score: number;
    status: string;
  }[];
}

export default function MentorLearnersPage() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [cohortFilter, setCohortFilter] = useState<string>("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch all cohorts with learners
      const res = await fetch("/api/mentor/cohorts?limit=100");
      const data = await res.json();

      setCohorts(data.data);

      // Flatten learners from all cohorts
      const allLearners: Learner[] = [];
      for (const cohort of data.data) {
        const cohortRes = await fetch(`/api/mentor/cohorts/${cohort.id}`);
        const cohortData = await cohortRes.json();

        for (const enrollment of cohortData.learners || []) {
          allLearners.push({
            id: enrollment.id,
            name: enrollment.name,
            email: enrollment.email,
            avatarUrl: enrollment.avatarUrl,
            progress: enrollment.progress,
            score: enrollment.score,
            status: enrollment.status,
            cohortId: cohort.id,
            cohortName: cohort.name,
          });
        }
      }

      setLearners(allLearners);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLearners = learners.filter((learner) => {
    const matchesSearch =
      !searchQuery ||
      learner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      learner.email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = !statusFilter || learner.status === statusFilter;
    const matchesCohort = !cohortFilter || learner.cohortId === cohortFilter;

    return matchesSearch && matchesStatus && matchesCohort;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ahead":
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case "at_risk":
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <TrendingDown className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ahead":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "at_risk":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Learner Progress
        </h1>
        <p className="text-stone-500 dark:text-stone-400">
          Track and monitor learner progress across your cohorts
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search learners..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="">All Statuses</option>
            <option value="on_track">On Track</option>
            <option value="ahead">Ahead</option>
            <option value="at_risk">At Risk</option>
          </select>
        </div>
        <select
          value={cohortFilter}
          onChange={(e) => setCohortFilter(e.target.value)}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Cohorts</option>
          {cohorts.map((cohort) => (
            <option key={cohort.id} value={cohort.id}>
              {cohort.name}
            </option>
          ))}
        </select>
      </div>

      {/* Stats Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-2xl font-bold text-stone-900 dark:text-white">
            {learners.length}
          </p>
          <p className="text-sm text-stone-500">Total Learners</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-2xl font-bold text-green-600">
            {learners.filter((l) => l.status === "ahead").length}
          </p>
          <p className="text-sm text-stone-500">Ahead</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-2xl font-bold text-blue-600">
            {learners.filter((l) => l.status === "on_track").length}
          </p>
          <p className="text-sm text-stone-500">On Track</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-2xl font-bold text-red-600">
            {learners.filter((l) => l.status === "at_risk").length}
          </p>
          <p className="text-sm text-stone-500">At Risk</p>
        </div>
      </div>

      {/* Learners Table */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : filteredLearners.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Users className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No learners found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {searchQuery || statusFilter || cohortFilter
              ? "Try adjusting your filters"
              : "No learners are enrolled in your cohorts yet."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Learner
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Cohort
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Progress
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredLearners.map((learner) => (
                  <tr
                    key={`${learner.id}-${learner.cohortId}`}
                    className="border-b border-stone-100 dark:border-stone-800"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-stone-200 dark:bg-stone-700">
                          {learner.avatarUrl ? (
                            <img
                              src={learner.avatarUrl}
                              alt={learner.name}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium text-stone-600 dark:text-stone-300">
                              {learner.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-stone-900 dark:text-white">
                            {learner.name}
                          </p>
                          <p className="text-sm text-stone-500">{learner.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600 dark:text-stone-300">
                      {learner.cohortName}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: `${learner.progress}%` }}
                          />
                        </div>
                        <span className="text-sm text-stone-600 dark:text-stone-300">
                          {learner.progress.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-stone-900 dark:text-white">
                      {learner.score.toFixed(0)}%
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(learner.status)}`}
                      >
                        {getStatusIcon(learner.status)}
                        {learner.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/mentor/learners/${learner.id}?cohortId=${learner.cohortId}`}
                        className="text-sm font-medium text-blue-600 hover:underline"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
