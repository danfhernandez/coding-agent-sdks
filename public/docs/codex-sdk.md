
## Installation

```bash
# Requires Node.js 18+
npm install @openai/codex-sdk
```

## Codex

```typescript
// Main class for interacting with the Codex agent
new Codex(options?: CodexOptions)

// CodexOptions:
type CodexOptions = {
  codexPathOverride?: string;  // Custom path to codex binary
  baseUrl?: string;             // Custom API base URL
  apiKey?: string;              // OpenAI API key (or set OPENAI_API_KEY env var)
}
```

### Auth

```typescript
// Direct API Key - Pass your OpenAI API key directly to the constructor
const codex = new Codex({ apiKey: "sk-proj-..." })

const codex = new Codex()
// When no API key is provided, the SDK:
// - Uses OPENAI_API_KEY environment variable
// - Falls back to Codex CLI authentication (config in $CODEX_HOME, defaults to ~/.codex)
```

### startThread()

```typescript
// Starts a new conversation with the agent
codex.startThread(options?: ThreadOptions): Thread

// ThreadOptions:
type ThreadOptions = {
  model?: string;                 // Model to use (e.g., gpt-5)
  sandboxMode?: "read-only" | "workspace-write" | "danger-full-access";
  workingDirectory?: string;      // Custom working directory
  skipGitRepoCheck?: boolean;     // Skip Git repository check
}

// Example:
const thread = codex.startThread({
  model: "gpt-5",
  sandboxMode: "workspace-write"
})
```

### resumeThread()

```typescript
// Resumes an existing thread. Threads are persisted in ~/.codex/sessions
codex.resumeThread(id: string, options?: ThreadOptions): Thread

// ThreadOptions:
type ThreadOptions = {
  model?: string;
  sandboxMode?: "read-only" | "workspace-write" | "danger-full-access";
  workingDirectory?: string;
  skipGitRepoCheck?: boolean;
}

// Example:
const thread = codex.resumeThread("thread_abc123")
```


## Thread

### id

```typescript
id: string | null // Thread ID (populated after first turn starts)
```

### run()

```typescript
// Executes a turn and waits for completion. Returns all items and final response.
thread.run(input: Input, options?: TurnOptions): Promise<Turn>

// Input:
type Input = string | UserInput[]
type UserInput =
  | { type: "text"; text: string }
  | { type: "local_image"; path: string }

// TurnOptions:
type TurnOptions = {
  outputSchema?: unknown;  // JSON schema for structured output validation
}

// Turn:
type Turn = {
  items: ThreadItem[];      // Array of items from the turn
  finalResponse: string;    // Agent's final response text
  usage: {
    input_tokens: number;
    cached_input_tokens: number;
    output_tokens: number;
  } | null;
}

// Example:
const turn = await thread.run("Diagnose the test failure")

// With structured output:
const schema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    status: { type: "string", enum: ["ok", "action_required"] }
  },
  required: ["summary", "status"]
} as const;

const turn = await thread.run("Summarize repo status", {
  outputSchema: schema
});
```

### runStreamed()

```typescript
// Executes a turn with streaming events. Returns an async generator of events.
thread.runStreamed(input: Input, options?: TurnOptions): Promise<StreamedTurn>

// Input:
type Input = string | UserInput[]
type UserInput =
  | { type: "text"; text: string }
  | { type: "local_image"; path: string }

// TurnOptions:
type TurnOptions = {
  outputSchema?: unknown;
}

// StreamedTurn:
type StreamedTurn = {
  events: AsyncGenerator<ThreadEvent>;  // Async generator of streaming events
}

// Example:
const { events } = await thread.runStreamed("Diagnose the failure");

for await (const event of events) {
  switch (event.type) {
    case "item.completed":
      console.log("item", event.item);
      break;
    case "turn.completed":
      console.log("usage", event.usage);
      break;
  }
}
```

### Attaching Images

```typescript
// Provide structured input entries when you need to include images alongside text
const turn = await thread.run([
  { type: "text", text: "Describe these screenshots" },
  { type: "local_image", path: "./ui.png" },
  { type: "local_image", path: "./diagram.jpg" }
]);
```

### Events

```typescript
// Events are emitted during streaming execution. Listen to these events to track
// the agent's progress in real-time.
type ThreadEvent =
  | ThreadStartedEvent   // First event emitted when a new thread begins
  | TurnStartedEvent     // Emitted when the agent begins processing a new prompt
  | TurnCompletedEvent   // Emitted when the agent finishes processing
  | TurnFailedEvent      // Emitted when a turn fails with an error
  | ItemStartedEvent     // Emitted when the agent begins a new item
  | ItemUpdatedEvent     // Emitted when an in-progress item changes
  | ItemCompletedEvent   // Emitted when an item reaches a terminal state
  | ThreadErrorEvent     // Fatal error in the event stream

type ThreadStartedEvent = {
  type: "thread.started";
  thread_id: string;
}

type TurnStartedEvent = {
  type: "turn.started";
}

type ItemStartedEvent = {
  type: "item.started";
  item: ThreadItem;
}

type ItemUpdatedEvent = {
  type: "item.updated";
  item: ThreadItem;
}

type ItemCompletedEvent = {
  type: "item.completed";
  item: ThreadItem;
}

type TurnCompletedEvent = {
  type: "turn.completed";
  usage: {
    input_tokens: number;
    cached_input_tokens: number;
    output_tokens: number;
  };
}

type TurnFailedEvent = {
  type: "turn.failed";
  error: ThreadError;
}

type ThreadError = {
  message: string;
}

type ThreadErrorEvent = {
  type: "error";
  message: string;
}
```

### Items

```typescript
// Items represent the atomic units of work performed by the agent during a turn.
// Each item appears in item.* events.
type ThreadItem =
  | AgentMessageItem      // The agent's final response
  | ReasoningItem         // Agent's internal reasoning or thought process
  | CommandExecutionItem  // A shell command executed by the agent
  | FileChangeItem        // File modifications made by the agent
  | WebSearchItem         // Web search query executed by the agent
  | McpToolCallItem       // MCP (Model Context Protocol) tool invocation
  | TodoListItem          // Agent's task planning and progress tracking
  | ErrorItem             // Non-fatal error that occurred during execution

type AgentMessageItem = {
  id: string;
  type: "agent_message";
  text: string;  // Natural language text or JSON when using structured output
}

type ReasoningItem = {
  id: string;
  type: "reasoning";
  text: string;
}

type CommandExecutionItem = {
  id: string;
  type: "command_execution";
  command: string;
  aggregated_output: string;
  exit_code: number | undefined;
  status: "in_progress" | "completed" | "failed";
}

type FileChangeItem = {
  id: string;
  type: "file_change";
  changes: Array<{ path: string; kind: "add" | "delete" | "update" }>;
  status: "completed" | "failed";
}

type WebSearchItem = {
  id: string;
  type: "web_search";
  query: string;
}

type McpToolCallItem = {
  id: string;
  type: "mcp_tool_call";
  server: string;
  tool: string;
  status: "in_progress" | "completed" | "failed";
}

type TodoListItem = {
  id: string;
  type: "todo_list";
  items: Array<{ text: string; completed: boolean }>;
}

type ErrorItem = {
  id: string;
  type: "error";
  message: string;
}
```

## Example Usage

```typescript
import { Codex } from "@openai/codex-sdk";

const codex = new Codex();
// Codex { apiKey: undefined, baseUrl: undefined, ... }

const thread = codex.startThread();
// Thread { id: null }

const turn = await thread.run("Diagnose the test failure and propose a fix");
// After first turn completes:
// thread.id: "thread_abc123"

console.log(turn.finalResponse);
// "The test is failing because the API endpoint changed. I'll update the URL."

console.log(turn.items);
// [
//   {
//     id: "item_1",
//     type: "reasoning",
//     text: "Let me examine the test file to understand the failure..."
//   },
//   {
//     id: "item_2",
//     type: "command_execution",
//     command: "npm test",
//     aggregated_output: "FAIL: Expected 200, got 404",
//     exit_code: 1,
//     status: "completed"
//   },
//   {
//     id: "item_3",
//     type: "agent_message",
//     text: "The test is failing because the API endpoint changed. I'll update the URL."
//   }
// ]

console.log(turn.usage);
// {
//   input_tokens: 150,
//   cached_input_tokens: 0,
//   output_tokens: 320
// }

// Continue the conversation
const nextTurn = await thread.run("Implement the fix");
// {
//   finalResponse: "I've updated the API endpoint URL in the test file.",
//   items: [
//     {
//       id: "item_4",
//       type: "file_change",
//       changes: [{ path: "test/api.test.ts", kind: "update" }],
//       status: "completed"
//     },
//     {
//       id: "item_5",
//       type: "agent_message",
//       text: "I've updated the API endpoint URL in the test file."
//     }
//   ],
//   usage: {
//     input_tokens: 200,
//     cached_input_tokens: 100,
//     output_tokens: 180
//   }
// }

// Resume a previous thread by ID
const resumedThread = codex.resumeThread("thread_abc123");
// Thread { id: "thread_abc123" }

const continuedTurn = await resumedThread.run("Run the tests again");
// {
//   finalResponse: "All tests are now passing!",
//   items: [
//     {
//       id: "item_6",
//       type: "command_execution",
//       command: "npm test",
//       aggregated_output: "PASS: All 15 tests passed",
//       exit_code: 0,
//       status: "completed"
//     },
//     {
//       id: "item_7",
//       type: "agent_message",
//       text: "All tests are now passing!"
//     }
//   ],
//   usage: {
//     input_tokens: 180,
//     cached_input_tokens: 150,
//     output_tokens: 120
//   }
// }
```
