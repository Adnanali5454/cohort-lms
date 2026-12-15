"use client";

import { useState, useEffect } from "react";
import { ContentViewer } from "@/app/components/learner/ContentViewer";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    ArrowLeft,
    BookOpen,
    FolderOpen,
    FileText,
    Video,
    Image,
    Headphones,
    Presentation,
    ExternalLink,
    Link2,
    ChevronDown,
    ChevronRight,
    Lock,
    Users,
    Download,
    Eye,
    Play,
} from "lucide-react";

// ============================================
// Types
// ============================================

interface ContentItem {
    id: string;
    title: string;
    type: string;
    url: string | null;
    duration: string | null;
    fileSize: number | null;
    mimeType: string | null;
    audience: string;
    isDownloadable: boolean;
    canDownload: boolean;
}

interface ModuleData {
    id: string;
    title: string;
    description: string | null;
    order: number;
    duration: string | null;
    contents: ContentItem[];
}

interface CourseData {
    id: string;
    title: string;
    description: string | null;
    thumbnailUrl: string | null;
    type: string;
    duration: string;
    status: string;
    cohorts: {
        id: string;
        name: string;
        status: string;
        learnerCount: number;
    }[];
    modules: ModuleData[];
}

// ============================================
// Material config
// ============================================

const MATERIAL_ICONS: Record<string, any> = {
    video: Video,
    audio: Headphones,
    pdf: FileText,
    image: Image,
    doc: FileText,
    slide: Presentation,
    youtube: Play,
    link: Link2,
};

const MATERIAL_COLORS: Record<string, string> = {
    video: "text-blue-600 bg-blue-100 dark:bg-blue-900/30",
    audio: "text-purple-600 bg-purple-100 dark:bg-purple-900/30",
    pdf: "text-red-600 bg-red-100 dark:bg-red-900/30",
    image: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30",
    doc: "text-sky-600 bg-sky-100 dark:bg-sky-900/30",
    slide: "text-orange-600 bg-orange-100 dark:bg-orange-900/30",
    youtube: "text-red-600 bg-red-100 dark:bg-red-900/30",
    link: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30",
};

function formatFileSize(bytes: number | null) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ============================================
// Component
// ============================================

export default function MentorCourseDetailPage() {
    const router = useRouter();
    const params = useParams();
    const [course, setCourse] = useState<CourseData | null>(null);
    const [loading, setLoading] = useState(true);
    const [expandedModules, setExpandedModules] = useState<Set<string>>(
        new Set()
    );
    const [viewingContent, setViewingContent] = useState<ContentItem | null>(null);

    useEffect(() => {
        if (params.id) fetchCourse();
    }, [params.id]);

    const fetchCourse = async () => {
        try {
            const res = await fetch(`/api/mentor/courses/${params.id}`);
            if (!res.ok) {
                setLoading(false);
                return;
            }
            const data = await res.json();
            if (data.data) {
                setCourse(data.data);
                // Auto-expand first module
                if (data.data.modules.length > 0) {
                    setExpandedModules(new Set([data.data.modules[0].id]));
                }
            }
        } catch {
            console.error("Failed to fetch course");
        } finally {
            setLoading(false);
        }
    };

    const toggleModule = (moduleId: string) => {
        setExpandedModules((prev) => {
            const next = new Set(prev);
            if (next.has(moduleId)) next.delete(moduleId);
            else next.add(moduleId);
            return next;
        });
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-900 border-t-transparent dark:border-white" />
            </div>
        );
    }

    if (!course) {
        return (
            <div className="mx-auto max-w-4xl px-4 py-8 text-center">
                <p className="text-stone-500">Course not found or access denied.</p>
                <Link
                    href="/mentor/courses"
                    className="mt-4 inline-flex items-center text-sm text-blue-600 hover:text-blue-700"
                >
                    <ArrowLeft className="mr-1 h-4 w-4" /> Back to courses
                </Link>
            </div>
        );
    }

    const totalContents = course.modules.reduce(
        (sum, m) => sum + m.contents.length,
        0
    );
    const teachingCount = course.modules.reduce(
        (sum, m) =>
            sum + m.contents.filter((c) => c.audience === "mentor").length,
        0
    );
    const totalLearners = course.cohorts.reduce(
        (sum, c) => sum + c.learnerCount,
        0
    );

    return (
        <div className="mx-auto max-w-5xl px-4 py-8">
            {/* Header */}
            <div className="mb-6 flex items-center gap-3">
                <button
                    onClick={() => router.push("/mentor/courses")}
                    className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
                        {course.title}
                    </h1>
                    {course.description && (
                        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400 line-clamp-2">
                            {course.description}
                        </p>
                    )}
                </div>
            </div>

            {/* Stats bar */}
            <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-stone-200 bg-white px-5 py-3 dark:border-stone-800 dark:bg-stone-900">
                <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
                    <FolderOpen className="h-4 w-4" />
                    <span className="font-medium">{course.modules.length}</span> modules
                </div>
                <div className="h-4 w-px bg-stone-200 dark:bg-stone-700" />
                <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
                    <FileText className="h-4 w-4" />
                    <span className="font-medium">{totalContents}</span> materials
                </div>
                {teachingCount > 0 && (
                    <>
                        <div className="h-4 w-px bg-stone-200 dark:bg-stone-700" />
                        <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                            <Lock className="h-4 w-4" />
                            <span className="font-medium">{teachingCount}</span> teaching
                            only
                        </div>
                    </>
                )}
                <div className="h-4 w-px bg-stone-200 dark:bg-stone-700" />
                <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
                    <Users className="h-4 w-4" />
                    <span className="font-medium">{totalLearners}</span> learners
                </div>
                <div className="ml-auto flex flex-wrap gap-1.5">
                    {course.cohorts.map((c) => (
                        <span
                            key={c.id}
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${c.status === "active"
                                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                    : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                                }`}
                        >
                            {c.name}
                        </span>
                    ))}
                </div>
            </div>

            {/* Modules list */}
            <div className="space-y-3">
                {course.modules.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-white py-16 dark:border-stone-800 dark:bg-stone-900">
                        <BookOpen className="h-10 w-10 text-stone-300 dark:text-stone-600" />
                        <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">
                            No modules in this course yet
                        </p>
                    </div>
                ) : (
                    course.modules.map((mod, idx) => {
                        const isExpanded = expandedModules.has(mod.id);
                        const modTeachingCount = mod.contents.filter(
                            (c) => c.audience === "mentor"
                        ).length;

                        return (
                            <div
                                key={mod.id}
                                className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
                            >
                                {/* Module header */}
                                <button
                                    onClick={() => toggleModule(mod.id)}
                                    className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-stone-50 dark:hover:bg-stone-800/50"
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-sm font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                                        {String(idx + 1).padStart(2, "0")}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-semibold text-stone-800 dark:text-stone-200 truncate">
                                            {mod.title}
                                        </h3>
                                        <div className="mt-0.5 flex items-center gap-3 text-xs text-stone-400">
                                            <span>{mod.contents.length} materials</span>
                                            {mod.duration && <span>· {mod.duration}</span>}
                                            {modTeachingCount > 0 && (
                                                <span className="text-amber-500">
                                                    · {modTeachingCount} teaching
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    {isExpanded ? (
                                        <ChevronDown className="h-5 w-5 shrink-0 text-stone-400" />
                                    ) : (
                                        <ChevronRight className="h-5 w-5 shrink-0 text-stone-400" />
                                    )}
                                </button>

                                {/* Expanded content */}
                                {isExpanded && (
                                    <div className="border-t border-stone-100 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-900/50">
                                        {mod.contents.length === 0 ? (
                                            <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-stone-400">
                                                <BookOpen className="h-4 w-4" />
                                                No materials in this module
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-stone-100 dark:divide-stone-800">
                                                {mod.contents.map((content, ci) => {
                                                    const Icon =
                                                        MATERIAL_ICONS[content.type] || FileText;
                                                    const color =
                                                        MATERIAL_COLORS[content.type] ||
                                                        "text-stone-600 bg-stone-100";
                                                    const isTeaching =
                                                        content.audience === "mentor";

                                                    return (
                                                        <div
                                                            key={content.id}
                                                            className="group flex items-center justify-between px-5 py-3 hover:bg-stone-100/50 dark:hover:bg-stone-800/50"
                                                        >
                                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                <span className="text-xs text-stone-400 w-5 text-right shrink-0">
                                                                    {String(ci + 1).padStart(2, "0")}
                                                                </span>
                                                                <div
                                                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${color}`}
                                                                >
                                                                    <Icon className="h-4 w-4" />
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="text-sm font-medium text-stone-800 dark:text-stone-200 truncate">
                                                                        {content.title}
                                                                    </p>
                                                                    <div className="flex items-center gap-2 text-[11px] text-stone-400">
                                                                        <span className="capitalize">
                                                                            {content.type}
                                                                        </span>
                                                                        {isTeaching && (
                                                                            <>
                                                                                <span>·</span>
                                                                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                                                                    <Lock className="h-2.5 w-2.5" />
                                                                                    Teaching Material
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                        {content.audience === "learner" && (
                                                                            <>
                                                                                <span>·</span>
                                                                                <span className="inline-flex items-center rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                                                                    Study Material
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                        {content.duration && (
                                                                            <>
                                                                                <span>·</span>
                                                                                <span>{content.duration}</span>
                                                                            </>
                                                                        )}
                                                                        {content.fileSize && (
                                                                            <>
                                                                                <span>·</span>
                                                                                <span>
                                                                                    {formatFileSize(content.fileSize)}
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Actions */}
                                                            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                {content.url && (
                                                                    <button
                                                                        onClick={() => setViewingContent(content)}
                                                                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-700"
                                                                        title="View"
                                                                    >
                                                                        <Eye className="h-4 w-4" />
                                                                    </button>
                                                                )}
                                                                {content.url && content.canDownload && (
                                                                    <a
                                                                        href={content.url}
                                                                        download
                                                                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-700"
                                                                        title="Download"
                                                                    >
                                                                        <Download className="h-4 w-4" />
                                                                    </a>
                                                                )}
                                                                {content.url &&
                                                                    !content.canDownload && (
                                                                        <span
                                                                            className="rounded-lg p-1.5 text-stone-300 dark:text-stone-600 cursor-not-allowed"
                                                                            title="Download not allowed"
                                                                        >
                                                                            <Lock className="h-4 w-4" />
                                                                        </span>
                                                                    )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Content Viewer Modal */}
            {viewingContent?.url && (
                <ContentViewer
                    content={{
                        id: viewingContent.id,
                        title: viewingContent.title,
                        type: viewingContent.type as "video" | "pdf" | "link" | "image",
                        url: viewingContent.url,
                    }}
                    onClose={() => setViewingContent(null)}
                    canDownload={false}
                />
            )}
        </div>
    );
}
