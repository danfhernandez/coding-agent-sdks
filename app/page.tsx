"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { HeaderNav } from "@/components/header-nav";

// Thread Item Types
type AgentMessageItem = {
  id: string;
  type: "agent_message";
  text: string;
};

type ReasoningItem = {
  id: string;
  type: "reasoning";
  text: string;
};

type CommandExecutionItem = {
  id: string;
  type: "command_execution";
  command: string;
  aggregated_output: string;
  exit_code?: number;
  status: "in_progress" | "completed" | "failed";
};

type FileChangeItem = {
  id: string;
  type: "file_change";
  changes: Array<{
    path: string;
    kind: "add" | "delete" | "update";
  }>;
  status: "completed" | "failed";
};

type McpToolCallItem = {
  id: string;
  type: "mcp_tool_call";
  server: string;
  tool: string;
  status: "in_progress" | "completed" | "failed";
};

type WebSearchItem = {
  id: string;
  type: "web_search";
  query: string;
};

type TodoListItem = {
  id: string;
  type: "todo_list";
  items: Array<{
    text: string;
    completed: boolean;
  }>;
};

type ErrorItem = {
  id: string;
  type: "error";
  message: string;
};

type ThreadItem = AgentMessageItem | ReasoningItem | CommandExecutionItem | FileChangeItem | McpToolCallItem | WebSearchItem | TodoListItem | ErrorItem;

// Thread Event Types
type ThreadStartedEvent = {
  type: "thread.started";
  thread_id: string;
};

type TurnStartedEvent = {
  type: "turn.started";
};

type TurnCompletedEvent = {
  type: "turn.completed";
  usage: {
    input_tokens: number;
    cached_input_tokens: number;
    output_tokens: number;
  };
};

type TurnFailedEvent = {
  type: "turn.failed";
  error: {
    message: string;
  };
};

type ItemStartedEvent = {
  type: "item.started";
  item: ThreadItem;
};

type ItemUpdatedEvent = {
  type: "item.updated";
  item: ThreadItem;
};

type ItemCompletedEvent = {
  type: "item.completed";
  item: ThreadItem;
};

type ThreadErrorEvent = {
  type: "error";
  message: string;
};

type ThreadEvent = ThreadStartedEvent | TurnStartedEvent | TurnCompletedEvent | TurnFailedEvent | ItemStartedEvent | ItemUpdatedEvent | ItemCompletedEvent | ThreadErrorEvent;

type Usage = {
  input_tokens: number;
  cached_input_tokens: number;
  output_tokens: number;
};

type Metadata = {
  auth_method: string;
  api_key_prefix: string;
  model: string;
  sandbox_mode: string;
  sdk_version: string;
};

// Helper functions for event visualization
const getEventColor = (eventType: string): string => {
  if (eventType.startsWith("thread.")) return "bg-purple-100 dark:bg-purple-900 border-purple-300 dark:border-purple-700";
  if (eventType.startsWith("turn.")) return "bg-green-100 dark:bg-green-900 border-green-300 dark:border-green-700";
  if (eventType.startsWith("item.")) return "bg-blue-100 dark:bg-blue-900 border-blue-300 dark:border-blue-700";
  if (eventType === "error") return "bg-red-100 dark:bg-red-900 border-red-300 dark:border-red-700";
  return "bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700";
};

const getEventBadgeColor = (eventType: string): string => {
  if (eventType.startsWith("thread.")) return "text-purple-700 dark:text-purple-300";
  if (eventType.startsWith("turn.")) return "text-green-700 dark:text-green-300";
  if (eventType.startsWith("item.")) return "text-blue-700 dark:text-blue-300";
  if (eventType === "error") return "text-red-700 dark:text-red-300";
  return "text-zinc-700 dark:text-zinc-300";
};

const getItemTypeIcon = (itemType: string): string => {
  switch (itemType) {
    case "agent_message": return "💬";
    case "reasoning": return "🧠";
    case "command_execution": return "⚡";
    case "file_change": return "📝";
    case "mcp_tool_call": return "🔧";
    case "web_search": return "🔍";
    case "todo_list": return "✓";
    case "error": return "❌";
    default: return "•";
  }
};

const SECRET_SEQUENCE = ["p", "a", "r", "t", "y"];

const CONFETTI_TEMPLATE = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: (index * 9) % 100,
  delay: (index % 8) * 0.2,
  duration: 3.5 + (index % 5) * 0.6,
  color: ["bg-sky-400", "bg-fuchsia-400", "bg-amber-300", "bg-emerald-400"][index % 4],
}));

type Settings = {
  model: string;
  sandboxMode: "read-only" | "workspace-write" | "danger-full-access";
  skipGitRepoCheck: boolean;
  env: string;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<ThreadEvent[]>([]);
  const [allEvents, setAllEvents] = useState<ThreadEvent[]>([]);
  const [finalResponse, setFinalResponse] = useState<string>("");
  const [usage, setUsage] = useState<Usage | null>(null);
  const [metadata, setMetadata] = useState<Metadata | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conversationHistory, setConversationHistory] = useState<Array<{ prompt: string; response: string }>>([]);
  const outputRef = useRef<HTMLDivElement>(null);
  const [celebrating, setCelebrating] = useState(false);
  const secretProgressRef = useRef(0);
  const confettiPieces = useMemo(() => CONFETTI_TEMPLATE, []);
  const [settings, setSettings] = useState<Settings>(() => {
    // Load from localStorage on mount
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("codex-settings");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error("Failed to parse saved settings:", e);
        }
      }
    }
    return {
      model: "claude-sonnet-4-5",
      sandboxMode: "workspace-write",
      skipGitRepoCheck: true,
      env: "",
    };
  });

  // Save settings to localStorage whenever they change
  const updateSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    if (typeof window !== "undefined") {
      localStorage.setItem("codex-settings", JSON.stringify(newSettings));
    }
  };

  // Auto-scroll to bottom when events change
  useEffect(() => {
    if (outputRef.current && events.length > 0) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [events]);

  useEffect(() => {
    const handleSecretKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }

      const key = event.key.toLowerCase();
      const expected = SECRET_SEQUENCE[secretProgressRef.current];

      if (key === expected) {
        secretProgressRef.current += 1;
        if (secretProgressRef.current === SECRET_SEQUENCE.length) {
          secretProgressRef.current = 0;
          setCelebrating(true);
        }
        return;
      }

      secretProgressRef.current = key === SECRET_SEQUENCE[0] ? 1 : 0;
    };

    window.addEventListener("keydown", handleSecretKey);
    return () => window.removeEventListener("keydown", handleSecretKey);
  }, []);

  useEffect(() => {
    if (!celebrating) return undefined;
    const timeoutId = window.setTimeout(() => setCelebrating(false), 6000);
    return () => window.clearTimeout(timeoutId);
  }, [celebrating]);

  const handleNewConversation = () => {
    setThreadId(null);
    setEvents([]);
    setAllEvents([]);
    setFinalResponse("");
    setUsage(null);
    setMetadata(null);
    setConversationHistory([]);
    setPrompt("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const currentPrompt = prompt;
    let currentResponse = "";

    setEvents([]);
    setFinalResponse("");
    setUsage(null);
    // Don't reset metadata and threadId - keep them for continuation

    try {
      const res = await fetch("/api/codex", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          threadId: threadId, // Send existing thread ID if continuing
          model: settings.model,
          sandboxMode: settings.sandboxMode,
          skipGitRepoCheck: settings.skipGitRepoCheck,
          apiKey: settings.env || undefined, // Send API key override if provided
        }),
      });

      if (!res.ok) {
        throw new Error(`Error: ${res.statusText}`);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("No reader available");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.trim()) {
            try {
              const event = JSON.parse(line);

              // Handle metadata separately
              if (event.type === "metadata") {
                setMetadata(event);
              } else {
                setEvents((prev) => [...prev, event]);
                setAllEvents((prev) => [...prev, event]);
              }

              // Extract thread ID
              if (event.type === "thread.started" && event.thread_id) {
                setThreadId(event.thread_id);
              }

              // Extract final response from agent_message items
              if (event.type === "item.completed" && event.item?.type === "agent_message") {
                currentResponse = event.item.text;
                setFinalResponse(currentResponse);
              }

              // Extract usage from turn.completed
              if (event.type === "turn.completed" && event.usage) {
                setUsage(event.usage);
              }
            } catch (parseError) {
              console.error("Failed to parse event:", line, parseError);
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
      // Save conversation history
      if (currentResponse && currentPrompt) {
        setConversationHistory((prev) => [...prev, { prompt: currentPrompt, response: currentResponse }]);
      }
      // Clear prompt for next turn
      setPrompt("");
    }
  };

  return (
    <div className="relative flex flex-col h-screen overflow-hidden bg-white dark:bg-zinc-900">
      {celebrating && (
        <div className="pointer-events-none absolute inset-0 z-50">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-200/40 via-transparent to-sky-200/50 backdrop-blur-[2px] dark:from-fuchsia-600/30 dark:via-transparent dark:to-sky-500/40" />
          <div className="secret-confetti absolute inset-0">
            {confettiPieces.map((piece) => (
              <span
                key={piece.id}
                className={`${piece.color} hidden h-8 w-2 rounded-full sm:block`}
                style={{
                  left: `${piece.left}%`,
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                }}
              />
            ))}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-center gap-2 rounded-3xl border border-amber-300/60 bg-white/85 px-6 py-4 text-4xl font-semibold text-amber-600 shadow-lg shadow-amber-200/40 backdrop-blur-md dark:border-fuchsia-400/40 dark:bg-zinc-900/80 dark:text-fuchsia-200 dark:shadow-fuchsia-600/30">
              <span aria-hidden="true">🎉</span>
              <span className="tracking-wide">Party Mode</span>
              <span aria-hidden="true">🎉</span>
            </div>
          </div>
        </div>
      )}
      <HeaderNav currentSDK="codex" />

      <div className="flex-1 flex overflow-hidden">
        <div className="w-full px-8 py-8 flex gap-8 flex-1">
          {/* Left column - Session Metadata */}
          <div className="w-1/6 flex flex-col min-h-0">
            <h2 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-50 flex-shrink-0">Session</h2>
            <div className="space-y-3 text-xs overflow-auto">
              {metadata && (
                <>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      Auth Method
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.auth_method}
                    </span>
                  </div>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      API Key
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                      {metadata.api_key_prefix}
                    </span>
                  </div>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      Model
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.model}
                    </span>
                  </div>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      Sandbox Mode
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.sandbox_mode}
                    </span>
                  </div>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      SDK Version
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.sdk_version}
                    </span>
                  </div>
                </>
              )}
              {threadId && (
                <div>
                  <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    Thread ID
                  </label>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                    {threadId}
                  </span>
                </div>
              )}
              {events.length > 0 && (
                <div>
                  <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    Events
                  </label>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300">
                    {events.length}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Middle column - Output and Chat */}
          <div className="flex-1 flex flex-col min-h-0">
            <h2 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-50 flex-shrink-0">Output</h2>

            {/* Output area - scrollable, takes remaining space */}
            <div ref={outputRef} className="flex-1 overflow-auto mb-4 min-h-0 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-zinc-100 dark:bg-zinc-800">
            {error && (
              <Card className="p-6 mb-4 bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
                <h2 className="text-lg font-semibold mb-2 text-red-900 dark:text-red-100">Error</h2>
                <p className="text-red-700 dark:text-red-300">{error}</p>
              </Card>
            )}

            {events.length > 0 && (
              <pre className="text-zinc-900 dark:text-zinc-100 p-4 text-xs h-full font-mono whitespace-pre-wrap break-words">
                {JSON.stringify(events, null, 2)}
              </pre>
            )}
            </div>

            {/* Chat input - sticky at bottom of left area */}
            <form onSubmit={handleSubmit} className="flex-shrink-0">
            <div className="relative">
              <Textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={threadId ? "Ask a follow-up question..." : "E.g., Write a function to calculate factorial"}
                className="min-h-[120px] pr-24"
                disabled={loading}
              />
              <div className="absolute bottom-2 right-2 flex gap-2">
                {threadId && (
                  <Button
                    type="button"
                    onClick={handleNewConversation}
                    variant="outline"
                    size="sm"
                    disabled={loading}
                  >
                    Start Over
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={loading || !prompt.trim()}>
                  {loading ? "Processing..." : threadId ? "Continue" : "Send"}
                </Button>
              </div>
            </div>
            </form>
          </div>

          {/* Right - Settings */}
          <div className="w-1/4 flex flex-col min-h-0">
            <div className="mb-4 flex-shrink-0">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Settings</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">Codex SDK v0.49.0</p>
            </div>
            <div className="space-y-4 overflow-auto flex-1">
            <div>
              <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                model
              </label>
              <input
                type="text"
                value={settings.model}
                onChange={(e) => updateSettings({ ...settings, model: e.target.value })}
                className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                placeholder="claude-sonnet-4-5"
              />
            </div>

            <div>
              <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                sandboxMode
              </label>
              <select
                value={settings.sandboxMode}
                onChange={(e) => updateSettings({ ...settings, sandboxMode: e.target.value as any })}
                className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
              >
                <option value="read-only">read-only</option>
                <option value="workspace-write">workspace-write</option>
                <option value="danger-full-access">danger-full-access</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.skipGitRepoCheck}
                  onChange={(e) => updateSettings({ ...settings, skipGitRepoCheck: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                  skipGitRepoCheck
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                Current OPENAI_API_KEY
              </label>
              <input
                type="text"
                value={process.env.OPENAI_API_KEY || ''}
                readOnly
                className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700"
                placeholder="Not set"
              />
            </div>

            <div>
              <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                Override OPENAI_API_KEY
              </label>
              <input
                type="text"
                value={settings.env || ''}
                onChange={(e) => updateSettings({ ...settings, env: e.target.value })}
                className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                placeholder="sk-..."
              />
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
