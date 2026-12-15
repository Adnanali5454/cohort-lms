"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
    BookOpen,
    Users,
    FolderOpen,
    FileText,
    Video,
    Clock,
    ChevronRight,
} from "lucide-react";

interface MentorCourse {
    id: string;
    title: string;
    description: string | null;
    thumbnailUrl: string | null;
    status: string;
    duration: string;
    type: string;
    cohorts: {
        id: string;
        name: string;
        status: string;
        learnerCount: number;
    }[];
    modules: {
        id: string;
        title: string;
        contents: { id: string; audience: string }[];
    }[];
}

export default function MentorCoursesPage() {
    const [courses, setCourses] = useState<MentorCourse[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCourses();
    }, []);

    const fetchCourses = async () => {
        try {
            const res = await fetch("/api/mentor/courses");
            const data = await res.json();
            if (data.data) setCourses(data.data);
        } catch (error) {
            console.error("Failed to fetch courses", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-900 border-t-transparent dark:border-white" />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
                    Courses
                </h1>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    Teaching materials and course content for your cohorts
                </p>
            </div>

            {courses.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-white py-16 dark:border-stone-800 dark:bg-stone-900">
                    <BookOpen className="h-12 w-12 text-stone-300 dark:text-stone-600" />
                    <h3 className="mt-4 text-lg font-medium text-stone-600 dark:text-stone-400">
                        No courses assigned
                    </h3>
                    <p className="mt-1 text-sm text-stone-400">
                        You&apos;ll see courses here once you&apos;re assigned to a cohort
                    </p>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {courses.map((course) => {
                        const totalContents = course.modules.reduce(
                            (sum, m) => sum + m.contents.length,
                            0
                        );
                        const teachingCount = course.modules.reduce(
                            (sum, m) =>
                                sum +
                                m.contents.filter((c) => c.audience === "mentor").length,
                            0
                        );
                        const totalLearners = course.cohorts.reduce(
                            (sum, c) => sum + c.learnerCount,
                            0
                        );

                        return (
                            <Link
                                key={course.id}
                                href={`/mentor/courses/${course.id}`}
                                className="group overflow-hidden rounded-xl border border-stone-200 bg-white transition-all hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
                            >
                                {/* Thumbnail or gradient header */}
                                <div className="relative h-36 bg-gradient-to-br from-blue-500 to-purple-600 dark:from-blue-700 dark:to-purple-800">
                                    {course.thumbnailUrl && (
                                        <img
                                            src={course.thumbnailUrl}
                                            alt={course.title}
                                            className="h-full w-full object-cover"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                                    <div className="absolute bottom-3 left-3 right-3">
                                        <h3 className="text-lg font-semibold text-white line-clamp-2">
                                            {course.title}
                                        </h3>
                                    </div>
                                </div>

                                <div className="p-4">
                                    {/* Stats */}
                                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                                        <span className="flex items-center gap-1">
                                            <FolderOpen className="h-3.5 w-3.5" />
                                            {course.modules.length} modules
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <FileText className="h-3.5 w-3.5" />
                                            {totalContents} materials
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Users className="h-3.5 w-3.5" />
                                            {totalLearners} learners
                                        </span>
                                    </div>

                                    {/* Teaching badge */}
                                    {teachingCount > 0 && (
                                        <div className="mt-3 flex items-center gap-1.5 text-xs">
                                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                                🔒 {teachingCount} teaching material
                                                {teachingCount > 1 ? "s" : ""}
                                            </span>
                                        </div>
                                    )}

                                    {/* Cohorts */}
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {course.cohorts.map((cohort) => (
                                            <span
                                                key={cohort.id}
                                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${cohort.status === "active"
                                                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                                        : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                                                    }`}
                                            >
                                                {cohort.name}
                                            </span>
                                        ))}
                                    </div>

                                    <div className="mt-3 flex items-center justify-end text-xs text-blue-600 dark:text-blue-400">
                                        View Course
                                        <ChevronRight className="ml-0.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
