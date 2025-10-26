"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Settings, ArrowUp, Sparkles } from "lucide-react";
import { HeaderNav } from "@/components/header-nav";

type CodexSettings = {
  model: string;
  sandboxMode: "read-only" | "workspace-write" | "danger-full-access";
  skipGitRepoCheck: boolean;
  env: string;
};

type AgentSettings = {
  model: string;
  maxTurns: number;
  permissionMode: "default" | "acceptEdits" | "bypassPermissions" | "plan";
  maxThinkingTokens: number;
  systemPrompt: string;
  cwd: string;
  allowedTools: string;
  disallowedTools: string;
  env: string;
};

type ClaudeCodeSettings = {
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

type SDKOutput = {
  messages: any[];
  loading: boolean;
  error: string | null;
};

export default function ComparePage() {
  const [prompt, setPrompt] = useState("");
  const [showCodexSettings, setShowCodexSettings] = useState(false);
  const [showAgentSettings, setShowAgentSettings] = useState(false);
  const [showClaudeCodeSettings, setShowClaudeCodeSettings] = useState(false);

  const [codexOutput, setCodexOutput] = useState<SDKOutput>({
    messages: [],
    loading: false,
    error: null,
  });

  const [agentOutput, setAgentOutput] = useState<SDKOutput>({
    messages: [],
    loading: false,
    error: null,
  });

  const [claudeCodeOutput, setClaudeCodeOutput] = useState<SDKOutput>({
    messages: [],
    loading: false,
    error: null,
  });

  const [summary, setSummary] = useState<string>("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState("");
  const [followUpLoading, setFollowUpLoading] = useState(false);

  const analysisContentRef = useRef<HTMLDivElement>(null);
  const codexOutputRef = useRef<HTMLDivElement>(null);
  const agentOutputRef = useRef<HTMLDivElement>(null);
  const claudeCodeOutputRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when summary changes
  useEffect(() => {
    if (analysisContentRef.current && summary) {
      analysisContentRef.current.scrollTop = analysisContentRef.current.scrollHeight;
    }
  }, [summary]);

  // Auto-scroll SDK output areas
  useEffect(() => {
    if (codexOutputRef.current && codexOutput.messages.length > 0) {
      codexOutputRef.current.scrollTop = codexOutputRef.current.scrollHeight;
    }
  }, [codexOutput.messages]);

  useEffect(() => {
    if (agentOutputRef.current && agentOutput.messages.length > 0) {
      agentOutputRef.current.scrollTop = agentOutputRef.current.scrollHeight;
    }
  }, [agentOutput.messages]);

  useEffect(() => {
    if (claudeCodeOutputRef.current && claudeCodeOutput.messages.length > 0) {
      claudeCodeOutputRef.current.scrollTop = claudeCodeOutputRef.current.scrollHeight;
    }
  }, [claudeCodeOutput.messages]);

  const [codexSettings, setCodexSettings] = useState<CodexSettings>(() => {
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

  const [agentSettings, setAgentSettings] = useState<AgentSettings>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("agent-sdk-settings");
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
      maxThinkingTokens: 10000,
      systemPrompt: "",
      cwd: "",
      allowedTools: "",
      disallowedTools: "",
      env: "",
    };
  });

  const [claudeCodeSettings, setClaudeCodeSettings] = useState<ClaudeCodeSettings>(() => {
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

  const updateCodexSettings = (newSettings: CodexSettings) => {
    setCodexSettings(newSettings);
    if (typeof window !== "undefined") {
      localStorage.setItem("codex-settings", JSON.stringify(newSettings));
    }
  };

  const updateAgentSettings = (newSettings: AgentSettings) => {
    setAgentSettings(newSettings);
    if (typeof window !== "undefined") {
      localStorage.setItem("agent-sdk-settings", JSON.stringify(newSettings));
    }
  };

  const updateClaudeCodeSettings = (newSettings: ClaudeCodeSettings) => {
    setClaudeCodeSettings(newSettings);
    if (typeof window !== "undefined") {
      localStorage.setItem("claude-code-settings", JSON.stringify(newSettings));
    }
  };

  const runCodex = async (currentPrompt: string): Promise<any[]> => {
    setCodexOutput({ messages: [], loading: true, error: null });

    try {
      const res = await fetch("/api/codex", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          model: codexSettings.model,
          sandboxMode: codexSettings.sandboxMode,
          skipGitRepoCheck: codexSettings.skipGitRepoCheck,
          apiKey: codexSettings.env || undefined,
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
      const messages: any[] = [];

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
              if (event.type !== "metadata") {
                messages.push(event);
                setCodexOutput((prev) => ({ ...prev, messages: [...messages] }));
              }
            } catch (parseError) {
              console.error("Failed to parse event:", line, parseError);
            }
          }
        }
      }
      setCodexOutput((prev) => ({ ...prev, loading: false }));
      return messages;
    } catch (err) {
      setCodexOutput({
        messages: [],
        loading: false,
        error: err instanceof Error ? err.message : "An error occurred",
      });
      return [];
    }
  };

  const runAgentSDK = async (currentPrompt: string): Promise<any[]> => {
    setAgentOutput({ messages: [], loading: true, error: null });

    try {
      const res = await fetch("/api/agent-sdk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          model: agentSettings.model,
          maxTurns: agentSettings.maxTurns,
          permissionMode: agentSettings.permissionMode,
          maxThinkingTokens: agentSettings.maxThinkingTokens,
          systemPrompt: agentSettings.systemPrompt || undefined,
          cwd: agentSettings.cwd || undefined,
          allowedTools: agentSettings.allowedTools || undefined,
          disallowedTools: agentSettings.disallowedTools || undefined,
          env: agentSettings.env || undefined,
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
      const messages: any[] = [];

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
              if (message.type !== "metadata" && message.type !== "sdk_system") {
                messages.push(message);
                setAgentOutput((prev) => ({ ...prev, messages: [...messages] }));
              }
            } catch (parseError) {
              console.error("Failed to parse message:", line, parseError);
            }
          }
        }
      }
      setAgentOutput((prev) => ({ ...prev, loading: false }));
      return messages;
    } catch (err) {
      setAgentOutput({
        messages: [],
        loading: false,
        error: err instanceof Error ? err.message : "An error occurred",
      });
      return [];
    }
  };

  const runClaudeCode = async (currentPrompt: string): Promise<any[]> => {
    setClaudeCodeOutput({ messages: [], loading: true, error: null });

    try {
      const res = await fetch("/api/claude-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          model: claudeCodeSettings.model,
          maxTurns: claudeCodeSettings.maxTurns,
          permissionMode: claudeCodeSettings.permissionMode,
          customSystemPrompt: claudeCodeSettings.customSystemPrompt || undefined,
          appendSystemPrompt: claudeCodeSettings.appendSystemPrompt || undefined,
          cwd: claudeCodeSettings.cwd || undefined,
          maxThinkingTokens: claudeCodeSettings.maxThinkingTokens || undefined,
          allowedTools: claudeCodeSettings.allowedTools || undefined,
          disallowedTools: claudeCodeSettings.disallowedTools || undefined,
          env: claudeCodeSettings.env || undefined,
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
      const messages: any[] = [];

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
              if (message.type !== "metadata" && message.type !== "sdk_system") {
                messages.push(message);
                setClaudeCodeOutput((prev) => ({ ...prev, messages: [...messages] }));
              }
            } catch (parseError) {
              console.error("Failed to parse message:", line, parseError);
            }
          }
        }
      }
      setClaudeCodeOutput((prev) => ({ ...prev, loading: false }));
      return messages;
    } catch (err) {
      setClaudeCodeOutput({
        messages: [],
        loading: false,
        error: err instanceof Error ? err.message : "An error occurred",
      });
      return [];
    }
  };

  const generateSummary = async (codexMsgs: any[], agentMsgs: any[], claudeCodeMsgs: any[], userPrompt: string) => {
    setSummaryLoading(true);
    setSummaryError(null);
    setSummary("");
    setShowAnalysisModal(true);

    try {
      const res = await fetch("/api/analyze-differences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: userPrompt,
          codexOutput: codexMsgs,
          agentOutput: agentMsgs,
          claudeCodeOutput: claudeCodeMsgs,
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
      const initialHeader = "# Initial Analysis\n\n";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        setSummary(initialHeader + buffer);
      }

      setSummaryLoading(false);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : "An error occurred");
      setSummaryLoading(false);
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleFollowUpQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpQuestion.trim()) return;

    setFollowUpLoading(true);
    const question = followUpQuestion;
    const currentSummary = summary; // Capture current summary before state updates
    setFollowUpQuestion("");

    try {
      // Add separator and question header before follow-up answer
      setSummary(prev => prev + `\n\n---\n\n# ${question}\n\n`);

      const res = await fetch("/api/analyze-differences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: question,
          previousAnalysis: currentSummary,
          codexOutput: codexOutput.messages,
          agentOutput: agentOutput.messages,
          claudeCodeOutput: claudeCodeOutput.messages,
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
      const questionHeader = currentSummary + `\n\n---\n\n# ${question}\n\n`;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        setSummary(questionHeader + buffer);
      }

      setFollowUpLoading(false);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : "An error occurred");
      setFollowUpLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentPrompt = prompt;

    // Clear previous summary
    setSummary("");
    setSummaryError(null);
    setShowRawMarkdown(false);
    setCopied(false);
    setFollowUpQuestion("");
    setFollowUpLoading(false);

    // Run all three SDKs in parallel and collect their outputs
    const [codexMsgs, agentMsgs, claudeCodeMsgs] = await Promise.all([
      runCodex(currentPrompt),
      runAgentSDK(currentPrompt),
      runClaudeCode(currentPrompt),
    ]);

    // After all complete, generate summary
    generateSummary(codexMsgs, agentMsgs, claudeCodeMsgs, currentPrompt);
  };

  const anyLoading = codexOutput.loading || agentOutput.loading || claudeCodeOutput.loading;

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-zinc-900">
      <HeaderNav currentSDK="codex" />

      <div className="flex-1 flex flex-col overflow-hidden p-8 gap-6">
        {/* Three SDK Output Areas */}
        <div className="flex-1 grid grid-cols-3 gap-6 min-h-0">
          {/* Codex SDK */}
          <div className="flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Codex SDK
                </h2>
                {codexOutput.loading && (
                  <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 text-sm">
                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-zinc-400 border-t-transparent"></div>
                    <span>Running...</span>
                  </div>
                )}
              </div>
              <Button
                onClick={() => setShowCodexSettings(true)}
                variant="outline"
                size="sm"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
            <div ref={codexOutputRef} className="flex-1 overflow-auto border border-zinc-300 dark:border-zinc-700 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-4">
              {codexOutput.error && (
                <div className="text-red-600 dark:text-red-400 mb-2">
                  Error: {codexOutput.error}
                </div>
              )}
              {codexOutput.messages.length > 0 && (
                <pre className="text-zinc-900 dark:text-zinc-100 text-xs font-mono whitespace-pre-wrap break-words">
                  {JSON.stringify(codexOutput.messages, null, 2)}
                </pre>
              )}
            </div>
          </div>

          {/* Agent SDK */}
          <div className="flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Agent SDK
                </h2>
                {agentOutput.loading && (
                  <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 text-sm">
                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-zinc-400 border-t-transparent"></div>
                    <span>Running...</span>
                  </div>
                )}
              </div>
              <Button
                onClick={() => setShowAgentSettings(true)}
                variant="outline"
                size="sm"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
            <div ref={agentOutputRef} className="flex-1 overflow-auto border border-zinc-300 dark:border-zinc-700 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-4">
              {agentOutput.error && (
                <div className="text-red-600 dark:text-red-400 mb-2">
                  Error: {agentOutput.error}
                </div>
              )}
              {agentOutput.messages.length > 0 && (
                <pre className="text-zinc-900 dark:text-zinc-100 text-xs font-mono whitespace-pre-wrap break-words">
                  {JSON.stringify(agentOutput.messages, null, 2)}
                </pre>
              )}
            </div>
          </div>

          {/* Claude Code SDK */}
          <div className="flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Claude Code SDK
                </h2>
                {claudeCodeOutput.loading && (
                  <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 text-sm">
                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-zinc-400 border-t-transparent"></div>
                    <span>Running...</span>
                  </div>
                )}
              </div>
              <Button
                onClick={() => setShowClaudeCodeSettings(true)}
                variant="outline"
                size="sm"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
            <div ref={claudeCodeOutputRef} className="flex-1 overflow-auto border border-zinc-300 dark:border-zinc-700 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-4">
              {claudeCodeOutput.error && (
                <div className="text-red-600 dark:text-red-400 mb-2">
                  Error: {claudeCodeOutput.error}
                </div>
              )}
              {claudeCodeOutput.messages.length > 0 && (
                <pre className="text-zinc-900 dark:text-zinc-100 text-xs font-mono whitespace-pre-wrap break-words">
                  {JSON.stringify(claudeCodeOutput.messages, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* Shared Input */}
        <div className="flex-shrink-0 relative">
          <form onSubmit={handleSubmit} className="mx-auto" style={{ maxWidth: '500px' }}>
            <div className="relative">
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (prompt.trim() && !anyLoading) {
                      handleSubmit(e as any);
                    }
                  }
                }}
                placeholder="Enter a prompt to test across all three SDKs..."
                className="min-h-[100px] pr-24"
                disabled={anyLoading}
              />
              <div className="absolute bottom-2 right-2">
                <Button type="submit" size="sm" disabled={anyLoading || !prompt.trim()}>
                  {anyLoading ? (
                    <div className="flex gap-0.5">
                      <div className="w-1 h-1 bg-current rounded-full" style={{ animation: 'bounce 1.4s ease-in-out 0s infinite' }}></div>
                      <div className="w-1 h-1 bg-current rounded-full" style={{ animation: 'bounce 1.4s ease-in-out 0.2s infinite' }}></div>
                      <div className="w-1 h-1 bg-current rounded-full" style={{ animation: 'bounce 1.4s ease-in-out 0.4s infinite' }}></div>
                      <style jsx>{`
                        @keyframes bounce {
                          0%, 80%, 100% {
                            transform: translateY(0);
                          }
                          40% {
                            transform: translateY(-4px);
                          }
                        }
                      `}</style>
                    </div>
                  ) : (
                    <ArrowUp className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </form>
          {(summary || summaryLoading) && (
            <div className="absolute bottom-2 right-0">
              <Button
                onClick={() => setShowAnalysisModal(true)}
                variant="outline"
                size="sm"
                className="flex items-center gap-1.5"
              >
                {summaryLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-zinc-400 border-t-transparent"></div>
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Analysis</span>
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Settings Modals */}
      {showCodexSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowCodexSettings(false)}>
          <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 max-w-md w-full max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
              Codex SDK Settings
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  model
                </label>
                <input
                  type="text"
                  value={codexSettings.model}
                  onChange={(e) => updateCodexSettings({ ...codexSettings, model: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  sandboxMode
                </label>
                <select
                  value={codexSettings.sandboxMode}
                  onChange={(e) => updateCodexSettings({ ...codexSettings, sandboxMode: e.target.value as any })}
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
                    checked={codexSettings.skipGitRepoCheck}
                    onChange={(e) => updateCodexSettings({ ...codexSettings, skipGitRepoCheck: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                    skipGitRepoCheck
                  </span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  Override OPENAI_API_KEY
                </label>
                <input
                  type="text"
                  value={codexSettings.env}
                  onChange={(e) => updateCodexSettings({ ...codexSettings, env: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="sk-..."
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => setShowCodexSettings(false)} size="sm">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {showAgentSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowAgentSettings(false)}>
          <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 max-w-md w-full max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
              Agent SDK Settings
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  model
                </label>
                <input
                  type="text"
                  value={agentSettings.model}
                  onChange={(e) => updateAgentSettings({ ...agentSettings, model: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  permissionMode
                </label>
                <select
                  value={agentSettings.permissionMode}
                  onChange={(e) => updateAgentSettings({ ...agentSettings, permissionMode: e.target.value as any })}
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
                  value={agentSettings.maxTurns}
                  onChange={(e) => updateAgentSettings({ ...agentSettings, maxTurns: parseInt(e.target.value) || 10 })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  maxThinkingTokens
                </label>
                <input
                  type="number"
                  value={agentSettings.maxThinkingTokens}
                  onChange={(e) => updateAgentSettings({ ...agentSettings, maxThinkingTokens: parseInt(e.target.value) || 10000 })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  cwd
                </label>
                <input
                  type="text"
                  value={agentSettings.cwd}
                  onChange={(e) => updateAgentSettings({ ...agentSettings, cwd: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="/path/to/project"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  Override ANTHROPIC_API_KEY
                </label>
                <input
                  type="text"
                  value={agentSettings.env}
                  onChange={(e) => updateAgentSettings({ ...agentSettings, env: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="sk-ant-..."
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => setShowAgentSettings(false)} size="sm">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {showClaudeCodeSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowClaudeCodeSettings(false)}>
          <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 max-w-md w-full max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
              Claude Code SDK Settings
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  model
                </label>
                <input
                  type="text"
                  value={claudeCodeSettings.model}
                  onChange={(e) => updateClaudeCodeSettings({ ...claudeCodeSettings, model: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  permissionMode
                </label>
                <select
                  value={claudeCodeSettings.permissionMode}
                  onChange={(e) => updateClaudeCodeSettings({ ...claudeCodeSettings, permissionMode: e.target.value as any })}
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
                  value={claudeCodeSettings.maxTurns}
                  onChange={(e) => updateClaudeCodeSettings({ ...claudeCodeSettings, maxTurns: parseInt(e.target.value) || 10 })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  maxThinkingTokens
                </label>
                <input
                  type="number"
                  value={claudeCodeSettings.maxThinkingTokens}
                  onChange={(e) => updateClaudeCodeSettings({ ...claudeCodeSettings, maxThinkingTokens: parseInt(e.target.value) || 10000 })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  cwd
                </label>
                <input
                  type="text"
                  value={claudeCodeSettings.cwd}
                  onChange={(e) => updateClaudeCodeSettings({ ...claudeCodeSettings, cwd: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="/path/to/project"
                />
              </div>
              <div>
                <label className="block text-xs font-mono mb-1 text-zinc-600 dark:text-zinc-400">
                  Override ANTHROPIC_API_KEY
                </label>
                <input
                  type="text"
                  value={claudeCodeSettings.env}
                  onChange={(e) => updateClaudeCodeSettings({ ...claudeCodeSettings, env: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono border rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                  placeholder="sk-ant-..."
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => setShowClaudeCodeSettings(false)} size="sm">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Modal */}
      {showAnalysisModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 dark:bg-black/40 flex items-center justify-center z-50 p-8" onClick={() => setShowAnalysisModal(false)}>
          <div className="bg-white dark:bg-zinc-900 rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-6 pb-4 border-b border-zinc-300 dark:border-zinc-700">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                  SDK Comparison Analysis
                </h3>
                {summaryLoading && (
                  <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 text-sm">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-zinc-400 border-t-transparent"></div>
                    <span>Analyzing...</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setShowRawMarkdown(!showRawMarkdown)}
                  variant="outline"
                  size="sm"
                  disabled={!summary}
                >
                  {showRawMarkdown ? "View Rendered" : "View Raw"}
                </Button>
                <Button
                  onClick={handleCopyMarkdown}
                  variant="outline"
                  size="sm"
                  disabled={!summary}
                >
                  {copied ? "Copied!" : "Copy"}
                </Button>
                <Button onClick={() => setShowAnalysisModal(false)} variant="outline" size="sm">
                  Close
                </Button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div ref={analysisContentRef} className="flex-1 overflow-auto p-6">
              {summaryError && (
                <div className="text-red-600 dark:text-red-400 mb-4">
                  Error: {summaryError}
                </div>
              )}

              {summary && (
                <div>
                  {showRawMarkdown ? (
                    <pre className="bg-zinc-100 dark:bg-zinc-800 p-4 rounded-lg overflow-auto text-sm font-mono text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap">
                      {summary}
                    </pre>
                  ) : (
                    <div className="text-zinc-900 dark:text-zinc-100 text-sm prose dark:prose-invert max-w-none">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeRaw]}
                        components={{
                          h1: ({node, ...props}) => <h1 className="text-lg font-bold mt-6 mb-3 text-zinc-900 dark:text-zinc-50 first:mt-0" {...props} />,
                          h2: ({node, ...props}) => <h2 className="text-base font-bold mt-4 mb-2 text-zinc-900 dark:text-zinc-50" {...props} />,
                          h3: ({node, ...props}) => <h3 className="text-sm font-semibold mt-3 mb-2 text-zinc-900 dark:text-zinc-50" {...props} />,
                          ul: ({node, ...props}) => <ul className="list-disc list-outside mb-3 space-y-1 ml-5 text-sm" {...props} />,
                          ol: ({node, ...props}) => <ol className="list-decimal list-outside mb-3 space-y-1 ml-5 text-sm" {...props} />,
                          li: ({node, ...props}) => <li className="text-sm" {...props} />,
                          p: ({node, ...props}) => <p className="mb-3 text-sm leading-relaxed" {...props} />,
                          strong: ({node, ...props}) => <strong className="font-semibold text-zinc-900 dark:text-zinc-50" {...props} />,
                          code: ({node, inline, ...props}: any) =>
                            inline ?
                              <code className="inline bg-zinc-200 dark:bg-zinc-700 px-1 py-0.5 rounded text-xs font-mono" {...props} /> :
                              <code className="block bg-zinc-200 dark:bg-zinc-700 p-2 rounded text-xs font-mono overflow-x-auto mb-3" {...props} />,
                          table: ({node, ...props}) => <table className="w-full border-collapse mb-3 text-sm" {...props} />,
                          th: ({node, ...props}) => <th className="border border-zinc-300 dark:border-zinc-600 px-2 py-1 bg-zinc-100 dark:bg-zinc-700 font-semibold text-left text-sm" {...props} />,
                          td: ({node, ...props}) => <td className="border border-zinc-300 dark:border-zinc-600 px-2 py-1 text-sm" {...props} />,
                        }}
                      >
                        {summary}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sticky Footer with Follow-up Input */}
            {summary && !summaryLoading && (
              <div className="border-t border-zinc-300 dark:border-zinc-700 p-6 pt-4 bg-white dark:bg-zinc-900">
                <form onSubmit={handleFollowUpQuestion}>
                  <div className="relative">
                    <Textarea
                      value={followUpQuestion}
                      onChange={(e) => setFollowUpQuestion(e.target.value)}
                      placeholder="Ask a follow-up question about the analysis..."
                      className="min-h-[60px] pr-24 text-sm"
                      disabled={followUpLoading}
                    />
                    <div className="absolute bottom-2 right-2">
                      <Button type="submit" size="sm" disabled={followUpLoading || !followUpQuestion.trim()}>
                        {followUpLoading ? "Asking..." : <ArrowUp className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
