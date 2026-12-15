"use client";

import { useState, useEffect, useCallback, useRef, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  AlertCircle,
  CheckCircle,
  Mail,
  User as UserIcon,
  Send,
  Lock,
  Bot,
  UserCog,
} from "lucide-react";

const POLL_INTERVAL_MS = 3000;

interface ThreadMessage {
  id: string;
  role: "user" | "assistant" | "staff";
  content: string;
  senderId?: string | null;
  senderName?: string | null;
  createdAt: string;
}

interface ConversationDetail {
  id: string;
  title: string;
  status: "open" | "resolved";
  mode: "ai" | "human";
  assignedToId: string | null;
  assignedToName: string | null;
  needsAction: boolean;
  escalationReason: string | null;
  closedAt: string | null;
  closedBy: string | null;
  createdAt: string;
  updatedAt: string;
  learner: { id: string; name: string; email: string; role: string } | null;
  messages: ThreadMessage[];
}

interface CurrentUser {
  id: string;
  name: string | null;
  email: string | null;
}

export default function AdminLearnerQueryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [conv, setConv] = useState<ConversationDetail | null>(null);
  const [me, setMe] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(false);
  const [replyValue, setReplyValue] = useState("");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchConversation = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/ai/conversations/${id}`);
      if (res.ok) {
        const data = await res.json();
        setConv(data);
      } else if (res.status === 404) {
        router.replace("/admin/learner-queries");
      }
    } catch (err) {
      console.error("Failed to fetch conversation:", err);
    }
  }, [id, router]);

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/context");
      if (res.ok) {
        const data = await res.json();
        setMe({ id: data.userId, name: data.userName, email: null });
      }
    } catch {
      // optional
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchConversation(), fetchMe()]);
      setLoading(false);
    };
    init();
  }, [fetchConversation, fetchMe]);

  // Poll for new learner messages while the chat is open (not resolved).
  useEffect(() => {
    if (!conv || conv.status === "resolved") return;
    const interval = setInterval(() => {
      fetchConversation();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [conv?.status, fetchConversation]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conv?.messages.length]);

  const handleResolve = async () => {
    if (!conv || resolving) return;
    if (!confirm("Mark this conversation as resolved?")) return;
    setResolving(true);
    try {
      const res = await fetch(`/api/admin/ai/conversations/${id}/resolve`, {
        method: "POST",
      });
      if (res.ok) {
        await fetchConversation();
      }
    } finally {
      setResolving(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyValue.trim() || sending) return;
    setReplyError(null);
    setSending(true);
    try {
      const res = await fetch(`/api/admin/ai/conversations/${id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyValue.trim() }),
      });
      if (res.ok) {
        setReplyValue("");
        await fetchConversation();
      } else {
        const body = await res.json().catch(() => ({}));
        setReplyError(body.error || "Failed to send reply.");
      }
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
      </div>
    );
  }

  if (!conv) {
    return <p className="text-stone-500">Conversation not found.</p>;
  }

  const isResolved = conv.status === "resolved";
  const isClaimedByOther =
    conv.assignedToId !== null && me !== null && conv.assignedToId !== me.id;
  const isClaimedByMe =
    conv.assignedToId !== null && me !== null && conv.assignedToId === me.id;
  const canReply = !isResolved && !isClaimedByOther;

  return (
    <div className="space-y-5">
      <Link
        href="/admin/learner-queries"
        className="inline-flex items-center gap-1 text-sm text-stone-500 transition-colors hover:text-stone-700 dark:hover:text-stone-300"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to all queries
      </Link>

      <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-950">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                {conv.title}
              </h1>
              {conv.needsAction && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                  <AlertCircle className="h-3 w-3" />
                  Action required
                </span>
              )}
              {conv.mode === "human" && conv.assignedToName && !isResolved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                  <UserCog className="h-3 w-3" />
                  Handling: {conv.assignedToName}
                </span>
              )}
              {isResolved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                  <CheckCircle className="h-3 w-3" />
                  Resolved by {conv.closedBy ?? "—"}
                </span>
              )}
            </div>
            {conv.escalationReason && (
              <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
                <strong>Escalation reason:</strong> {conv.escalationReason}
              </p>
            )}
            {conv.learner && (
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-stone-600 dark:text-stone-400">
                <span className="flex items-center gap-1">
                  <UserIcon className="h-4 w-4" />
                  {conv.learner.name}
                </span>
                <a
                  href={`mailto:${conv.learner.email}`}
                  className="flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Mail className="h-4 w-4" />
                  {conv.learner.email}
                </a>
              </div>
            )}
          </div>

          {!isResolved && (
            <button
              onClick={handleResolve}
              disabled={resolving}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
            >
              <CheckCircle className="h-4 w-4" />
              {resolving ? "Resolving..." : "Mark Resolved"}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-900">
        {conv.messages.length === 0 ? (
          <p className="text-center text-sm text-stone-500">No messages yet.</p>
        ) : (
          <div className="space-y-3">
            {conv.messages.map((m) => {
              const isLearner = m.role === "user";
              const isStaff = m.role === "staff";
              const align = isLearner ? "justify-start" : "justify-end";
              const bubbleClass = isLearner
                ? "bg-white text-stone-800 dark:bg-stone-800 dark:text-stone-100"
                : isStaff
                ? "bg-blue-600 text-white"
                : "bg-stone-200 text-stone-800 dark:bg-stone-700 dark:text-stone-100";
              const label = isLearner
                ? "Learner"
                : isStaff
                ? m.senderName || "Staff"
                : "AI Bot";
              const Icon = isLearner ? UserIcon : isStaff ? UserCog : Bot;
              return (
                <div key={m.id} className={`flex ${align}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${bubbleClass}`}>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <p
                      className={`mt-1 flex items-center gap-1 text-[11px] ${
                        isStaff ? "text-blue-100" : "text-stone-400"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {label} ·{" "}
                      {new Date(m.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Reply box / lock notice */}
      {!isResolved && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-950">
          {isClaimedByOther ? (
            <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
              <Lock className="h-4 w-4" />
              <span>
                <strong>{conv.assignedToName}</strong> is handling this conversation. Only they can reply.
              </span>
            </div>
          ) : (
            <form onSubmit={handleReply}>
              {!isClaimedByMe && conv.mode !== "human" && (
                <p className="mb-2 text-xs text-stone-500">
                  Replying here will take over this conversation — the bot will stop responding and you'll be assigned to it.
                </p>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  value={replyValue}
                  onChange={(e) => setReplyValue(e.target.value)}
                  placeholder="Type your reply to the learner..."
                  rows={3}
                  className="flex-1 resize-none rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
                <button
                  type="submit"
                  disabled={!replyValue.trim() || sending}
                  className="flex h-10 items-center gap-1 rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                >
                  <Send className="h-4 w-4" />
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
              {replyError && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">{replyError}</p>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
