"use client";

import { useState, useEffect } from "react";
import {
  Megaphone,
  Plus,
  Pin,
  Users,
  Calendar,
  Filter,
} from "lucide-react";
import { AnnouncementModal } from "@/app/components/modals";

interface Announcement {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  author: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  cohort: {
    id: string;
    name: string;
  } | null;
  readCount: number;
}

interface Cohort {
  id: string;
  name: string;
  courseName: string;
}

export default function MentorAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [cohortFilter, setCohortFilter] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, [cohortFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch cohorts
      const cohortsRes = await fetch("/api/mentor/cohorts?limit=100");
      const cohortsData = await cohortsRes.json();
      setCohorts(
        cohortsData.data.map((c: { id: string; name: string; course: { title: string } }) => ({
          id: c.id,
          name: c.name,
          courseName: c.course.title,
        }))
      );

      // Fetch announcements
      const params = new URLSearchParams();
      if (cohortFilter) params.set("cohortId", cohortFilter);

      const res = await fetch(`/api/mentor/announcements?${params}`);
      const data = await res.json();
      setAnnouncements(data.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAnnouncement = async (data: {
    cohortId: string;
    title: string;
    content: string;
    isPinned?: boolean;
  }) => {
    try {
      const res = await fetch("/api/mentor/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setModalOpen(false);
        fetchData();
      }
    } catch (error) {
      console.error("Failed to create announcement:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Announcements
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Communicate with your cohort learners
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          New Announcement
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />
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
      </div>

      {/* Announcements List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Megaphone className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No announcements yet
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            Create your first announcement to communicate with learners.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
          >
            Create Announcement
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Pinned Announcements */}
          {announcements.filter((a) => a.isPinned).length > 0 && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Pin className="h-4 w-4" />
                Pinned
              </h2>
              {announcements
                .filter((a) => a.isPinned)
                .map((announcement) => (
                  <AnnouncementCard key={announcement.id} announcement={announcement} />
                ))}
            </div>
          )}

          {/* Regular Announcements */}
          {announcements.filter((a) => !a.isPinned).length > 0 && (
            <div className="space-y-4">
              {announcements.filter((a) => a.isPinned).length > 0 && (
                <h2 className="text-sm font-medium text-stone-500">Recent</h2>
              )}
              {announcements
                .filter((a) => !a.isPinned)
                .map((announcement) => (
                  <AnnouncementCard key={announcement.id} announcement={announcement} />
                ))}
            </div>
          )}
        </div>
      )}

      {/* Create Announcement Modal */}
      <AnnouncementModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(data) => {
          handleCreateAnnouncement({
            cohortId: data.cohortId,
            title: data.title,
            content: data.content,
          });
        }}
        cohorts={cohorts}
        defaultCohortId={cohortFilter || cohorts[0]?.id}
        authorId=""
        authorName=""
      />
    </div>
  );
}

function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
              {announcement.title}
            </h3>
            {announcement.isPinned && (
              <Pin className="h-4 w-4 text-amber-500" />
            )}
          </div>
          <p className="mt-2 text-stone-600 dark:text-stone-300 whitespace-pre-wrap">
            {announcement.content}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-stone-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-stone-200 dark:bg-stone-700">
              {announcement.author.avatarUrl ? (
                <img
                  src={announcement.author.avatarUrl}
                  alt={announcement.author.name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium text-stone-600 dark:text-stone-300">
                  {announcement.author.name.charAt(0)}
                </div>
              )}
            </div>
            <span>{announcement.author.name}</span>
          </div>
          {announcement.cohort && (
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              {announcement.cohort.name}
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span>{announcement.readCount} read</span>
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {new Date(announcement.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
}
