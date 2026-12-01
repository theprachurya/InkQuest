"use client";

import { useState, useRef, useEffect } from "react";
import { useParams } from "next/navigation";
import { SpeechBubble } from "@/components/comic/SpeechBubble";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: string[];
};

export default function QaPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const params = useParams();
  const questId = params.id as string;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    let ignore = false;
    async function loadHistory() {
      try {
        const res = await fetch(`/api/qa?notebookId=${encodeURIComponent(questId)}`);
        if (res.ok && !ignore) {
          const data = (await res.json()) as { messages?: Message[] };
          if (Array.isArray(data.messages)) {
            setMessages(data.messages);
          }
        }
      } catch (err) {
        console.error("Failed to load QA history:", err);
      }
    }
    void loadHistory();
    return () => {
      ignore = true;
    };
  }, [questId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isGenerating) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputValue,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsGenerating(true);

    try {
      const res = await fetch("/api/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notebookId: questId,
          message: userMessage.content,
          useWebSearch,
        }),
      });

      if (!res.ok) throw new Error("Failed to fetch response");

      const data = await res.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply || data.answer || "No response received.",
        citations: data.citations,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Oops! An error occurred while generating a response. Please verify your connection or API key and try again.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="h-full border-4 border-black-border bg-surface brutal-shadow flex flex-col overflow-hidden relative">
      {messages.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          <span className="material-symbols-outlined text-6xl text-on-surface-variant opacity-50 mb-4">
            forum
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface-variant opacity-50 uppercase">
            AI Study Mentor
          </h2>
          <p className="font-body-lg text-on-surface-variant opacity-70 mt-2 max-w-md">
            Ask any question about your subjects, topics, problem sets, or study schedule!
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[85%] ${msg.role === "user" ? "order-2" : "order-1"}`}>
                <SpeechBubble
                  tailPosition={msg.role === "user" ? "bottom-right" : "bottom-left"}
                  color={msg.role === "user" ? "var(--bam)" : "var(--paper)"}
                >
                  <div
                    className={`font-body-md whitespace-pre-wrap ${
                      msg.role === "user" ? "text-white font-bold" : "text-ink font-bold"
                    }`}
                  >
                    {msg.content}
                  </div>
                </SpeechBubble>
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2 px-2">
                    <span className="font-label-mono text-xs uppercase font-bold text-on-surface-variant self-center">
                      Sources:
                    </span>
                    {msg.citations.map((cite, idx) => (
                      <span
                        key={idx}
                        className="bg-zap text-ink border-2 border-ink px-2 py-0.5 text-xs font-label-mono font-bold -skew-x-2 shadow-[2px_2px_0px_0px_#141414]"
                      >
                        {cite}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isGenerating && (
            <div className="flex justify-start">
              <SpeechBubble tailPosition="bottom-left" color="var(--paper)">
                <div className="font-label-mono font-bold animate-pulse text-pow">
                  GENERATING RESPONSE...
                </div>
              </SpeechBubble>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 border-t-4 border-black-border bg-surface-container-low shrink-0 flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useWebSearch}
              onChange={(e) => setUseWebSearch(e.target.checked)}
              className="w-4 h-4 accent-pow cursor-pointer"
            />
            <span className="font-label-mono text-xs uppercase font-bold text-on-surface">
              Augment with Web Search
            </span>
          </label>
          <span className="font-label-mono text-xs text-on-surface-variant">
            Shift + Enter for new line
          </span>
        </div>

        <form onSubmit={handleSendMessage} className="flex gap-4">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask your AI mentor a question about your study plan or notes... (Cmd+Enter)"
            disabled={isGenerating}
            className="flex-1 border-4 border-black-border p-3 font-body-md text-lg outline-none focus:ring-4 ring-pow disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isGenerating || !inputValue.trim()}
            className="bg-pow text-white px-6 border-4 border-black-border brutal-shadow sticker-hover transition-transform font-headline-md uppercase -skew-x-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
              send
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
