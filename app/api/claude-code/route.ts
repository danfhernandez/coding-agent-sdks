import { NextRequest } from "next/server";
import { query } from "@anthropic-ai/claude-code";

export async function POST(request: NextRequest) {
  const {
    prompt,
    model,
    maxTurns,
    permissionMode,
    resume,
    customSystemPrompt,
    appendSystemPrompt,
    cwd,
    maxThinkingTokens,
    allowedTools,
    disallowedTools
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
        const options: any = {
          model: model || "claude-sonnet-4-5",
          maxTurns: maxTurns || 10,
          permissionMode: permissionMode || "bypassPermissions",
          includePartialMessages: true,
        };

        if (resume) options.resume = resume;
        if (customSystemPrompt) options.customSystemPrompt = customSystemPrompt;
        if (appendSystemPrompt) options.appendSystemPrompt = appendSystemPrompt;
        if (cwd) options.cwd = cwd;
        if (maxThinkingTokens) options.maxThinkingTokens = maxThinkingTokens;
        if (allowedTools) options.allowedTools = allowedTools.split(',').map((t: string) => t.trim()).filter(Boolean);
        if (disallowedTools) options.disallowedTools = disallowedTools.split(',').map((t: string) => t.trim()).filter(Boolean);

        // Send initial metadata
        const metadata = {
          type: "metadata",
          sdk: "claude-code",
          version: "2.0.0",
          model: options.model,
          permissionMode: options.permissionMode,
          resuming: !!resume,
        };

        controller.enqueue(encoder.encode(JSON.stringify(metadata) + "\n"));

        for await (const message of query(prompt, options)) {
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
