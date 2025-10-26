import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const { prompt, codexOutput, agentOutput, claudeCodeOutput, previousAnalysis } = await request.json();

  if (!prompt) {
    return new Response(
      JSON.stringify({ error: "Prompt is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Check if API key is available
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "ANTHROPIC_API_KEY is not set" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  let analysisPrompt: string;

  if (previousAnalysis) {
    // Follow-up question
    analysisPrompt = `You previously provided this analysis of three SDK outputs:

${previousAnalysis}

The SDK outputs being analyzed are:

CODEX SDK OUTPUT:
${JSON.stringify(codexOutput, null, 2)}

AGENT SDK OUTPUT:
${JSON.stringify(agentOutput, null, 2)}

CLAUDE CODE SDK OUTPUT:
${JSON.stringify(claudeCodeOutput, null, 2)}

The user has a follow-up question:

${prompt}

Answer the question concisely using the SDK outputs and your previous analysis. Be factual and specific. Use markdown formatting.`;
  } else {
    // Initial analysis
    analysisPrompt = `You are analyzing the outputs of three different AI coding agent SDKs in response to the same prompt.

User's Original Prompt:
${prompt}

The three SDKs are:
1. Codex SDK (OpenAI) - @openai/codex-sdk
2. Agent SDK (Anthropic) - @anthropic-ai/claude-agent-sdk
3. Claude Code SDK (Anthropic) - @anthropic-ai/claude-code

Here are their outputs:

CODEX SDK OUTPUT:
${JSON.stringify(codexOutput, null, 2)}

AGENT SDK OUTPUT:
${JSON.stringify(agentOutput, null, 2)}

CLAUDE CODE SDK OUTPUT:
${JSON.stringify(claudeCodeOutput, null, 2)}

Compare these three SDK outputs. Be CONCISE and use TABLES for data. No opinions or recommendations.

FORMAT IN CLEAN MARKDOWN:

## METRICS

Create a comparison table with columns for each SDK:
- Total events/messages
- Event type breakdown (top 3-5 types with counts)
- Token usage (if available)
- Errors (count)

## KEY DIFFERENCES

In 3-5 bullet points, note the most significant structural or behavioral differences. Be brief and specific.

Keep it short and scannable. Use exact numbers.`;
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: "claude-3-5-haiku-20241022",
            max_tokens: 2000,
            messages: [
              {
                role: "user",
                content: analysisPrompt,
              },
            ],
            stream: true,
          }),
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.statusText}`);
        }

        const reader = response.body?.getReader();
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
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                if (
                  parsed.type === "content_block_delta" &&
                  parsed.delta?.type === "text_delta"
                ) {
                  controller.enqueue(encoder.encode(parsed.delta.text));
                }
              } catch (e) {
                // Ignore parse errors for non-JSON lines
              }
            }
          }
        }

        controller.close();
      } catch (error) {
        console.error("Error analyzing differences:", error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        controller.enqueue(encoder.encode(`Error: ${errorMessage}`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
    },
  });
}
