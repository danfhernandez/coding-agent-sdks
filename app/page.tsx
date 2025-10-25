"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";

type ThreadEvent = {
  type: string;
  [key: string]: any;
};

type Usage = {
  input_tokens: number;
  cached_input_tokens: number;
  output_tokens: number;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<ThreadEvent[]>([]);
  const [finalResponse, setFinalResponse] = useState<string>("");
  const [usage, setUsage] = useState<Usage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setEvents([]);
    setFinalResponse("");
    setUsage(null);

    try {
      const res = await fetch("/api/codex", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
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
              setEvents((prev) => [...prev, event]);

              // Extract final response from agent_message items
              if (event.type === "item.completed" && event.item?.type === "agent_message") {
                setFinalResponse(event.item.text);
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
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-900 dark:to-black p-8">
      <main className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-zinc-900 dark:text-zinc-50">
          OpenAI Codex SDK Playground
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4 mb-8">
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium mb-2 text-zinc-700 dark:text-zinc-300">
              Enter your prompt
            </label>
            <Textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="E.g., Write a function to calculate factorial"
              className="min-h-[120px]"
              disabled={loading}
            />
          </div>
          <Button type="submit" disabled={loading || !prompt.trim()}>
            {loading ? "Processing..." : "Submit"}
          </Button>
        </form>

        {error && (
          <Card className="p-6 mb-8 bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
            <h2 className="text-lg font-semibold mb-2 text-red-900 dark:text-red-100">Error</h2>
            <p className="text-red-700 dark:text-red-300">{error}</p>
          </Card>
        )}

        {(events.length > 0 || finalResponse) && (
          <div className="space-y-6">
            {finalResponse && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
                  Final Response
                </h2>
                <div className="prose dark:prose-invert max-w-none">
                  <pre className="bg-zinc-100 dark:bg-zinc-800 p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                    {finalResponse}
                  </pre>
                </div>
              </Card>
            )}

            {usage && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
                  Usage Statistics
                </h2>
                <div className="bg-zinc-100 dark:bg-zinc-800 p-4 rounded-lg">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-zinc-600 dark:text-zinc-400">Input tokens:</span>
                      <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-50">
                        {usage.input_tokens}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-600 dark:text-zinc-400">Cached tokens:</span>
                      <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-50">
                        {usage.cached_input_tokens}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-600 dark:text-zinc-400">Output tokens:</span>
                      <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-50">
                        {usage.output_tokens}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
                Event Stream ({events.length} events)
              </h2>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {events.map((event, index) => (
                  <div
                    key={index}
                    className="bg-zinc-100 dark:bg-zinc-800 p-3 rounded-lg border border-zinc-200 dark:border-zinc-700"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {event.type}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        #{index + 1}
                      </span>
                    </div>
                    <pre className="text-xs overflow-x-auto text-zinc-700 dark:text-zinc-300">
                      {JSON.stringify(event, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
                Complete Raw Events JSON
              </h2>
              <pre className="bg-zinc-100 dark:bg-zinc-800 p-4 rounded-lg overflow-x-auto text-xs max-h-[400px] overflow-y-auto">
                {JSON.stringify(events, null, 2)}
              </pre>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
