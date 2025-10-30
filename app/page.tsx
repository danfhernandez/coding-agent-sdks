"use client";

import { useState, useRef, useEffect, useMemo, useCallback, type ReactNode, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { HeaderNav } from "@/components/header-nav";

const randomPrompts = [
  "Design a bot that only speaks in pirate slang and JavaScript.",
  "Draft a haiku about debugging and console logs.",
  "Brainstorm a retro terminal that dispenses dad jokes.",
  "Sketch a CLI game where rubber ducks save the day.",
  "Write a README section that makes linting sound heroic.",
  "Invent a feature: confetti bursts each time tests pass.",
] as const;

const funEmojis = ["🎉", "✨", "🪄", "🚀", "🤖", "🎈", "🦆", "🧠"] as const;

const orderedEventTypes = [
  "agent_message",
  "reasoning",
  "command_execution",
  "file_change",
  "mcp_tool_call",
  "web_search",
  "todo_list",
  "error",
] as const;

const eventTypeLabels: Record<(typeof orderedEventTypes)[number], string> = {
  agent_message: "Agent Messages",
  reasoning: "Reasoning",
  command_execution: "Commands",
  file_change: "File Changes",
  mcp_tool_call: "Tool Calls",
  web_search: "Web Searches",
  todo_list: "TODOs",
  error: "Errors",
};

const eventTypeGlyph: Record<(typeof orderedEventTypes)[number], string> = {
  agent_message: "💬",
  reasoning: "🧠",
  command_execution: "⚡",
  file_change: "📝",
  mcp_tool_call: "🔧",
  web_search: "🔍",
  todo_list: "✓",
  error: "❌",
};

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

type Settings = {
  model: string;
  sandboxMode: "read-only" | "workspace-write" | "danger-full-access";
  skipGitRepoCheck: boolean;
  env: string;
};

type FunSparkleSeed = {
  id: string;
  left: number;
  delay: number;
  duration: number;
  emoji: typeof funEmojis[number];
  scale: number;
  drift: number;
};

const getEventColor = (eventType: string): string => {
  if (eventType.startsWith("thread.")) return "bg-purple-100 dark:bg-purple-900 border-purple-300 dark:border-purple-700";
  if (eventType.startsWith("turn.")) return "bg-emerald-100 dark:bg-emerald-900 border-emerald-300 dark:border-emerald-700";
  if (eventType.startsWith("item.")) return "bg-blue-100 dark:bg-blue-900 border-blue-300 dark:border-blue-700";
  if (eventType === "error") return "bg-red-100 dark:bg-red-900 border-red-300 dark:border-red-700";
  return "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700";
};

const getEventBadgeColor = (eventType: string): string => {
  if (eventType.startsWith("thread.")) return "text-purple-700 dark:text-purple-300";
  if (eventType.startsWith("turn.")) return "text-emerald-700 dark:text-emerald-300";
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

const truncate = (value: string, limit = 220): string => {
  if (!value) return "";
  return value.length > limit ? `${value.slice(0, limit)}…` : value;
};

const formatJSON = (value: unknown): string => {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "Unable to render payload";
  }
};

const renderItemSummary = (item: ThreadItem): ReactNode => {
  switch (item.type) {
    case "agent_message":
    case "reasoning":
      return (
        <p className="text-sm text-zinc-800 dark:text-zinc-100 whitespace-pre-wrap break-words">
          {truncate(item.text, 360)}
        </p>
      );
    case "command_execution":
      return (
        <div className="space-y-2">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
              Command
            </p>
            <code className="inline-block rounded bg-zinc-900/10 dark:bg-zinc-50/10 px-2 py-1 text-xs font-mono text-zinc-900 dark:text-zinc-100">
              {item.command}
            </code>
          </div>
          {item.aggregated_output && (
            <div>
              <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                Output
              </p>
              <pre className="max-h-48 overflow-auto rounded bg-zinc-900/5 dark:bg-zinc-50/5 p-2 text-xs font-mono text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap break-words">
                {truncate(item.aggregated_output, 460)}
              </pre>
            </div>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Status: <span className="font-semibold text-zinc-700 dark:text-zinc-200">{item.status}</span>
            {typeof item.exit_code === "number" && (
              <>
                {" • "}Exit code:{" "}
                <span className="font-mono">{item.exit_code}</span>
              </>
            )}
          </p>
        </div>
      );
    case "file_change":
      return (
        <div className="space-y-1">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {item.changes.length} change{item.changes.length === 1 ? "" : "s"} recorded
          </p>
          <ul className="space-y-1 text-sm text-zinc-800 dark:text-zinc-100 font-mono">
            {item.changes.slice(0, 5).map((change) => (
              <li key={`${change.path}-${change.kind}`} className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  {change.kind}
                </span>
                <span className="truncate">{change.path}</span>
              </li>
            ))}
            {item.changes.length > 5 && (
              <li className="text-xs text-zinc-500 dark:text-zinc-400">
                …and {item.changes.length - 5} more
              </li>
            )}
          </ul>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Status: <span className="font-semibold text-zinc-700 dark:text-zinc-200">{item.status}</span>
          </p>
        </div>
      );
    case "mcp_tool_call":
      return (
        <div className="space-y-2 text-sm text-zinc-800 dark:text-zinc-100">
          <p>
            Server: <span className="font-mono">{item.server}</span>
          </p>
          <p>
            Tool: <span className="font-mono">{item.tool}</span>
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Status: <span className="font-semibold text-zinc-700 dark:text-zinc-200">{item.status}</span>
          </p>
        </div>
      );
    case "web_search":
      return (
        <p className="text-sm text-zinc-800 dark:text-zinc-100">
          Searching the web for{" "}
          <span className="font-semibold">{item.query}</span>
        </p>
      );
    case "todo_list":
      return (
        <ul className="space-y-1 text-sm">
          {item.items.map((todo, index) => (
            <li
              key={`${todo.text}-${index}`}
              className="flex items-center gap-2 text-zinc-800 dark:text-zinc-100"
            >
              <span>{todo.completed ? "✅" : "⬜️"}</span>
              <span>{todo.text}</span>
            </li>
          ))}
        </ul>
      );
    case "error":
      return (
        <p className="text-sm text-red-700 dark:text-red-300 whitespace-pre-wrap break-words">
          {item.message}
        </p>
      );
    default:
      return (
        <pre className="max-h-48 overflow-auto rounded bg-zinc-900/5 dark:bg-zinc-50/5 p-2 text-xs font-mono text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap break-words">
          {formatJSON(item)}
        </pre>
      );
  }
};

const getEventKey = (event: ThreadEvent, index: number): string => {
  if (event.type === "thread.started") {
    return `${event.type}-${event.thread_id}`;
  }
  if ("item" in event) {
    return `${event.type}-${event.item.id}`;
  }
  if (event.type === "turn.completed") {
    return `${event.type}-${event.usage?.output_tokens ?? "na"}-${index}`;
  }
  if (event.type === "turn.failed") {
    return `${event.type}-${event.error.message}`;
  }
  return `${event.type}-${index}`;
};

const isCompletedItemEvent = (event: ThreadEvent): event is ItemCompletedEvent => {
  return event.type === "item.completed";
};

const EventCard = ({ event }: { event: ThreadEvent }) => {
  const colorClasses = getEventColor(event.type);
  const badgeColor = getEventBadgeColor(event.type);
  const badgeLabel = event.type.replace(".", " → ");

  return (
    <div className={`border rounded-xl px-4 py-3 shadow-xs transition-all ${colorClasses}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {"item" in event ? (
            <span className="text-lg leading-none">{getItemTypeIcon(event.item.type)}</span>
          ) : (
            <span className="text-lg leading-none">🪄</span>
          )}
          <span className={`text-xs font-semibold uppercase tracking-wide ${badgeColor}`}>
            {badgeLabel}
          </span>
        </div>
        <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
          {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <div className="mt-3 space-y-2 text-sm text-zinc-800 dark:text-zinc-100">
        {(() => {
          switch (event.type) {
            case "thread.started":
              return (
                <div className="space-y-1">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 uppercase tracking-wide font-semibold">
                    Thread
                  </p>
                  <span className="font-mono break-all">{event.thread_id}</span>
                </div>
              );
            case "turn.completed":
              return event.usage ? (
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                      Input
                    </p>
                    <p className="text-sm font-mono text-zinc-800 dark:text-zinc-100">
                      {event.usage.input_tokens}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                      Cached
                    </p>
                    <p className="text-sm font-mono text-zinc-800 dark:text-zinc-100">
                      {event.usage.cached_input_tokens}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                      Output
                    </p>
                    <p className="text-sm font-mono text-zinc-800 dark:text-zinc-100">
                      {event.usage.output_tokens}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-zinc-600 dark:text-zinc-300">
                  Turn completed without reported usage.
                </p>
              );
            case "turn.failed":
              return (
                <p className="text-sm text-red-700 dark:text-red-300 whitespace-pre-wrap break-words">
                  {event.error.message}
                </p>
              );
            default:
              if ("item" in event) {
                return renderItemSummary(event.item);
              }
              return (
                <pre className="max-h-48 overflow-auto rounded bg-zinc-900/5 dark:bg-zinc-50/5 p-2 text-xs font-mono text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap break-words">
                  {formatJSON(event)}
                </pre>
              );
          }
        })()}
      </div>
    </div>
  );
};

const EventTimeline = ({ events }: { events: ThreadEvent[] }) => {
  if (events.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
        <span className="text-2xl">🧪</span>
        <p className="text-center max-w-xs">
          Kick off a run to see the live event stream sparkle to life.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {events.map((event, index) => (
        <EventCard key={getEventKey(event, index)} event={event} />
      ))}
    </div>
  );
};

const summarizeEvent = (event: ThreadEvent): string => {
  if ("item" in event) {
    switch (event.item.type) {
      case "agent_message":
      case "reasoning":
        return truncate(event.item.text, 120);
      case "command_execution":
        return event.item.command;
      case "file_change":
        return `${event.item.changes.length} file${event.item.changes.length === 1 ? "" : "s"} touched`;
      case "mcp_tool_call":
        return `${event.item.server} • ${event.item.tool}`;
      case "web_search":
        return event.item.query;
      case "todo_list":
        return `${event.item.items.filter((todo) => todo.completed).length}/${event.item.items.length} complete`;
      case "error":
        return truncate(event.item.message, 120);
      default:
        return event.item.type;
    }
  }

  switch (event.type) {
    case "thread.started":
      return `Thread ${event.thread_id}`;
    case "turn.completed":
      return event.usage
        ? `${event.usage.input_tokens}/${event.usage.output_tokens} tokens`
        : "No usage data";
    case "turn.failed":
      return truncate(event.error.message, 120);
    default:
      return event.type;
  }
};

const ConversationHistoryPanel = ({
  history,
  finalResponse,
  onUsePrompt,
  totalCount,
  latestAgentMessage,
  onCopyLatest,
  copied,
}: {
  history: Array<{ prompt: string; response: string }>;
  finalResponse: string;
  onUsePrompt: (prompt: string) => void;
  totalCount: number;
  latestAgentMessage: string;
  onCopyLatest: () => void;
  copied: boolean;
}) => {
  if (history.length === 0 && !finalResponse) {
    return (
      <Card className="border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/70 dark:bg-zinc-900/40">
        <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-300">
          <span className="text-lg">📚</span>
          <span>Once you run a prompt, your conversation log will appear here.</span>
        </div>
      </Card>
    );
  }

  const orderedHistory = [...history].reverse();

  return (
    <Card className="border border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/50 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Conversation Log
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Showing the latest {orderedHistory.length} of {totalCount} turn{totalCount === 1 ? "" : "s"}.
          </p>
        </div>
        {orderedHistory.length > 0 && (
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-300">
            {orderedHistory.length} turn{orderedHistory.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
      {finalResponse && (
        <div className="mt-3 rounded-lg bg-zinc-900/5 dark:bg-zinc-50/5 p-3">
          <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
            Latest response
          </p>
          <p className="text-sm text-zinc-800 dark:text-zinc-100 whitespace-pre-wrap break-words">
            {truncate(finalResponse, 420)}
          </p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {latestAgentMessage ? "Agent is feeling chatty." : "Run a prompt to see the agent reply."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCopyLatest}
              disabled={!finalResponse}
            >
              {copied ? "Copied!" : "Copy response"}
            </Button>
          </div>
        </div>
      )}
      {orderedHistory.length > 0 && (
        <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-700 border-t border-zinc-200 dark:border-zinc-700">
          {orderedHistory.map((entry, index) => (
            <li key={`${entry.prompt}-${index}`} className="py-3 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                    Prompt
                  </p>
                  <p className="text-sm text-zinc-800 dark:text-zinc-100 whitespace-pre-wrap break-words">
                    {truncate(entry.prompt, 260)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onUsePrompt(entry.prompt)}
                >
                  Reuse
                </Button>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                  Response
                </p>
                <p className="text-sm text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap break-words">
                  {truncate(entry.response, 360)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

const HighlightsStrip = ({
  stats,
}: {
  stats: Array<{ label: string; primary: string | number; annotation: string }>;
}) => {
  if (stats.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {stats.map((stat) => (
        <Card
          key={stat.label}
          className="border border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/50 shadow-sm p-4"
        >
          <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
            {stat.label}
          </p>
          <p className="mt-1 text-lg font-mono text-zinc-900 dark:text-zinc-100">
            {stat.primary}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {stat.annotation}
          </p>
        </Card>
      ))}
    </div>
  );
};

const FunOverlay = ({ seeds }: { seeds: FunSparkleSeed[] }) => {
  if (seeds.length === 0) return null;

  return (
    <div className="fun-overlay pointer-events-none fixed inset-0 overflow-hidden">
      {seeds.map((seed) => {
        const style: CSSProperties = {
          left: `${seed.left}%`,
          animationDelay: `${seed.delay}s`,
          animationDuration: `${seed.duration}s`,
          fontSize: `${seed.scale * 24}px`,
          "--fun-drift": `${seed.drift}px`,
        };
        return (
          <span key={seed.id} className="fun-overlay__sparkle" style={style}>
            {seed.emoji}
          </span>
        );
      })}
    </div>
  );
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
  const [showRawEvents, setShowRawEvents] = useState(false);
  const [funMode, setFunMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("codex-settings");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (error) {
          console.error("Failed to parse saved settings:", error);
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

  const updateSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    if (typeof window !== "undefined") {
      localStorage.setItem("codex-settings", JSON.stringify(newSettings));
    }
  };

  const funOverlaySeeds = useMemo<FunSparkleSeed[]>(() => {
    if (!funMode) return [];
    return Array.from({ length: 16 }).map((_, index) => ({
      id: `sparkle-${index}`,
      left: Math.random() * 100,
      delay: Math.random() * 5,
      duration: 8 + Math.random() * 6,
      emoji: funEmojis[index % funEmojis.length],
      scale: 0.75 + Math.random() * 0.8,
      drift: (Math.random() - 0.5) * 80,
    }));
  }, [funMode]);

  useEffect(() => {
    if (outputRef.current && events.length > 0) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [events]);

  useEffect(() => {
    setCopied(false);
  }, [finalResponse]);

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

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);

    const currentPrompt = prompt;
    let currentResponse = "";

    setEvents([]);
    setFinalResponse("");
    setUsage(null);

    try {
      const res = await fetch("/api/codex", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          threadId,
          model: settings.model,
          sandboxMode: settings.sandboxMode,
          skipGitRepoCheck: settings.skipGitRepoCheck,
          apiKey: settings.env || undefined,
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
        const lines = buffer.split("\\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.trim()) {
            try {
              const event = JSON.parse(line);

              if (event.type === "metadata") {
                setMetadata(event);
              } else {
                setEvents((prev) => [...prev, event]);
                setAllEvents((prev) => [...prev, event]);
              }

              if (event.type === "thread.started" && event.thread_id) {
                setThreadId(event.thread_id);
              }

              if (event.type === "item.completed" && event.item?.type === "agent_message") {
                currentResponse = event.item.text;
                setFinalResponse(currentResponse);
              }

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
      if (currentResponse && currentPrompt) {
        setConversationHistory((prev) => [...prev, { prompt: currentPrompt, response: currentResponse }]);
      }
      setPrompt("");
    }
  }, [prompt, threadId, settings.model, settings.sandboxMode, settings.skipGitRepoCheck, settings.env]);

  const handleRandomPrompt = useCallback(() => {
    const currentPrompts = randomPrompts.filter((option) => option !== prompt.trim());
    const choices = currentPrompts.length > 0 ? currentPrompts : randomPrompts;
    const randomIndex = Math.floor(Math.random() * choices.length);
    setPrompt(choices[randomIndex]);
  }, [prompt]);

  const completedItems = useMemo(() => allEvents.filter(isCompletedItemEvent), [allEvents]);

  const commandExecutions = useMemo(
    () => completedItems.filter((event) => event.item.type === "command_execution"),
    [completedItems],
  );

  const latestCommand = commandExecutions.length
    ? commandExecutions[commandExecutions.length - 1].item.command
    : "";

  const fileChangeSummary = useMemo(() => {
    return completedItems.reduce(
      (acc, event) => {
        if (event.item.type !== "file_change") {
          return acc;
        }
        const filesTouched = event.item.changes.length;
        return {
          batches: acc.batches + 1,
          files: acc.files + filesTouched,
        };
      },
      { batches: 0, files: 0 },
    );
  }, [completedItems]);

  const latestFileChange = useMemo(() => {
    for (let index = completedItems.length - 1; index >= 0; index -= 1) {
      const event = completedItems[index];
      if (event.item.type === "file_change") {
        return event.item.changes[0]?.path ?? null;
      }
    }
    return null;
  }, [completedItems]);

  const reasoningMoments = useMemo(
    () => completedItems.filter((event) => event.item.type === "reasoning").length,
    [completedItems],
  );

  const latestReasoning = useMemo(() => {
    for (let index = completedItems.length - 1; index >= 0; index -= 1) {
      const event = completedItems[index];
      if (event.item.type === "reasoning") {
        return event.item.text;
      }
    }
    return "";
  }, [completedItems]);

  const agentMessageSnippets = useMemo(
    () =>
      completedItems
        .filter((event) => event.item.type === "agent_message" && typeof event.item.text === "string")
        .map((event) => event.item.text),
    [completedItems],
  );

  const latestAgentMessage = agentMessageSnippets.length
    ? agentMessageSnippets[agentMessageSnippets.length - 1]
    : "";

  const timelineDigest = useMemo(() => [...allEvents].slice(-6).reverse(), [allEvents]);
  const conversationPreview = useMemo(() => [...conversationHistory].slice(-4), [conversationHistory]);

  const eventTypeBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    completedItems.forEach((event) => {
      const key = event.item.type;
      counts[key] = (counts[key] ?? 0) + 1;
    });
    return counts;
  }, [completedItems]);

  const latestEvent = useMemo(() => (events.length > 0 ? events[events.length - 1] : null), [events]);
  const latestEventLabel = latestEvent ? latestEvent.type.replace(".", " → ") : "Awaiting first event";
  const totalTokens = usage ? usage.input_tokens + usage.output_tokens : null;
  const runCount = conversationHistory.length + (finalResponse ? 1 : 0);
  const totalCompletedItems = completedItems.length;

  const heroStats = useMemo(
    () => [
      {
        label: "Runs logged",
        primary: runCount,
        annotation: runCount
          ? `${runCount} conversation${runCount === 1 ? "" : "s"} captured`
          : "No transcripts yet",
      },
      {
        label: "Latest event",
        primary: latestEventLabel,
        annotation: events.length ? "Live stream connected" : "Awaiting your first spark",
      },
      {
        label: "Tokens (in / out)",
        primary: usage ? `${usage.input_tokens} / ${usage.output_tokens}` : "—",
        annotation: totalTokens ? `${totalTokens} total tokens` : "Usage shows up after a run",
      },
    ],
    [events.length, latestEventLabel, runCount, totalTokens, usage],
  );

  const handleCopyFinalResponse = useCallback(async () => {
    if (!finalResponse || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(finalResponse);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (copyError) {
      console.error("Failed to copy response", copyError);
    }
  }, [finalResponse]);

  return (
    <div className={`relative min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-100 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900 ${funMode ? "fun-mode" : ""}`}>
      {funMode && <FunOverlay seeds={funOverlaySeeds} />}
      <HeaderNav currentSDK="codex" />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1440px] px-8 py-10 space-y-12">
          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-900/70 shadow-xl">
              <div className="flex flex-col gap-6 px-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
                      Agent Operations Center
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
                      Monitor live runs, inspect every streamed event, and steer your workflows from a single dashboard.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant={funMode ? "default" : "outline"}
                      size="sm"
                      onClick={() => setFunMode((prev) => !prev)}
                      aria-pressed={funMode}
                    >
                      {funMode ? "Disable Fun" : "Enable Fun"}
                    </Button>
                  </div>
                </div>
                <HighlightsStrip stats={heroStats} />
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                  <span className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                        events.length
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                          : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300"
                      }`}
                    >
                      {events.length ? "Live" : "Idle"}
                    </span>
                    {events.length
                      ? `Streaming ${events.length} event${events.length === 1 ? "" : "s"}`
                      : "Queue up a prompt to kick off a run"}
                  </span>
                  {latestAgentMessage && (
                    <span className="hidden md:inline truncate text-xs text-zinc-500 dark:text-zinc-400 max-w-[340px]">
                      Latest reply: {truncate(latestAgentMessage, 80)}
                    </span>
                  )}
                </div>
              </div>
            </Card>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75">
                <div className="px-6">
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                    Command Executions
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                    {commandExecutions.length}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {commandExecutions.length
                      ? `Latest: ${truncate(latestCommand, 48)}`
                      : "Shell activity will appear once the agent runs commands."}
                  </p>
                </div>
              </Card>
              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75">
                <div className="px-6">
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                    Files Touched
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                    {fileChangeSummary.files}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {fileChangeSummary.batches
                      ? `Across ${fileChangeSummary.batches} batch${fileChangeSummary.batches === 1 ? "" : "es"}${
                          latestFileChange ? ` • Latest: ${truncate(latestFileChange, 40)}` : ""
                        }`
                      : "Edits will land here once files change."}
                  </p>
                </div>
              </Card>
              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75">
                <div className="px-6">
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                    Reasoning Traces
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                    {reasoningMoments}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {reasoningMoments
                      ? `Latest: ${truncate(latestReasoning, 60)}`
                      : "Analytical snippets land here when the agent thinks out loud."}
                  </p>
                </div>
              </Card>
            </div>
          </section>

          <section className="grid gap-8 xl:grid-cols-[320px_minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <ConversationHistoryPanel
                history={conversationPreview}
                finalResponse={finalResponse}
                onUsePrompt={setPrompt}
                totalCount={conversationHistory.length}
                latestAgentMessage={latestAgentMessage}
                onCopyLatest={handleCopyFinalResponse}
                copied={copied}
              />
              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-900/70 shadow-sm">
                <div className="px-6">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Event Digest</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    The latest {timelineDigest.length} event{timelineDigest.length === 1 ? "" : "s"} piped in from the stream.
                  </p>
                </div>
                <div className="px-6 pb-6 space-y-3">
                  {timelineDigest.length === 0 ? (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      Run a prompt to populate the live digest.
                    </p>
                  ) : (
                    timelineDigest.map((event, index) => {
                      const key = getEventKey(event, index);
                      const itemType = "item" in event ? event.item.type : null;
                      const friendlyLabel =
                        itemType && eventTypeLabels[itemType as (typeof orderedEventTypes)[number]]
                          ? eventTypeLabels[itemType as (typeof orderedEventTypes)[number]]
                          : itemType ?? event.type.replace(".", " → ");
                      const icon = itemType ? getItemTypeIcon(itemType) : "🪄";
                      const sequenceNumber = allEvents.length - index;
                      return (
                        <div
                          key={key}
                          className="rounded-lg border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/70 dark:bg-zinc-900/60 px-3 py-2"
                        >
                          <div className="flex items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
                            <span className="inline-flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-100">
                              {icon}
                              {friendlyLabel}
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                              #{sequenceNumber}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-200 break-words">
                            {summarizeEvent(event)}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 px-6">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Live Event Stream</h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Toggle between timeline cards or JSON payloads.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant={showRawEvents ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowRawEvents((prev) => !prev)}
                    aria-pressed={showRawEvents}
                  >
                    {showRawEvents ? "Show cards" : "Show JSON"}
                  </Button>
                </div>
                <div
                  ref={outputRef}
                  className="mx-6 mb-6 max-h-[520px] overflow-auto rounded-2xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-100/80 dark:bg-zinc-900/60"
                >
                  <div className="p-4 space-y-4">
                    {error && (
                      <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4">
                        <h2 className="text-sm font-semibold mb-1 text-red-900 dark:text-red-100">Error</h2>
                        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                      </Card>
                    )}
                    {showRawEvents ? (
                      <pre className="text-zinc-900 dark:text-zinc-100 text-xs font-mono whitespace-pre-wrap break-words bg-zinc-900/5 dark:bg-zinc-50/5 rounded-lg p-4 border border-zinc-200 dark:border-zinc-700 min-h-[240px]">
                        {events.length > 0 ? JSON.stringify(events, null, 2) : "No events yet—run a prompt to get started."}
                      </pre>
                    ) : (
                      <EventTimeline events={events} />
                    )}
                  </div>
                </div>
              </Card>

              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75 shadow-sm">
                <div className="px-6">
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Compose a Prompt</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Ask anything, iterate with follow-ups, or reuse a prior turn.
                  </p>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
                  <Textarea
                    id="prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={threadId ? "Ask a follow-up question..." : "E.g., Write a function to calculate factorial"}
                    className="min-h-[140px]"
                    disabled={loading}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={handleRandomPrompt}
                        disabled={loading}
                        title="Drop in a whimsical prompt when you're not sure what to ask."
                      >
                        ✨ Surprise me
                      </Button>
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
                    </div>
                    <Button type="submit" size="sm" disabled={loading || !prompt.trim()}>
                      {loading ? "Processing..." : threadId ? "Continue" : "Send"}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75 shadow-sm">
                <div className="px-6">
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Session Snapshot</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Metadata captured from the most recent run.
                  </p>
                </div>
                <div className="px-6 pb-6 space-y-3 text-xs text-zinc-600 dark:text-zinc-300">
                  {metadata && (
                    <>
                      <div>
                        <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">Auth Method</p>
                        <p className="font-mono text-zinc-800 dark:text-zinc-100">{metadata.auth_method}</p>
                      </div>
                      <div>
                        <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">API Key</p>
                        <p className="font-mono text-zinc-800 dark:text-zinc-100 break-all">
                          {metadata.api_key_prefix}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">Model</p>
                        <p className="font-mono text-zinc-800 dark:text-zinc-100">{metadata.model}</p>
                      </div>
                      <div>
                        <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">Sandbox Mode</p>
                        <p className="font-mono text-zinc-800 dark:text-zinc-100">{metadata.sandbox_mode}</p>
                      </div>
                      <div>
                        <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">SDK Version</p>
                        <p className="font-mono text-zinc-800 dark:text-zinc-100">{metadata.sdk_version}</p>
                      </div>
                    </>
                  )}
                  {threadId && (
                    <div>
                      <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">Thread ID</p>
                      <p className="font-mono text-zinc-800 dark:text-zinc-100 break-all">{threadId}</p>
                    </div>
                  )}
                  <div>
                    <p className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">Events Captured</p>
                    <p className="font-mono text-zinc-800 dark:text-zinc-100">{events.length}</p>
                  </div>
                  {usage && (
                    <div className="grid grid-cols-3 gap-3 text-center font-mono">
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                          In
                        </p>
                        <p className="text-sm text-zinc-900 dark:text-zinc-100">{usage.input_tokens}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                          Cached
                        </p>
                        <p className="text-sm text-zinc-900 dark:text-zinc-100">{usage.cached_input_tokens}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400 font-semibold">
                          Out
                        </p>
                        <p className="text-sm text-zinc-900 dark:text-zinc-100">{usage.output_tokens}</p>
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75 shadow-sm">
                <div className="px-6">
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Event Type Breakdown</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Completed items visualized by category.
                  </p>
                </div>
                <div className="px-6 pb-6 space-y-3">
                  {orderedEventTypes.map((type) => {
                    const count = eventTypeBreakdown[type] ?? 0;
                    const proportion = totalCompletedItems ? Math.min(count / totalCompletedItems, 1) : 0;
                    return (
                      <div key={type}>
                        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-2">
                            <span>{eventTypeGlyph[type]}</span>
                            {eventTypeLabels[type]}
                          </span>
                          <span className="font-mono text-zinc-600 dark:text-zinc-300">{count}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-zinc-200/70 dark:bg-zinc-800/60">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-purple-400 via-indigo-400 to-sky-400 dark:from-purple-500 dark:via-indigo-500 dark:to-sky-500"
                            style={{ width: `${Math.max(proportion * 100, count > 0 ? 8 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {!totalCompletedItems && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Event breakdown appears after the first agent run completes.
                    </p>
                  )}
                </div>
              </Card>

              <Card className="border border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-900/75 shadow-sm">
                <div className="px-6">
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Configuration</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Adjust run preferences and API credentials.
                  </p>
                </div>
                <div className="px-6 pb-6 space-y-4">
                  <div className="rounded-lg border border-purple-200/70 dark:border-purple-500/40 bg-purple-100/40 dark:bg-purple-900/20 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                          Fun Mode
                          <span className="text-base">{funMode ? "🎊" : "🎯"}</span>
                        </p>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                          Sparkles, gradients, and playful stats.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant={funMode ? "default" : "outline"}
                        size="sm"
                        onClick={() => setFunMode((prev) => !prev)}
                        aria-pressed={funMode}
                      >
                        {funMode ? "Disable" : "Let's go"}
                      </Button>
                    </div>
                    {funMode && (
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] text-zinc-700 dark:text-zinc-200">
                        <div className="rounded-lg bg-white/70 dark:bg-zinc-900/50 px-3 py-2 shadow-inner">
                          <p className="font-mono text-sm">{Math.max(events.length, allEvents.length)}</p>
                          <p className="uppercase tracking-wide text-[9px] text-zinc-500 dark:text-zinc-400">
                            Events
                          </p>
                        </div>
                        <div className="rounded-lg bg-white/70 dark:bg-zinc-900/50 px-3 py-2 shadow-inner">
                          <p className="font-mono text-sm">
                            {conversationHistory.length + (finalResponse ? 1 : 0)}
                          </p>
                          <p className="uppercase tracking-wide text-[9px] text-zinc-500 dark:text-zinc-400">
                            Responses
                          </p>
                        </div>
                        <div className="rounded-lg bg-white/70 dark:bg-zinc-900/50 px-3 py-2 shadow-inner">
                          <p className="font-mono text-sm">{usage ? usage.output_tokens : "—"}</p>
                          <p className="uppercase tracking-wide text-[9px] text-zinc-500 dark:text-zinc-400">
                            Output
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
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
                      onChange={(e) =>
                        updateSettings({ ...settings, sandboxMode: e.target.value as Settings["sandboxMode"] })
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                    >
                      <option value="read-only">read-only</option>
                      <option value="workspace-write">workspace-write</option>
                      <option value="danger-full-access">danger-full-access</option>
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                      <input
                        type="checkbox"
                        checked={settings.skipGitRepoCheck}
                        onChange={(e) => updateSettings({ ...settings, skipGitRepoCheck: e.target.checked })}
                        className="h-4 w-4"
                      />
                      skipGitRepoCheck
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                      Current OPENAI_API_KEY
                    </label>
                    <input
                      type="text"
                      value={process.env.OPENAI_API_KEY || ""}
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
                      value={settings.env || ""}
                      onChange={(e) => updateSettings({ ...settings, env: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                      placeholder="sk-..."
                    />
                  </div>
                </div>
              </Card>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
