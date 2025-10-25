# OpenAI Codex SDK Documentation

> **Version**: 0.49.0
> **Generated from**: Code analysis of `@openai/codex-sdk` node_modules

## Table of Contents

- [Overview](#overview)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Core Concepts](#core-concepts)
- [API Reference](#api-reference)
  - [Codex Class](#codex-class)
  - [Thread Class](#thread-class)
  - [Thread Events](#thread-events)
  - [Thread Items](#thread-items)
- [TypeScript Types](#typescript-types)
- [CLI Reference](#cli-reference)
- [Advanced Usage](#advanced-usage)
- [Limitations](#limitations)

---

## Overview

The Codex SDK is a TypeScript library that embeds the OpenAI Codex agent in your workflows and applications. It wraps the bundled `codex` binary and communicates via JSONL events over stdin/stdout.

### Key Features

- 🤖 **AI Agent Integration** - Embed Codex agent capabilities in your applications
- 📡 **Streaming Events** - Real-time event streaming for intermediate progress
- 🔄 **Conversation Threading** - Multi-turn conversations with state persistence
- 📝 **Structured Output** - JSON schema validation for agent responses
- 🖼️ **Image Support** - Attach images to prompts for visual context
- 🛡️ **Sandbox Modes** - Configurable security levels for command execution
- 💾 **Session Persistence** - Resume conversations from `~/.codex/sessions`

---

## Installation

```bash
npm install @openai/codex-sdk
```

**Requirements**: Node.js 18+

---

## Quick Start

### Basic Usage

```typescript
import { Codex } from "@openai/codex-sdk";

const codex = new Codex();
const thread = codex.startThread();
const turn = await thread.run("Write a function to calculate factorial");

console.log(turn.finalResponse);
console.log(turn.items);
```

### Multi-turn Conversation

```typescript
const codex = new Codex();
const thread = codex.startThread();

// First turn
await thread.run("Create a simple HTTP server");

// Continue the conversation
await thread.run("Add error handling");

// Keep going...
await thread.run("Write tests for the server");
```

### Streaming Events

```typescript
const { events } = await thread.runStreamed("Diagnose the test failure");

for await (const event of events) {
  switch (event.type) {
    case "item.started":
      console.log("Started:", event.item.type);
      break;
    case "item.completed":
      console.log("Completed:", event.item);
      break;
    case "turn.completed":
      console.log("Usage:", event.usage);
      break;
  }
}
```

---

## Core Concepts

### Threads

A **Thread** represents a conversation with the Codex agent. Threads maintain context across multiple turns and are persisted to disk at `~/.codex/sessions/`.

### Turns

A **Turn** is a single request-response cycle within a thread. Each turn can contain:
- User input (text and/or images)
- Multiple items (reasoning, commands, file changes, etc.)
- A final agent response
- Token usage statistics

### Items

**Items** are the atomic units of work produced by the agent during a turn:
- `agent_message` - Natural language or JSON responses
- `reasoning` - Agent's reasoning summary
- `command_execution` - Shell commands executed
- `file_change` - File modifications (add/delete/update)
- `web_search` - Web search queries
- `mcp_tool_call` - MCP tool invocations
- `todo_list` - Agent's task planning
- `error` - Non-fatal errors

### Events

**Events** are emitted during streaming execution:
- `thread.started` - New thread initiated
- `turn.started` - New turn begins
- `item.started` - New item begins processing
- `item.updated` - Item state changes
- `item.completed` - Item finishes
- `turn.completed` - Turn finishes with usage stats
- `turn.failed` - Turn fails with error
- `error` - Fatal error in stream

---

## API Reference

### Codex Class

The main entry point for interacting with the Codex agent.

#### Constructor

```typescript
new Codex(options?: CodexOptions)
```

**Options**:
- `codexPathOverride?: string` - Custom path to codex binary
- `baseUrl?: string` - Custom API base URL
- `apiKey?: string` - OpenAI API key (or use env: `CODEX_API_KEY`)

**Example**:
```typescript
const codex = new Codex({
  apiKey: process.env.OPENAI_API_KEY,
});
```

#### Methods

##### `startThread(options?: ThreadOptions): Thread`

Starts a new conversation with the agent.

**Thread Options**:
- `model?: string` - Model to use (e.g., "claude-sonnet-4-5", "gpt-5")
- `sandboxMode?: SandboxMode` - Security level for command execution
  - `"read-only"` - Can only read files
  - `"workspace-write"` - Can write to workspace (default)
  - `"danger-full-access"` - Full system access
- `workingDirectory?: string` - Custom working directory
- `skipGitRepoCheck?: boolean` - Allow running outside git repositories

**Example**:
```typescript
const thread = codex.startThread({
  model: "claude-sonnet-4-5",
  sandboxMode: "workspace-write",
  skipGitRepoCheck: true,
});
```

##### `resumeThread(id: string, options?: ThreadOptions): Thread`

Resume an existing thread by ID. Threads are persisted in `~/.codex/sessions`.

**Example**:
```typescript
const savedThreadId = "019a1974-7bd6-7a91-a740-baaea134de7a";
const thread = codex.resumeThread(savedThreadId);
await thread.run("Continue from where we left off");
```

---

### Thread Class

Represents an ongoing conversation with the agent.

#### Properties

##### `id: string | null`

The thread ID (populated after the first turn starts).

#### Methods

##### `run(input: Input, turnOptions?: TurnOptions): Promise<Turn>`

Executes a turn and waits for completion. Returns the full turn result.

**Input Types**:
- `string` - Simple text prompt
- `UserInput[]` - Array of text and/or image inputs

**Turn Options**:
- `outputSchema?: unknown` - JSON schema for structured output

**Returns**: `Turn`
- `items: ThreadItem[]` - All items from the turn
- `finalResponse: string` - Agent's final response
- `usage: Usage | null` - Token usage statistics

**Example**:
```typescript
// Simple text
const turn = await thread.run("Create a README file");

// With images
const turn = await thread.run([
  { type: "text", text: "Describe these screenshots" },
  { type: "local_image", path: "./screenshot1.png" },
  { type: "local_image", path: "./screenshot2.png" },
]);

// Structured output
const schema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    status: { type: "string", enum: ["ok", "error"] },
  },
  required: ["summary", "status"],
};

const turn = await thread.run("Analyze the codebase", {
  outputSchema: schema,
});
```

##### `runStreamed(input: Input, turnOptions?: TurnOptions): Promise<StreamedTurn>`

Executes a turn with streaming events for real-time updates.

**Returns**: `StreamedTurn`
- `events: AsyncGenerator<ThreadEvent>` - Async iterator of events

**Example**:
```typescript
const { events } = await thread.runStreamed("Fix the failing tests");

for await (const event of events) {
  if (event.type === "item.completed") {
    if (event.item.type === "command_execution") {
      console.log(`Command: ${event.item.command}`);
      console.log(`Output: ${event.item.aggregated_output}`);
    }
  }
}
```

---

### Thread Events

All events emitted during streaming execution.

#### `ThreadStartedEvent`

```typescript
{
  type: "thread.started";
  thread_id: string;
}
```

#### `TurnStartedEvent`

```typescript
{
  type: "turn.started";
}
```

#### `TurnCompletedEvent`

```typescript
{
  type: "turn.completed";
  usage: {
    input_tokens: number;
    cached_input_tokens: number;
    output_tokens: number;
  };
}
```

#### `TurnFailedEvent`

```typescript
{
  type: "turn.failed";
  error: {
    message: string;
  };
}
```

#### `ItemStartedEvent`

```typescript
{
  type: "item.started";
  item: ThreadItem;
}
```

#### `ItemUpdatedEvent`

```typescript
{
  type: "item.updated";
  item: ThreadItem;
}
```

#### `ItemCompletedEvent`

```typescript
{
  type: "item.completed";
  item: ThreadItem;
}
```

#### `ThreadErrorEvent`

```typescript
{
  type: "error";
  message: string;
}
```

---

### Thread Items

Items represent atomic units of work by the agent.

#### `AgentMessageItem`

Agent's final response (text or JSON).

```typescript
{
  id: string;
  type: "agent_message";
  text: string; // Natural language or JSON when structured output requested
}
```

#### `ReasoningItem`

Agent's reasoning summary.

```typescript
{
  id: string;
  type: "reasoning";
  text: string;
}
```

#### `CommandExecutionItem`

Shell command executed by the agent.

```typescript
{
  id: string;
  type: "command_execution";
  command: string;
  aggregated_output: string; // Stdout and stderr
  exit_code?: number; // Set when command exits
  status: "in_progress" | "completed" | "failed";
}
```

#### `FileChangeItem`

File modifications made by the agent.

```typescript
{
  id: string;
  type: "file_change";
  changes: Array<{
    path: string;
    kind: "add" | "delete" | "update";
  }>;
  status: "completed" | "failed";
}
```

#### `WebSearchItem`

Web search query executed.

```typescript
{
  id: string;
  type: "web_search";
  query: string;
}
```

#### `McpToolCallItem`

MCP (Model Context Protocol) tool invocation.

```typescript
{
  id: string;
  type: "mcp_tool_call";
  server: string; // MCP server name
  tool: string; // Tool name
  status: "in_progress" | "completed" | "failed";
}
```

#### `TodoListItem`

Agent's task planning and tracking.

```typescript
{
  id: string;
  type: "todo_list";
  items: Array<{
    text: string;
    completed: boolean;
  }>;
}
```

#### `ErrorItem`

Non-fatal error surfaced as an item.

```typescript
{
  id: string;
  type: "error";
  message: string;
}
```

---

## TypeScript Types

### Complete Type Definitions

```typescript
// Main classes
class Codex {
  constructor(options?: CodexOptions);
  startThread(options?: ThreadOptions): Thread;
  resumeThread(id: string, options?: ThreadOptions): Thread;
}

class Thread {
  get id(): string | null;
  run(input: Input, turnOptions?: TurnOptions): Promise<Turn>;
  runStreamed(input: Input, turnOptions?: TurnOptions): Promise<StreamedTurn>;
}

// Configuration types
type CodexOptions = {
  codexPathOverride?: string;
  baseUrl?: string;
  apiKey?: string;
};

type ThreadOptions = {
  model?: string;
  sandboxMode?: SandboxMode;
  workingDirectory?: string;
  skipGitRepoCheck?: boolean;
};

type TurnOptions = {
  outputSchema?: unknown;
};

type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";

// Input/Output types
type Input = string | UserInput[];

type UserInput =
  | { type: "text"; text: string; }
  | { type: "local_image"; path: string; };

type Turn = {
  items: ThreadItem[];
  finalResponse: string;
  usage: Usage | null;
};

type StreamedTurn = {
  events: AsyncGenerator<ThreadEvent>;
};

type Usage = {
  input_tokens: number;
  cached_input_tokens: number;
  output_tokens: number;
};

// Union types
type ThreadItem =
  | AgentMessageItem
  | ReasoningItem
  | CommandExecutionItem
  | FileChangeItem
  | McpToolCallItem
  | WebSearchItem
  | TodoListItem
  | ErrorItem;

type ThreadEvent =
  | ThreadStartedEvent
  | TurnStartedEvent
  | TurnCompletedEvent
  | TurnFailedEvent
  | ItemStartedEvent
  | ItemUpdatedEvent
  | ItemCompletedEvent
  | ThreadErrorEvent;
```

---

## CLI Reference

The SDK wraps the `codex` CLI binary. Understanding CLI options helps debug SDK behavior.

### Main Command

```bash
codex [OPTIONS] [PROMPT]
```

### Key CLI Options

- `-m, --model <MODEL>` - Select model
- `-s, --sandbox <MODE>` - Sandbox mode (read-only, workspace-write, danger-full-access)
- `-C, --cd <DIR>` - Working directory
- `--skip-git-repo-check` - Allow running outside git repos
- `-i, --image <FILE>` - Attach image(s)
- `--search` - Enable web search (interactive mode only, not in exec)
- `-a, --ask-for-approval <POLICY>` - Approval policy (untrusted, on-failure, on-request, never)

### Exec Subcommand (Used by SDK)

```bash
codex exec [OPTIONS] [PROMPT]
```

The SDK uses `codex exec --experimental-json` internally and streams JSONL events.

**Note**: The `--search` flag is **not available** in the `exec` subcommand, only in the interactive CLI. Web search availability depends on the model.

### Other Commands

- `codex login` - Manage authentication
- `codex logout` - Remove credentials
- `codex resume` - Resume interactive session
- `codex apply` - Apply latest diff to working tree
- `codex mcp` - MCP server management
- `codex features` - Inspect feature flags

---

## Advanced Usage

### Structured Output with Zod

```typescript
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

const schema = z.object({
  summary: z.string(),
  files_changed: z.array(z.string()),
  status: z.enum(["success", "failure"]),
});

const turn = await thread.run("Summarize the changes", {
  outputSchema: zodToJsonSchema(schema, { target: "openAi" }),
});

const result = JSON.parse(turn.finalResponse);
console.log(result.summary);
```

### Error Handling

```typescript
try {
  const turn = await thread.run("Run the tests");

  // Check for errors in items
  const errors = turn.items.filter(item => item.type === "error");
  if (errors.length > 0) {
    console.error("Errors occurred:", errors);
  }

  // Check command execution results
  const commands = turn.items.filter(
    item => item.type === "command_execution"
  ) as CommandExecutionItem[];

  for (const cmd of commands) {
    if (cmd.status === "failed" || cmd.exit_code !== 0) {
      console.error(`Command failed: ${cmd.command}`);
      console.error(cmd.aggregated_output);
    }
  }
} catch (error) {
  console.error("Turn failed:", error);
}
```

### Monitoring Streaming Events

```typescript
const { events } = await thread.runStreamed("Complex task");

for await (const event of events) {
  switch (event.type) {
    case "item.started":
      console.log(`▶ ${event.item.type} started`);
      break;

    case "item.updated":
      if (event.item.type === "command_execution") {
        console.log(`  Output: ${event.item.aggregated_output}`);
      }
      break;

    case "item.completed":
      console.log(`✓ ${event.item.type} completed`);
      break;

    case "turn.completed":
      console.log(`Tokens: ${event.usage.output_tokens}`);
      break;
  }
}
```

### Working with File Changes

```typescript
const turn = await thread.run("Refactor the authentication logic");

const fileChanges = turn.items.filter(
  item => item.type === "file_change"
) as FileChangeItem[];

for (const change of fileChanges) {
  console.log(`File change status: ${change.status}`);
  for (const file of change.changes) {
    console.log(`  ${file.kind}: ${file.path}`);
  }
}
```

### Custom Working Directory

```typescript
const thread = codex.startThread({
  workingDirectory: "/path/to/my/project",
  skipGitRepoCheck: true, // If not a git repo
});
```

---

## Limitations

### SDK Limitations

1. **No Direct Web Search Control** - The SDK does not expose a parameter to enable/disable web search. Web search availability is model-dependent or controlled via CLI config files.

2. **No Approval Mode in SDK** - The `--ask-for-approval` CLI flag is not exposed in the TypeScript SDK API.

3. **Binary Dependency** - The SDK requires the bundled `codex` binary for your platform (macOS, Linux, Windows).

4. **Node.js 18+ Required** - Older Node.js versions are not supported.

5. **Git Repository Requirement** - By default, Codex must run in a Git repository unless `skipGitRepoCheck: true` is set.

### CLI vs SDK Differences

| Feature | Interactive CLI | SDK (exec mode) |
|---------|----------------|-----------------|
| Web Search Flag | ✅ `--search` | ❌ Not available |
| Streaming Events | ❌ | ✅ JSONL stream |
| Approval Prompts | ✅ Interactive | ❌ No prompts |
| Session Resumption | ✅ `codex resume` | ✅ `resumeThread()` |

### Security Considerations

- **Sandbox Modes**: Use appropriate sandbox modes for your use case
  - `read-only` - Safest, no file modifications
  - `workspace-write` - Recommended default
  - `danger-full-access` - Only use in controlled environments

- **API Key Security**: Never hardcode API keys. Use environment variables or secure credential management.

- **Command Execution**: The agent can execute shell commands. Review sandbox settings carefully.

---

## Additional Resources

- **Package**: [@openai/codex-sdk](https://www.npmjs.com/package/@openai/codex-sdk)
- **Version**: 0.49.0
- **Session Storage**: `~/.codex/sessions/`
- **Config File**: `~/.codex/config.toml`

---

*This documentation was generated from source code analysis of the @openai/codex-sdk npm package (version 0.49.0).*
