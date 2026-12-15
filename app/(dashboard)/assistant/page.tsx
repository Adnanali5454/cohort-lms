"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { AIAssistant } from "@/app/components/assistant";
import type { Conversation, Message } from "@/app/components/assistant";

interface ConversationSummary {
  id: string;
  title: string;
  preview: string;
  status?: "open" | "resolved";
  needsAction?: boolean;
  closedAt?: string | null;
  createdAt: string;
  messageCount: number;
}

interface SuggestedQuestion {
  id: string;
  text: string;
  category: "progress" | "content" | "schedule" | "assignments" | "general";
}

interface UserContext {
  userName: string;
  role: string;
  organizationName?: string;
  courseName?: string;
  cohortName?: string;
  currentModule?: string;
  progress?: number;
  pendingAssignments?: number;
  upcomingSession?: string;
}

export default function AssistantPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [activeStatus, setActiveStatus] = useState<"open" | "resolved">("open");
  const [activeMode, setActiveMode] = useState<"ai" | "human">("ai");
  const [assignedStaffName, setAssignedStaffName] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [suggestedQuestions, setSuggestedQuestions] = useState<SuggestedQuestion[]>([]);
  const [userContext, setUserContext] = useState<UserContext>({
    userName: "",
    role: "learner",
    courseName: "Loading...",
    cohortName: "",
    currentModule: "",
    progress: 0,
  });
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  // While a send is in flight, pause polling so we don't race the POST response.
  const sendInFlightRef = useRef(false);

  const fetchContext = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/context");
      if (res.ok) {
        const data = await res.json();
        setUserContext(data);
      }
    } catch (error) {
      console.error("Failed to fetch context:", error);
    }
  }, []);

  const fetchConversations = useCallback(async (): Promise<ConversationSummary[]> => {
    try {
      const res = await fetch("/api/ai/conversations?limit=50");
      if (res.ok) {
        const data = await res.json();
        const list: ConversationSummary[] = data.data || [];
        setConversations(list);
        return list;
      }
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
    return [];
  }, []);

  const fetchSuggestedQuestions = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/suggested-questions");
      if (res.ok) {
        const data = await res.json();
        setSuggestedQuestions(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Failed to fetch suggested questions:", error);
    }
  }, []);

  const fetchMessages = useCallback(async (conversationId: string) => {
    try {
      const res = await fetch(`/api/ai/conversations/${conversationId}`);
      if (res.ok) {
        const conv = await res.json();
        setActiveConversation({
          id: conv.id,
          title: conv.title,
          status: conv.status,
          createdAt: conv.createdAt,
        });
        setActiveStatus(conv.status === "resolved" ? "resolved" : "open");
        setActiveMode(conv.mode === "human" ? "human" : "ai");
        setAssignedStaffName(conv.assignedToName || null);

        const serverMessages: Message[] = (conv.messages || []).map(
          (msg: {
            id: string;
            role: string;
            content: string;
            senderName?: string | null;
            createdAt: string;
          }) => ({
            id: msg.id,
            conversationId: conv.id,
            role: msg.role as "user" | "assistant" | "staff",
            content: msg.content,
            senderName: msg.senderName ?? null,
            createdAt: msg.createdAt,
          })
        );

        // Preserve any optimistic temp messages (ids starting with "temp-")
        // that aren't yet reflected on the server. Dedupe by id otherwise.
        setMessages((prev) => {
          const serverIds = new Set(serverMessages.map((m) => m.id));
          const localTemps = prev.filter(
            (m) => m.id.startsWith("temp-") && !serverIds.has(m.id)
          );
          return [...serverMessages, ...localTemps];
        });
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    }
  }, []);

  // Poll the active conversation while it's open — picks up staff replies
  // and any mode/status changes. Slows down to 3s when in human mode (where
  // new messages can only come from a human), 5s otherwise. Polling is
  // skipped while a send is in flight so we don't race the POST response
  // and end up with the user message rendered twice.
  useEffect(() => {
    if (!activeConversation || activeStatus === "resolved") return;
    const intervalMs = activeMode === "human" ? 3000 : 5000;
    const interval = setInterval(() => {
      if (sendInFlightRef.current) return;
      fetchMessages(activeConversation.id);
    }, intervalMs);
    return () => clearInterval(interval);
  }, [activeConversation, activeStatus, activeMode, fetchMessages]);

  // Initial load — auto-select the open conversation if one exists.
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const [list] = await Promise.all([
        fetchConversations(),
        fetchContext(),
        fetchSuggestedQuestions(),
      ]);
      const openOne = list.find((c) => c.status === "open");
      if (openOne) {
        await fetchMessages(openOne.id);
      }
      setIsLoading(false);
    };
    loadData();
  }, [fetchConversations, fetchContext, fetchSuggestedQuestions, fetchMessages]);

  const hasOpenConversation = conversations.some((c) => c.status === "open");
  const isResolved = activeStatus === "resolved";

  const handleNewConversation = async () => {
    // POST will return the existing open one if there is one (server-side guard).
    try {
      const res = await fetch("/api/ai/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const conv = await res.json();
        setActiveConversation({
          id: conv.id,
          title: conv.title || "New Conversation",
          status: conv.status || "open",
          createdAt: conv.createdAt,
        });
        setActiveStatus("open");
        setActiveMode("ai");
        setAssignedStaffName(null);
        if (conv.reused) {
          await fetchMessages(conv.id);
        } else {
          setMessages([]);
        }
        await fetchConversations();
      }
    } catch (error) {
      console.error("Failed to create conversation:", error);
    }
  };

  const handleSelectConversation = async (conversationId: string) => {
    await fetchMessages(conversationId);
  };

  const handleDeleteConversation = async (conversationId: string) => {
    try {
      const res = await fetch(`/api/ai/conversations/${conversationId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        if (activeConversation?.id === conversationId) {
          setActiveConversation(null);
          setMessages([]);
          setActiveStatus("open");
          setActiveMode("ai");
          setAssignedStaffName(null);
        }
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    }
  };

  const handleCloseConversation = async () => {
    if (!activeConversation) return;
    if (!confirm("Close this chat? You can start a fresh one anytime.")) return;
    try {
      const res = await fetch(`/api/ai/conversations/${activeConversation.id}/close`, {
        method: "POST",
      });
      if (res.ok) {
        setActiveStatus("resolved");
        await fetchConversations();
      }
    } catch (error) {
      console.error("Failed to close conversation:", error);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (isResolved) return;

    let currentConversationId = activeConversation?.id;

    if (!currentConversationId) {
      try {
        const res = await fetch("/api/ai/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const conv = await res.json();
          currentConversationId = conv.id;
          setActiveConversation({
            id: conv.id,
            title: conv.title || "New Conversation",
            status: conv.status || "open",
            createdAt: conv.createdAt,
          });
          setActiveStatus("open");
        }
      } catch (error) {
        console.error("Failed to create conversation:", error);
        return;
      }
    }

    if (!currentConversationId) return;

    const tempUserMsgId = `temp-${Date.now()}`;
    const userMessage: Message = {
      id: tempUserMsgId,
      conversationId: currentConversationId,
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);
    sendInFlightRef.current = true;

    try {
      const res = await fetch(
        `/api/ai/conversations/${currentConversationId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        }
      );

      if (res.ok) {
        const reply = await res.json();

        // Dedupe by id when appending — the poll may have already pulled in
        // the real userMessage (and even the assistantMessage) before this
        // response landed. We never want the same id rendered twice.
        setMessages((prev) => {
          const withoutTemp = prev.filter((m) => m.id !== tempUserMsgId);
          const existingIds = new Set(withoutTemp.map((m) => m.id));
          const toAppend: Message[] = [];

          if (!existingIds.has(reply.userMessage.id)) {
            toAppend.push({
              id: reply.userMessage.id,
              conversationId: currentConversationId!,
              role: "user",
              content: reply.userMessage.content,
              createdAt: reply.userMessage.createdAt,
            });
          }
          // Human mode: no AI auto-reply — staff replies async (polling picks it up).
          if (reply.assistantMessage && !existingIds.has(reply.assistantMessage.id)) {
            toAppend.push({
              id: reply.assistantMessage.id,
              conversationId: currentConversationId!,
              role: "assistant",
              content: reply.assistantMessage.content,
              createdAt: reply.assistantMessage.createdAt,
            });
          }
          return [...withoutTemp, ...toAppend];
        });

        fetchConversations();
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
    } finally {
      setIsTyping(false);
      sendInFlightRef.current = false;
    }
  };

  const handleSelectSuggestedQuestion = (questionId: string) => {
    const question = suggestedQuestions.find((q) => q.id === questionId);
    if (question) {
      handleSendMessage(question.text);
    }
  };

  const displayContext = {
    courseName: userContext.courseName || "No active course",
    cohortName: userContext.cohortName || "",
    currentModule: userContext.currentModule || "N/A",
    progress: userContext.progress || 0,
    pendingAssignments: userContext.pendingAssignments || 0,
    upcomingSession: userContext.upcomingSession || null,
  };

  if (isLoading) {
    return (
      <div className="-m-6 flex h-[calc(100%+3rem)] items-center justify-center bg-stone-50 dark:bg-stone-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-neutral-300 border-t-neutral-900 dark:border-neutral-700 dark:border-t-neutral-100" />
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Loading AI Assistant...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="-m-6 h-[calc(100%+3rem)] min-h-0">
      <AIAssistant
        currentUser={{
          id: "current",
          name: userContext.userName,
          email: "",
          role: userContext.role as "learner" | "mentor" | "admin" | "super_admin",
        }}
        context={displayContext}
        conversations={conversations}
        activeConversation={activeConversation}
        messages={messages}
        suggestedQuestions={suggestedQuestions}
        isTyping={isTyping}
        isResolved={isResolved}
        hasOpenConversation={hasOpenConversation}
        isHumanMode={activeMode === "human"}
        assignedStaffName={assignedStaffName}
        onSendMessage={handleSendMessage}
        onSelectSuggestedQuestion={handleSelectSuggestedQuestion}
        onNewConversation={handleNewConversation}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onCloseConversation={handleCloseConversation}
      />
    </div>
  );
}
