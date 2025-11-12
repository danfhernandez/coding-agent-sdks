import { NextRequest } from "next/server";
import { Codex } from "@openai/codex-sdk";

export async function POST(request: NextRequest) {
  const { prompt, model, sandboxMode, threadId, enableWebSearch, skipGitRepoCheck, apiKey: requestApiKey } = await request.json();

  if (!prompt) {
    return new Response(
      JSON.stringify({ error: "Prompt is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const apiKey = requestApiKey || process.env.OPENAI_API_KEY;
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Initialize Codex with or without API key
        // If no API key is provided, Codex will attempt to use session auth from ChatGPT login
        const codexOptions = apiKey ? { apiKey } : {};
        const codex = new Codex(codexOptions);

        // Determine auth method
        let authMethod = "Unknown";
        let apiKeyDisplay = "Not provided";

        if (apiKey) {
          if (apiKey.startsWith("sk-proj-")) {
            authMethod = "Project API Key";
          } else if (apiKey.startsWith("sk-")) {
            authMethod = "API Key";
          }
          apiKeyDisplay = apiKey; // Show full key
        } else {
          authMethod = "ChatGPT Session (auto-detected)";
          apiKeyDisplay = "Using session from ChatGPT login";
        }

        // Set default model if not provided
        const finalModel = model || "claude-sonnet-4-5";
        // Thread configuration
        const threadOptions: any = {
          model: finalModel,
          sandboxMode: sandboxMode || "workspace-write",
          skipGitRepoCheck: skipGitRepoCheck !== undefined ? skipGitRepoCheck : true,
        };

        // Note: Web search is not directly controllable via the SDK's exec command
        // It may be controlled by model capabilities or config.toml settings

        // Send metadata as first event
        const metadata = {
          type: "metadata",
          auth_method: authMethod,
          api_key_prefix: apiKeyDisplay,
          model: finalModel ,
          sandbox_mode: sandboxMode || "default (workspace-write)",
          sdk_version: "0.58.0-alpha.4",
          continuing: !!threadId,
        };

        controller.enqueue(encoder.encode(JSON.stringify(metadata) + "\n"));

        // Resume existing thread or start new one
        const thread = threadId
          ? codex.resumeThread(threadId, threadOptions)
          : codex.startThread(threadOptions);

        const { events } = await thread.runStreamed(prompt);

        for await (const event of events) {
          const data = JSON.stringify(event) + "\n";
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
