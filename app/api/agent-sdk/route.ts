import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const {
    prompt,
    model,
    maxTurns,
    permissionMode,
    resume,
    maxThinkingTokens,
    systemPrompt,
    cwd,
    allowedTools,
    disallowedTools,
    env
  } = await request.json();

  if (!prompt) {
    return new Response(
      JSON.stringify({ error: "Prompt is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Set API key if provided
        if (env) {
          process.env.ANTHROPIC_API_KEY = env;
        }

        // Check if API key is available
        if (!process.env.ANTHROPIC_API_KEY) {
          throw new Error("ANTHROPIC_API_KEY is not set. Please provide an API key in the settings.");
        }

        const options: any = {
          model: model || "claude-sonnet-4-5",
          maxTurns: maxTurns || 10,
          permissionMode: permissionMode || "bypassPermissions",
          includePartialMessages: true,
        };

        if (resume) options.resume = resume;
        if (maxThinkingTokens) options.maxThinkingTokens = maxThinkingTokens;
        if (systemPrompt) options.customSystemPrompt = systemPrompt;
        if (cwd) options.cwd = cwd;
        if (allowedTools) options.allowedTools = allowedTools.split(',').map((t: string) => t.trim()).filter(Boolean);
        if (disallowedTools) options.disallowedTools = disallowedTools.split(',').map((t: string) => t.trim()).filter(Boolean);

        // Send initial metadata
        const metadata = {
          type: "metadata",
          sdk: "agent-sdk",
          version: "0.1.27",
          model: options.model,
          permissionMode: options.permissionMode,
          resuming: !!resume,
        };

        controller.enqueue(encoder.encode(JSON.stringify(metadata) + "\n"));

        // Dynamic import to ensure API key is set before SDK initializes
        const { query } = await import("@anthropic-ai/claude-agent-sdk");

        const result = query({ prompt, options });
        if (!result) {
          throw new Error("Query function returned undefined. Check if ANTHROPIC_API_KEY is set.");
        }

        for await (const message of result) {
          const data = JSON.stringify(message) + "\n";
          controller.enqueue(encoder.encode(data));
        }

        controller.close();
      } catch (error) {
        const errorData = JSON.stringify({
          type: "error",
          message: error instanceof Error ? error.message : "An error occurred",
        }) + "\n";
        controller.enqueue(encoder.encode(errorData));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
