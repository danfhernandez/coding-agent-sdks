## Installation

```bash
# Requires Node.js 18+
npm install @anthropic-ai/claude-code@2.0.0
```

> **Note:** Use v2.0.0 specifically - versions 2.0.1+ have packaging bugs.

## Authentication

```typescript
// API Key
export ANTHROPIC_API_KEY=sk-ant-...

// Alternative: Bedrock
export CLAUDE_CODE_USE_BEDROCK=1

// Alternative: Vertex AI
export CLAUDE_CODE_USE_VERTEX=1
```

## query()

```typescript
// Main function for querying Claude Code
import { query } from '@anthropic-ai/claude-code';

query(prompt: string | AsyncIterable<SDKUserMessage>, options?: Options): Query

// Options:
type Options = {
  abortController?: AbortController;
  additionalDirectories?: string[];
  allowedTools?: string[];
  appendSystemPrompt?: string;
  canUseTool?: CanUseTool;
  continue?: boolean;
  customSystemPrompt?: string;
  cwd?: string;
  disallowedTools?: string[];
  env?: Record<string, string>;
  executable?: 'bun' | 'deno' | 'node';
  executableArgs?: string[];
  extraArgs?: Record<string, string | null>;
  fallbackModel?: string;
  forkSession?: boolean;
  hooks?: Partial<Record<HookEvent, HookCallbackMatcher[]>>;
  includePartialMessages?: boolean;
  maxThinkingTokens?: number;
  maxTurns?: number;
  mcpServers?: Record<string, McpServerConfig>;
  model?: string;
  pathToClaudeCodeExecutable?: string;
  permissionMode?: PermissionMode;
  permissionPromptToolName?: string;
  resume?: string;
  resumeSessionAt?: string;
  stderr?: (data: string) => void;
  strictMcpConfig?: boolean;
}

// Query (AsyncGenerator):
interface Query extends AsyncGenerator<SDKMessage, void> {
  interrupt(): Promise<void>;
  setPermissionMode(mode: PermissionMode): Promise<void>;
  setModel(model?: string): Promise<void>;
  supportedCommands(): Promise<SlashCommand[]>;
  supportedModels(): Promise<ModelInfo[]>;
  mcpServerStatus(): Promise<McpServerStatus[]>;
}

// Example:
const response = query("Debug this test", {
  model: 'claude-sonnet-4-5',
  cwd: '/path/to/project',
  maxTurns: 10
});

for await (const message of response) {
  if (message.type === 'result' && message.subtype === 'success') {
    console.log(message.result);
  }
}
```

## Types

### PermissionMode

```typescript
type PermissionMode = 'default' | 'acceptEdits' | 'bypassPermissions' | 'plan';

// Custom permission callback
type CanUseTool = (
  toolName: string,
  input: Record<string, unknown>,
  options: { signal: AbortSignal; suggestions?: PermissionUpdate[] }
) => Promise<PermissionResult>;

type PermissionResult =
  | { behavior: 'allow'; updatedInput: Record<string, unknown>; updatedPermissions?: PermissionUpdate[] }
  | { behavior: 'deny'; message: string; interrupt?: boolean };
```

### MCP Server Config

```typescript
type McpServerConfig =
  | { type?: 'stdio'; command: string; args?: string[]; env?: Record<string, string> }
  | { type: 'sse'; url: string; headers?: Record<string, string> }
  | { type: 'http'; url: string; headers?: Record<string, string> }
  | { type: 'sdk'; name: string; instance: McpServer };
```

### Hook Events

```typescript
type HookEvent =
  | "PreToolUse"
  | "PostToolUse"
  | "Notification"
  | "UserPromptSubmit"
  | "SessionStart"
  | "SessionEnd"
  | "Stop"
  | "SubagentStop"
  | "PreCompact";

type HookCallback = (
  input: HookInput,
  toolUseID: string | undefined,
  options: { signal: AbortSignal }
) => Promise<HookJSONOutput>;
```

## Message Types

```typescript
type SDKMessage =
  | SDKUserMessage
  | SDKUserMessageReplay
  | SDKAssistantMessage
  | SDKResultMessage
  | SDKSystemMessage
  | SDKPartialAssistantMessage
  | SDKCompactBoundaryMessage;

// User message
type SDKUserMessage = {
  uuid?: UUID;
  session_id: string;
  type: 'user';
  message: APIUserMessage;
  parent_tool_use_id: string | null;
  isSynthetic?: boolean;
}

// Assistant message
type SDKAssistantMessage = {
  uuid: UUID;
  session_id: string;
  type: 'assistant';
  message: APIAssistantMessage;
  parent_tool_use_id: string | null;
}

// Result message
type SDKResultMessage =
  | {
      uuid: UUID;
      session_id: string;
      type: 'result';
      subtype: 'success';
      duration_ms: number;
      duration_api_ms: number;
      is_error: boolean;
      num_turns: number;
      result: string;
      total_cost_usd: number;
      usage: NonNullableUsage;
      modelUsage: Record<string, ModelUsage>;
      permission_denials: Array<{
        tool_name: string;
        tool_use_id: string;
        tool_input: Record<string, unknown>;
      }>;
    }
  | {
      uuid: UUID;
      session_id: string;
      type: 'result';
      subtype: 'error_max_turns' | 'error_during_execution';
      duration_ms: number;
      duration_api_ms: number;
      is_error: boolean;
      num_turns: number;
      total_cost_usd: number;
      usage: NonNullableUsage;
      modelUsage: Record<string, ModelUsage>;
      permission_denials: Array<{
        tool_name: string;
        tool_use_id: string;
        tool_input: Record<string, unknown>;
      }>;
    }

// System message
type SDKSystemMessage = {
  uuid: UUID;
  session_id: string;
  type: 'system';
  subtype: 'init';
  agents?: string[];
  apiKeySource: 'user' | 'project' | 'org' | 'temporary';
  cwd: string;
  tools: string[];
  mcp_servers: Array<{ name: string; status: string }>;
  model: string;
  permissionMode: PermissionMode;
  slash_commands: string[];
  output_style: string;
}

// Streaming message
type SDKPartialAssistantMessage = {
  uuid: UUID;
  session_id: string;
  type: 'stream_event';
  event: RawMessageStreamEvent;
  parent_tool_use_id: string | null;
}

// Compact boundary
type SDKCompactBoundaryMessage = {
  uuid: UUID;
  session_id: string;
  type: 'system';
  subtype: 'compact_boundary';
  compact_metadata: {
    trigger: 'manual' | 'auto';
    pre_tokens: number;
  };
}

// Usage types
type NonNullableUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}

type ModelUsage = {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  webSearchRequests: number;
  costUSD: number;
  contextWindow: number;
}
```

## Tool Schemas

```typescript
// File Operations
type FileReadInput = {
  file_path: string;
  offset?: number;
  limit?: number;
}

type FileEditInput = {
  file_path: string;
  old_string: string;
  new_string: string;
  replace_all?: boolean;
}

type FileWriteInput = {
  file_path: string;
  content: string;
}

type GlobInput = {
  pattern: string;
  path?: string;
}

type GrepInput = {
  pattern: string;
  path?: string;
  glob?: string;
  output_mode?: "content" | "files_with_matches" | "count";
  "-B"?: number;
  "-A"?: number;
  "-C"?: number;
  "-n"?: boolean;
  "-i"?: boolean;
  type?: string;
  head_limit?: number;
  multiline?: boolean;
}

// Command Execution
type BashInput = {
  command: string;
  timeout?: number;
  description?: string;
  run_in_background?: boolean;
}

type BashOutputInput = {
  bash_id: string;
  filter?: string;
}

type KillShellInput = {
  shell_id: string;
}

// Subagents
type AgentInput = {
  description: string;
  prompt: string;
  subagent_type: string;
}

type ExitPlanModeInput = {
  plan: string;
}

// Notebook
type NotebookEditInput = {
  notebook_path: string;
  cell_id?: string;
  new_source: string;
  cell_type?: "code" | "markdown";
  edit_mode?: "replace" | "insert" | "delete";
}

// Web
type WebFetchInput = {
  url: string;
  prompt: string;
}

type WebSearchInput = {
  query: string;
  allowed_domains?: string[];
  blocked_domains?: string[];
}

// MCP
type ListMcpResourcesInput = {
  server?: string;
}

type ReadMcpResourceInput = {
  server: string;
  uri: string;
}

type McpInput = {
  server: string;
  tool: string;
  args: Record<string, unknown>;
}

// Todo
type TodoWriteInput = {
  todos: Array<{
    content: string;
    status: "pending" | "in_progress" | "completed";
    activeForm: string;
  }>;
}
```

## Custom Tools

```typescript
import { tool, createSdkMcpServer } from '@anthropic-ai/claude-code';
import { z } from 'zod';

// Define a tool
const deployTool = tool(
  'deploy',
  'Deploy application to production',
  {
    environment: z.string().describe('Target environment'),
    skipTests: z.boolean().optional()
  },
  async (args, extra) => {
    return {
      content: [{
        type: 'text',
        text: `Deployed to ${args.environment}`
      }]
    };
  }
);

// Create MCP server
const mcpServer = createSdkMcpServer({
  name: 'deployment-tools',
  version: '1.0.0',
  tools: [deployTool]
});

// Use in query
query("Deploy to staging", {
  mcpServers: {
    'deployment': mcpServer
  }
});
```
