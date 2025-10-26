import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const body = await request.json();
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
    disallowedTools,
    env
  } = body;

  console.log("Received request body env field:", env);
  console.log("Type of env:", typeof env);
  console.log("Env is undefined?", env === undefined);
  console.log("Env is empty string?", env === "");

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
        console.log("Received env parameter:", env ? `${env.substring(0, 20)}...` : 'undefined');
        if (env) {
          process.env.ANTHROPIC_API_KEY = env;
        }

        // Check if API key is available
        console.log("ANTHROPIC_API_KEY set:", process.env.ANTHROPIC_API_KEY ? `${process.env.ANTHROPIC_API_KEY.substring(0, 20)}...` : 'undefined');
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

        // Dynamic import to ensure API key is set before SDK initializes
        console.log("About to import SDK...");
        const { query } = await import("@anthropic-ai/claude-code");
        console.log("SDK imported, query type:", typeof query);
        console.log("Calling query with prompt:", prompt.substring(0, 50), "and options:", JSON.stringify(options, null, 2));

        let result;
        try {
          result = query({ prompt, options });
          console.log("Query returned, result type:", typeof result);
          console.log("Result is null?", result === null);
          console.log("Result is undefined?", result === undefined);
          console.log("Result has Symbol.asyncIterator?", result && typeof result[Symbol.asyncIterator] === 'function');
        } catch (queryError) {
          console.error("Error calling query():", queryError);
          throw new Error(`Query function threw an error: ${queryError instanceof Error ? queryError.message : String(queryError)}`);
        }

        if (!result) {
          throw new Error("Query function returned undefined. This may indicate an authentication issue or the API key doesn't have access to Claude Code SDK.");
        }

        try {
          for await (const message of result) {
            const data = JSON.stringify(message) + "\n";
            controller.enqueue(encoder.encode(data));
          }
        } catch (iterError) {
          console.error("Error iterating over result:", iterError);
          throw new Error(`Failed to iterate over SDK response: ${iterError instanceof Error ? iterError.message : 'Unknown error'}`);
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
