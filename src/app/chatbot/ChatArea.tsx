"use client";

import React, { useEffect, useRef, useState } from "react";
import ChatMessage from "./ChatMessage";
import MessageInput from "./MessageInput";
import { ChatApiResponse, chatWithUser } from "./apis/chatWithUser";
import {
  getSessionHistory,
  SessionHistoryResponse,
} from "./apis/getSessionHistory";
import { gsap } from "gsap";
import { toast } from "@/components/reui/sonner";
import { CookieManager } from "@/lib/cookieManager";

export interface MessageType {
  id: number;
  sender: "user" | "bot";
  text: string;
  time: string;
  isTyping?: boolean;
}

type ChatAreaProps = {
  sessionId: string;
  model: "llama" | "gpt" | "gemma";
};

const formatMessageTime = (value?: string) =>
  new Date(value ?? Date.now()).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

const toDisplayText = (value: unknown) => {
  if (typeof value === "string") {
    return value;
  }

  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const mapApiHistoryToMessages = (
  history: NonNullable<ChatApiResponse["history"]>,
) =>
  history.map((item, index) => ({
    id: Date.now() + index,
    sender: item.role === "assistant" ? "bot" : "user",
    text: toDisplayText(item.content),
    time: formatMessageTime(),
  })) as MessageType[];

const mapSessionHistoryToMessages = (
  history: SessionHistoryResponse["history"],
) =>
  history.map((item, index) => ({
    id: Date.now() + index,
    sender: item.role === "assistant" ? "bot" : "user",
    text: toDisplayText(item.content),
    time: formatMessageTime(item.ts),
  })) as MessageType[];

const ChatArea = ({ sessionId, model }: ChatAreaProps) => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  useEffect(() => {
    const pendingPrompt = sessionStorage.getItem("pending_chat_prompt");
    if (pendingPrompt) {
      sessionStorage.removeItem("pending_chat_prompt");
      setInput(pendingPrompt);
    }
  }, []);

  useEffect(() => {
    if (!sessionId) {
      setMessages([]);
      return;
    }

    const fetchSessionHistory = async () => {
      try {
        const response = await getSessionHistory();
        setMessages(mapSessionHistoryToMessages(response.history));
      } catch (error) {
        console.error("Session history API error:", error);
        setMessages([]);
      }
    };

    fetchSessionHistory();
  }, [sessionId]);

  useEffect(() => {
    if (messages.length > 0) {
      const ctx = gsap.context(() => {
        const bubbles = chatContainerRef.current?.querySelectorAll(".chat-bubble-container");
        if (bubbles && bubbles.length > 0) {
          gsap.fromTo(bubbles,
            { opacity: 0, y: 15 },
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              stagger: 0.04,
              ease: "power2.out",
              clearProps: "all"
            }
          );
        }
      }, chatContainerRef);

      return () => ctx.revert();
    }
  }, [sessionId, messages.length === 0]);

  const sendMessage = async (selectedId?: string) => {
    const trimmedInput = input.trim();

    if (!trimmedInput) return;

    const primaryRole = String(
      CookieManager("get", "primary_role") || CookieManager("get", "role") || ""
    ).toLowerCase();
    const isAllowedToUseReport = primaryRole.includes("founder") || primaryRole.includes("manager");

    if (/(?:^|\s)\/report/i.test(trimmedInput) && !isAllowedToUseReport) {
      toast.error("Only higher officials are allowed to use this command");
      return;
    }

    const typingMessageId = Date.now() + 1;

    const newMessage: MessageType = {
      id: Date.now(),
      sender: "user",
      text: trimmedInput,
      time: formatMessageTime(),
    };

    setMessages((prev) => [
      ...prev,
      newMessage,
      {
        id: typingMessageId,
        sender: "bot",
        text: "",
        time: "",
        isTyping: true,
      },
    ]);
    setInput("");

    try {
      console.log(`[ChatArea] Sending message: "${trimmedInput}" (selectedId: ${selectedId || "none"}, model: ${model})`);
      const response = await chatWithUser(trimmedInput, sessionId, model, selectedId);
      console.log("[ChatArea] Received Chat Response Payload:", response);

      if (response.history?.length) {
        console.log("[ChatArea] Updating messages from response history:", response.history);
        setMessages(mapApiHistoryToMessages(response.history));
        return;
      }

      const replyText = toDisplayText(response.response).trim();
      if (replyText) {
        console.log("[ChatArea] Bot Reply Text:", replyText);
        setMessages((prev) => [
          ...prev.filter((message) => message.id !== typingMessageId),
          {
            id: Date.now() + 2,
            sender: "bot",
            text: replyText,
            time: formatMessageTime(),
          },
        ]);
      }
    } catch (error) {
      console.error("[ChatArea] Chat API error:", error);
      setMessages((prev) => prev.filter((message) => message.id !== typingMessageId));
    }
  };

  return (
    <main className="flex h-full min-h-[55vh] flex-1 flex-col overflow-hidden bg-transparent p-3 sm:p-4">

      {/* MESSAGES AREA (FIXED SCROLL) */}
      <div 
        ref={chatContainerRef}
        className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1 sm:space-y-6 sm:pr-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {messages.map((message) => (
          <div key={message.id} className="chat-bubble-container">
            <ChatMessage message={message} />
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT AREA (FIXED - NO OVERLAP) */}
      <div className="shrink-0 border-t border-white/[0.08] bg-transparent">
        <MessageInput
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
        />
      </div>

    </main>
  );
};

export default ChatArea;
