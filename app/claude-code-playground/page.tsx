"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { SDKHeader } from "@/components/sdk-header";

type SDKMessage = {
  type: string;
  [key: string]: any;
};

type Settings = {
  model: string;
  maxTurns: number;
  permissionMode: "default" | "acceptEdits" | "bypassPermissions" | "plan";
  customSystemPrompt: string;
  appendSystemPrompt: string;
  cwd: string;
  maxThinkingTokens: number;
  allowedTools: string;
  disallowedTools: string;
};

export default function ClaudeCodePlayground() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<SDKMessage[]>([]);
  const [allMessages, setAllMessages] = useState<SDKMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("claude-code-settings");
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
      maxTurns: 10,
      permissionMode: "bypassPermissions",
      customSystemPrompt: "",
      appendSystemPrompt: "",
      cwd: "",
      maxThinkingTokens: 10000,
      allowedTools: "",
      disallowedTools: "",
    };
  });

  const updateSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    if (typeof window !== "undefined") {
      localStorage.setItem("claude-code-settings", JSON.stringify(newSettings));
    }
  };

  const handleNewConversation = () => {
    setSessionId(null);
    setMessages([]);
    setAllMessages([]);
    setPrompt("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const currentPrompt = prompt;
    setMessages([]);

    try {
      const res = await fetch("/api/claude-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          model: settings.model,
          maxTurns: settings.maxTurns,
          permissionMode: settings.permissionMode,
          resume: sessionId,
          customSystemPrompt: settings.customSystemPrompt || undefined,
          appendSystemPrompt: settings.appendSystemPrompt || undefined,
          cwd: settings.cwd || undefined,
          maxThinkingTokens: settings.maxThinkingTokens || undefined,
          allowedTools: settings.allowedTools || undefined,
          disallowedTools: settings.disallowedTools || undefined,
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
              const message = JSON.parse(line);
              setMessages((prev) => [...prev, message]);
              setAllMessages((prev) => [...prev, message]);

              // Extract session ID from sdk_system message
              if (message.type === "sdk_system" && message.sessionId) {
                setSessionId(message.sessionId);
              }
            } catch (parseError) {
              console.error("Failed to parse message:", line, parseError);
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
      setPrompt("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-900 dark:to-black">
      <div className="sticky top-0 z-10 bg-zinc-50 dark:bg-zinc-900 pt-6 pb-2 px-8">
        <SDKHeader
          currentSDK="claude-code"
          currentView="playground"
          title="Claude Code SDK"
          version="@anthropic-ai/claude-code v2.0.0"
        />
      </div>

      <div className="fixed inset-0 top-[110px] flex">
        {/* Left 2/3 - Output and Chat */}
        <div className="w-2/3 flex flex-col px-8">
          {/* Output area - scrollable, takes remaining space */}
          <div className="flex-1 overflow-auto mb-4 min-h-0">
              {error && (
                <Card className="p-6 mb-4 bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
                  <h2 className="text-lg font-semibold mb-2 text-red-900 dark:text-red-100">Error</h2>
                  <p className="text-red-700 dark:text-red-300">{error}</p>
                </Card>
              )}

              {messages.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      SDK Messages ({messages.length})
                    </h2>
                    {sessionId && (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                        Session: {sessionId.slice(0, 8)}...
                      </span>
                    )}
                  </div>
                  <pre className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 p-4 rounded-lg overflow-x-auto text-xs max-h-[600px] overflow-y-auto font-mono">
                    {JSON.stringify(messages, null, 2)}
                  </pre>
                </div>
              )}
            </div>

          {/* Chat input - sticky at bottom of left area */}
          <form onSubmit={handleSubmit} className="flex-shrink-0 pb-8">
            <div className="relative">
              <Textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={sessionId ? "Continue the conversation..." : "E.g., List files in the current directory"}
                className="min-h-[120px] pr-24"
                disabled={loading}
              />
              <div className="absolute bottom-2 right-2 flex gap-2">
                {sessionId && (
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
                  {loading ? "Processing..." : sessionId ? "Continue" : "Send"}
                </Button>
              </div>
            </div>
          </form>
        </div>

        {/* Right 1/3 - Settings */}
        <div className="w-1/3 overflow-auto px-8 py-4">
          <h3 className="text-sm font-semibold mb-4 text-zinc-900 dark:text-zinc-50">Settings</h3>
          <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  model
                </label>
                <input
                  type="text"
                  value={settings.model}
                  onChange={(e) => updateSettings({ ...settings, model: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="claude-sonnet-4-5"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  permissionMode
                </label>
                <select
                  value={settings.permissionMode}
                  onChange={(e) => updateSettings({ ...settings, permissionMode: e.target.value as any })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                >
                  <option value="default">default</option>
                  <option value="acceptEdits">acceptEdits</option>
                  <option value="bypassPermissions">bypassPermissions</option>
                  <option value="plan">plan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  maxTurns
                </label>
                <input
                  type="number"
                  value={settings.maxTurns}
                  onChange={(e) => updateSettings({ ...settings, maxTurns: parseInt(e.target.value) || 10 })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  min="1"
                  max="100"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  cwd
                </label>
                <input
                  type="text"
                  value={settings.cwd}
                  onChange={(e) => updateSettings({ ...settings, cwd: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="/path/to/project"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  maxThinkingTokens
                </label>
                <input
                  type="number"
                  value={settings.maxThinkingTokens}
                  onChange={(e) => updateSettings({ ...settings, maxThinkingTokens: parseInt(e.target.value) || 10000 })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  min="0"
                  step="1000"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  allowedTools
                </label>
                <input
                  type="text"
                  value={settings.allowedTools}
                  onChange={(e) => updateSettings({ ...settings, allowedTools: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="Bash,Edit,Read"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  disallowedTools
                </label>
                <input
                  type="text"
                  value={settings.disallowedTools}
                  onChange={(e) => updateSettings({ ...settings, disallowedTools: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="WebSearch,Bash"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  customSystemPrompt
                </label>
                <input
                  type="text"
                  value={settings.customSystemPrompt}
                  onChange={(e) => updateSettings({ ...settings, customSystemPrompt: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="You are a helpful assistant"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  appendSystemPrompt
                </label>
                <input
                  type="text"
                  value={settings.appendSystemPrompt}
                  onChange={(e) => updateSettings({ ...settings, appendSystemPrompt: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="Additional context..."
                />
              </div>
            </div>
        </div>
      </div>
    </div>
  );
}
