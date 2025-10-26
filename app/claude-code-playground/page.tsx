"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { HeaderNav } from "@/components/header-nav";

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
  env: string;
};

type Metadata = {
  sdk: string;
  version: string;
  model: string;
  permissionMode: string;
  resuming: boolean;
};

export default function ClaudeCodePlayground() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<SDKMessage[]>([]);
  const [allMessages, setAllMessages] = useState<SDKMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<Metadata | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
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
      env: "",
    };
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (outputRef.current && messages.length > 0) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [messages]);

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
    setMetadata(null);
    setPrompt("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const currentPrompt = prompt;
    setMessages([]);

    try {
      console.log("Settings:", { ...settings, env: settings.env ? `${settings.env.substring(0, 20)}...` : settings.env });
      console.log("Sending API key:", settings.env ? `${settings.env.substring(0, 20)}...` : 'undefined or empty string');
      console.log("Will send env as:", settings.env || undefined);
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
          env: settings.env || undefined,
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

              // Handle metadata separately
              if (message.type === "metadata") {
                setMetadata(message);
              } else if (message.type === "sdk_system" && message.sessionId) {
                // Extract session ID from sdk_system message
                setSessionId(message.sessionId);
              } else {
                // Only add non-system/non-metadata messages to the display
                setMessages((prev) => [...prev, message]);
              }

              setAllMessages((prev) => [...prev, message]);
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
    <div className="flex flex-col h-screen bg-white dark:bg-zinc-900">
      <HeaderNav currentSDK="claude-code" />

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
                      SDK
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.sdk}
                    </span>
                  </div>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      Version
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.version}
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
                      Permission Mode
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.permissionMode}
                    </span>
                  </div>
                  <div>
                    <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                      Resuming
                    </label>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {metadata.resuming ? "Yes" : "No"}
                    </span>
                  </div>
                </>
              )}
              {sessionId && (
                <div>
                  <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    Session ID
                  </label>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                    {sessionId}
                  </span>
                </div>
              )}
              {mounted && settings.env && (
                <div>
                  <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    API Key
                  </label>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all text-xs">
                    {settings.env.substring(0, 20)}...
                  </span>
                </div>
              )}
              {messages.length > 0 && (
                <div>
                  <label className="block font-mono font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    Messages
                  </label>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300">
                    {messages.length}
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

              {messages.length > 0 && (
                <pre className="text-zinc-900 dark:text-zinc-100 p-4 text-xs h-full font-mono whitespace-pre-wrap break-words">
                  {JSON.stringify(messages, null, 2)}
                </pre>
              )}
            </div>

            {/* Chat input */}
            <form onSubmit={handleSubmit} className="flex-shrink-0">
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

          {/* Right - Settings */}
          <div className="w-1/4 flex flex-col min-h-0">
            <div className="mb-4 flex-shrink-0">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Settings</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">Claude Code SDK v2.0.0</p>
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
                  permissionMode
                </label>
                <select
                  value={settings.permissionMode}
                  onChange={(e) => updateSettings({ ...settings, permissionMode: e.target.value as any })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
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
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="Additional context..."
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  Current ANTHROPIC_API_KEY
                </label>
                <input
                  type="text"
                  value={process.env.ANTHROPIC_API_KEY || ''}
                  readOnly
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700"
                  placeholder="Not set"
                />
              </div>

              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  Override ANTHROPIC_API_KEY
                </label>
                <input
                  type="text"
                  value={settings.env || ''}
                  onChange={(e) => updateSettings({ ...settings, env: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="sk-ant-..."
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
