import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Loader2, ChevronDown, Square, Settings2 } from "lucide-react";
import { AIModeTabs } from "@/components/ui/AIModeTabs";
import { MarkdownBlock } from "@/components/ui/MarkdownBlock";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import {
  streamWithAI,
  buildMessages,
  getStoredMode,
  isAIReady,
  aiNotReadyReason,
  currentProviderLabel,
  type ChatMessage,
  type AIMode,
} from "@/lib/aiProvider";
import { useAIProvider } from "@/hooks/useAIProvider";

interface Props {
  open: boolean;
  onClose: () => void;
}

const HISTORY_KEY = "joy-ai-chat-history";

const STARTERS = [
  "Explain the Sabbath",
  "What happens when we die?",
  "How can I know I'm saved?",
];

function loadHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function GlobalAIChat({ open, onClose }: Props) {
  const bibleBookmark = useAppStore((s) => s.bibleBookmark);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<AIMode>(getStoredMode);
  // Live: re-renders when the provider or saved key changes in settings.
  const { hasKey } = useAIProvider();
  const navigate = useNavigate();
  const openSettings = () => {
    onClose();
    navigate("/more#ai-provider");
  };
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Persist history across sessions (chat is no longer wiped on close).
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages));
    } catch {
      /* storage full / unavailable — non-fatal */
    }
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (open && hasKey) inputRef.current?.focus();
  }, [open, hasKey]);

  const clearChat = () => {
    setMessages([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      /* non-fatal */
    }
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;
    if (!isAIReady()) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const history = messages;
    const withUser = [...history, userMsg];
    // Add an empty assistant message we stream into.
    setMessages([...withUser, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const apiMessages = buildMessages({
      task: "chat",
      mode,
      translation: bibleBookmark?.translation,
      history,
      userText: text,
    });

    let acc = "";
    try {
      await streamWithAI(
        mode,
        apiMessages,
        (chunk) => {
          acc += chunk;
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = { role: "assistant", content: acc };
            return next;
          });
        },
        controller.signal,
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        if (!acc) {
          setMessages((prev) => prev.slice(0, -1));
        }
      } else {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content:
              err instanceof Error
                ? err.message
                : "Couldn't reach the study assistant. Please check your connection and try again.",
          };
          return next;
        });
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleSend = () => send(input);
  const handleStop = () => abortRef.current?.abort();

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] flex flex-col">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div
        className={cn(
          "relative z-10 mt-auto w-full max-w-lg mx-auto",
          "flex flex-col max-h-[85dvh]",
          "rounded-t-2xl pb-[env(safe-area-inset-bottom,0px)] animate-slide-up",
          "bg-elevated",
        )}
      >
        {/* Header */}
        <div className="border-b border-theme px-5 pt-3 pb-3">
          <div className="flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-sm font-semibold">Ask AI</span>
              <button
                onClick={openSettings}
                className="flex min-h-11 min-w-0 items-center gap-1 rounded-lg px-1.5 text-xs font-semibold text-muted active:opacity-70"
                aria-label={`AI provider: ${currentProviderLabel()}. Change in settings`}
                title="Change AI provider"
              >
                <span className="truncate">{currentProviderLabel()}</span>
                <Settings2 size={12} className="shrink-0" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={clearChat}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-muted active:opacity-70"
                >
                  Clear
                </button>
              )}
              <button onClick={onClose} className="rounded-full p-2 active:opacity-70" aria-label="Close">
                <ChevronDown size={18} className="text-muted" />
              </button>
            </div>
          </div>
          <AIModeTabs mode={mode} onChange={setMode} />
        </div>

        {!hasKey ? (
          <div className="flex-1 overflow-y-auto px-4 py-6 text-center">
            <p className="mx-auto max-w-[300px] text-[13px] leading-relaxed text-muted">
              {aiNotReadyReason() ?? "Choose an AI provider to start asking questions."}
            </p>
            <button onClick={openSettings} className="btn-primary mt-4 min-h-11">
              <Settings2 size={16} /> Open AI settings
            </button>
            <p className="mx-auto mt-3 max-w-[280px] text-[11px] text-muted">
              Gemini has a free tier. Your key stays on this device.
            </p>
          </div>
        ) : (
        <>
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-hide">
          {messages.length === 0 && (
            <div className="flex flex-col gap-3 py-4">
              <p className="text-sm text-muted">
                {mode === "explanatory" ? "Give a passage or topic to get a video script." : "Ask a Bible or faith question."}
              </p>
              <div className="flex flex-col items-start">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="min-h-11 text-left text-sm font-medium text-gold-accessible"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn(
                "rounded-2xl px-4 py-3 text-[14px] leading-[1.7]",
                msg.role === "user"
                  ? "ml-8 bg-gold-500/10 text-secondary whitespace-pre-line"
                  : "mr-4 bg-surface",
              )}
            >
              {msg.role === "assistant" ? (
                <>
                  {msg.content ? (
                    <MarkdownBlock text={msg.content} />
                  ) : (
                    <Loader2 size={16} className="animate-spin text-gold-500" />
                  )}
                </>
              ) : (
                msg.content
              )}
            </div>
          ))}

          <div ref={messagesEndRef} />
        </div>

        {/* Trust line */}
        <div className="px-5 pb-1 text-center text-xs text-muted">
          AI can be wrong. Check it against Scripture.
        </div>

        {/* Input */}
        <div className="border-t border-theme px-4 py-3">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={mode === "explanatory" ? "Passage or topic" : "Your question"}
              aria-label="Your question"
              className="input flex-1 !rounded-xl !py-2.5"
              disabled={loading}
            />
            {loading ? (
              <button
                onClick={handleStop}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500/20 text-gold-500 active:scale-[0.93]"
                aria-label="Stop"
              >
                <Square size={15} />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-navy-900 active:scale-[0.93] disabled:opacity-30"
                aria-label="Send"
              >
                <Send size={16} />
              </button>
            )}
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
}