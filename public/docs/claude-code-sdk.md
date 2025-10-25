> **⚠️ DEPRECATED:** This package has been renamed to `@anthropic-ai/claude-agent-sdk`.
> For new projects, use the [Claude Agent SDK](/agent-sdk-docs) instead.
> See the [Migration Guide](#migration-guide) below for upgrade instructions.

## Installation

```bash
# Requires Node.js 18+
# ⚠️ IMPORTANT: Use v2.0.0 - later versions (2.0.1+) are broken and missing SDK files
npm install @anthropic-ai/claude-code@2.0.0
```

> **⚠️ WARNING:** Versions 2.0.1 through 2.0.27 have a packaging bug where `sdk.d.ts` and `sdk.mjs` files are missing from the published package. Always use **v2.0.0** which is the last working version.

**Note:** The SDK bundles the Claude Code CLI binary (8.9 MB) directly in the npm package. No separate installation required. The SDK spawns this binary as a subprocess when you call `query()`.

## Authentication

```typescript
// Set the ANTHROPIC_API_KEY environment variable
export ANTHROPIC_API_KEY=sk-ant-...

// The SDK will automatically use this key
```

### Alternative Authentication Methods

```typescript
// Bedrock integration
export CLAUDE_CODE_USE_BEDROCK=1

// Vertex AI integration
export CLAUDE_CODE_USE_VERTEX=1
```

## query()

```typescript
// Main function for querying Claude Code
query(params: {
  prompt: string | AsyncIterable<SDKUserMessage>;
  options?: Options;
}): Query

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

// Query interface (AsyncGenerator):
interface Query extends AsyncGenerator<SDKMessage, void> {
  interrupt(): Promise<void>;
  setPermissionMode(mode: PermissionMode): Promise<void>;
  setModel(model?: string): Promise<void>;
  supportedCommands(): Promise<SlashCommand[]>;
  supportedModels(): Promise<ModelInfo[]>;
  mcpServerStatus(): Promise<McpServerStatus[]>;
}

// Example:
import { query } from '@anthropic-ai/claude-code';

const response = query({
  prompt: "Help me debug this test failure",
  options: {
    model: 'claude-sonnet-4-5',
    cwd: '/path/to/project',
    customSystemPrompt: 'You are an expert debugger'
  }
});

for await (const message of response) {
  console.log(message.type, message);
}
```

## Options

### System Prompts

```typescript
// Custom system prompt (replaces default)
options: {
  customSystemPrompt: "You are a helpful coding assistant"
}

// Append to default system prompt
options: {
  appendSystemPrompt: "Additional context: This is a React project"
}
```

### Permission Control

```typescript
type PermissionMode = 'default' | 'acceptEdits' | 'bypassPermissions' | 'plan';

// Permission callback for custom control
type CanUseTool = (
  toolName: string,
  input: Record<string, unknown>,
  options: {
    signal: AbortSignal;
    suggestions?: PermissionUpdate[];
  }
) => Promise<PermissionResult>;

type PermissionResult =
  | { behavior: 'allow'; updatedInput: Record<string, unknown>; updatedPermissions?: PermissionUpdate[] }
  | { behavior: 'deny'; message: string; interrupt?: boolean };

// Example:
options: {
  permissionMode: 'default',
  canUseTool: async (toolName, input, { signal, suggestions }) => {
    if (toolName === 'bash' && input.command?.includes('rm -rf')) {
      return {
        behavior: 'deny',
        message: 'Destructive commands are not allowed',
        interrupt: true
      };
    }
    return {
      behavior: 'allow',
      updatedInput: input
    };
  }
}
```

### Session Management

```typescript
// Resume existing session
options: {
  resume: 'session-123',
  continue: true
}

// Fork session to new ID
options: {
  resume: 'session-123',
  forkSession: true
}

// Resume from specific message
options: {
  resume: 'session-123',
  resumeSessionAt: 'msg_abc123'
}
```

### MCP Servers

```typescript
type McpServerConfig =
  | { type?: 'stdio'; command: string; args?: string[]; env?: Record<string, string> }
  | { type: 'sse'; url: string; headers?: Record<string, string> }
  | { type: 'http'; url: string; headers?: Record<string, string> }
  | { type: 'sdk'; name: string; instance: McpServer };

// Example:
options: {
  mcpServers: {
    'github': {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: { GITHUB_TOKEN: process.env.GITHUB_TOKEN }
    },
    'custom': {
      type: 'http',
      url: 'http://localhost:8080/mcp'
    }
  }
}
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

// Result message (union of success/error subtypes)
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
      result: string;  // Only present in success
      total_cost_usd: number;
      usage: NonNullableUsage;
      modelUsage: {
        [modelName: string]: {
          inputTokens: number;
          outputTokens: number;
          cacheReadInputTokens: number;
          cacheCreationInputTokens: number;
          webSearchRequests: number;
          costUSD: number;
          contextWindow: number;
        };
      };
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
      // No 'result' field in error subtypes
      total_cost_usd: number;
      usage: NonNullableUsage;
      modelUsage: {
        [modelName: string]: {
          inputTokens: number;
          outputTokens: number;
          cacheReadInputTokens: number;
          cacheCreationInputTokens: number;
          webSearchRequests: number;
          costUSD: number;
          contextWindow: number;
        };
      };
      permission_denials: Array<{
        tool_name: string;
        tool_use_id: string;
        tool_input: Record<string, unknown>;
      }>;
    }

// System initialization message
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

// Compact boundary (context reduction)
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
```

## Tools

All available tool input schemas:

```typescript
type ToolInputSchemas =
  | AgentInput
  | BashInput
  | BashOutputInput
  | ExitPlanModeInput
  | FileEditInput
  | FileReadInput
  | FileWriteInput
  | GlobInput
  | GrepInput
  | KillShellInput
  | ListMcpResourcesInput
  | McpInput
  | NotebookEditInput
  | ReadMcpResourceInput
  | TodoWriteInput
  | WebFetchInput
  | WebSearchInput;
```

### File Operations

```typescript
// Read file
type FileReadInput = {
  file_path: string;  // Absolute path
  offset?: number;    // Start line (optional)
  limit?: number;     // Number of lines (optional)
}

// Edit file
type FileEditInput = {
  file_path: string;
  old_string: string;
  new_string: string;
  replace_all?: boolean;
}

// Write file
type FileWriteInput = {
  file_path: string;
  content: string;
}

// Search files by pattern
type GlobInput = {
  pattern: string;
  path?: string;
}

// Search file contents
type GrepInput = {
  pattern: string;
  path?: string;
  glob?: string;
  output_mode?: "content" | "files_with_matches" | "count";
  "-B"?: number;  // Context before
  "-A"?: number;  // Context after
  "-C"?: number;  // Context both
  "-n"?: boolean; // Line numbers
  "-i"?: boolean; // Case insensitive
  type?: string;  // File type
  head_limit?: number;
  multiline?: boolean;
}
```

### Command Execution

```typescript
// Run bash command
type BashInput = {
  command: string;
  timeout?: number;
  description?: string;
  run_in_background?: boolean;
}

// Get background shell output
type BashOutputInput = {
  bash_id: string;
  filter?: string;  // Regex filter
}

// Kill background shell
type KillShellInput = {
  shell_id: string;
}
```

### Subagents

```typescript
type AgentInput = {
  description: string;  // Short task description
  prompt: string;       // Task for agent to perform
  subagent_type: string; // Type of specialized agent
}

type ExitPlanModeInput = {
  plan: string;  // Markdown plan for user approval
}
```

### Notebook Operations

```typescript
type NotebookEditInput = {
  notebook_path: string;
  cell_id?: string;
  new_source: string;
  cell_type?: "code" | "markdown";
  edit_mode?: "replace" | "insert" | "delete";
}
```

### Web Operations

```typescript
type WebFetchInput = {
  url: string;
  prompt: string;  // What to extract from page
}

type WebSearchInput = {
  query: string;
  allowed_domains?: string[];
  blocked_domains?: string[];
}
```

### MCP Resources

```typescript
type ListMcpResourcesInput = {
  server?: string;
}

type ReadMcpResourceInput = {
  server: string;
  uri: string;
}
```

### Todo List

```typescript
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

// Create a custom tool
const customTool = tool(
  'deploy',
  'Deploy application to production',
  {
    environment: z.string().describe('Target environment'),
    skipTests: z.boolean().optional()
  },
  async (args, extra) => {
    // Tool implementation
    console.log(`Deploying to ${args.environment}`);
    return {
      content: [{
        type: 'text',
        text: `Deployed successfully to ${args.environment}`
      }]
    };
  }
);

// Create MCP server with tools
const mcpServer = createSdkMcpServer({
  name: 'deployment-tools',
  version: '1.0.0',
  tools: [customTool]
});

// Use in query
const response = query({
  prompt: "Deploy to staging",
  options: {
    mcpServers: {
      'deployment': mcpServer
    }
  }
});
```

## Hooks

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

// Example: Log all tool uses
options: {
  hooks: {
    PreToolUse: [{
      hooks: [async (input, toolUseID, { signal }) => {
        console.log(`About to use tool: ${input.tool_name}`);
        return { continue: true };
      }]
    }],
    PostToolUse: [{
      hooks: [async (input, toolUseID, { signal }) => {
        console.log(`Tool ${input.tool_name} completed`);
        return { continue: true };
      }]
    }]
  }
}
```

## Example Usage

```typescript
import { query } from '@anthropic-ai/claude-code';

// Basic streaming query
const response = query({
  prompt: "Help me debug this test failure",
  options: {
    model: 'claude-sonnet-4-5',
    cwd: '/path/to/project'
  }
});

for await (const message of response) {
  switch (message.type) {
    case 'system':
      if (message.subtype === 'init') {
        console.log('Session initialized:', message.session_id);
        console.log('Available tools:', message.tools);
      }
      break;

    case 'assistant':
      console.log('Assistant:', message.message.content);
      break;

    case 'result':
      if (message.subtype === 'success') {
        console.log('Final result:', message.result);
        console.log('Cost: $' + message.total_cost_usd.toFixed(4));
        console.log('Tokens:', message.usage);
      }
      break;

    case 'stream_event':
      // Handle streaming events
      break;
  }
}
```

### Multi-turn Conversation

```typescript
async function* userMessages() {
  yield {
    session_id: 'session-123',
    type: 'user',
    message: {
      role: 'user',
      content: 'Debug the test'
    },
    parent_tool_use_id: null
  };

  // Wait for some condition, then send follow-up
  await someCondition();

  yield {
    session_id: 'session-123',
    type: 'user',
    message: {
      role: 'user',
      content: 'Now fix the issue'
    },
    parent_tool_use_id: null
  };
}

const response = query({
  prompt: userMessages(),
  options: {
    model: 'claude-sonnet-4-5'
  }
});

for await (const message of response) {
  // Process messages
}
```

### With Custom Permissions

```typescript
const response = query({
  prompt: "Refactor the codebase",
  options: {
    model: 'claude-sonnet-4-5',
    permissionMode: 'default',
    canUseTool: async (toolName, input, { signal, suggestions }) => {
      // Require approval for file writes
      if (toolName === 'file_write') {
        const approved = await askUser(`Write to ${input.file_path}?`);
        if (!approved) {
          return {
            behavior: 'deny',
            message: 'User denied file write permission'
          };
        }
        // Apply suggestions for "always allow"
        return {
          behavior: 'allow',
          updatedInput: input,
          updatedPermissions: suggestions
        };
      }
      return {
        behavior: 'allow',
        updatedInput: input
      };
    }
  }
});
```

## Migration Guide

### Migrating to Claude Agent SDK

The Claude Code SDK has been renamed to **Claude Agent SDK**. Here's how to migrate:

#### 1. Update Package

```bash
# Uninstall old package
npm uninstall @anthropic-ai/claude-code

# Install new package
npm install @anthropic-ai/claude-agent-sdk
```

#### 2. Update Imports

```typescript
// Before
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-code';

// After
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
```

#### 3. Update System Prompts

```typescript
// Before (Claude Code 2.0.0)
options: {
  customSystemPrompt: "You are a helpful assistant",
  appendSystemPrompt: "Additional context"
}

// After (Agent SDK)
options: {
  systemPrompt: "You are a helpful assistant"
  // OR use preset with append
  systemPrompt: {
    type: 'preset',
    preset: 'claude_code',
    append: 'Additional context'
  }
}
```

#### 4. New Features in Agent SDK

The Agent SDK adds several new features:

- **Agents:** Define custom agent types with specialized prompts
- **Plugins:** Load plugins to extend capabilities
- **Skills:** Custom skills for specific tasks
- **Settings Sources:** Control which config files to load
- **Enhanced Permissions:** More granular control options

See the [Claude Agent SDK documentation](/agent-sdk-docs) for details.

### Breaking Changes

1. **System Prompt API Changed:** `customSystemPrompt` and `appendSystemPrompt` replaced by single `systemPrompt` field
2. **Settings Loading:** No longer auto-loads from filesystem by default
3. **Package Name:** Must update all imports to `@anthropic-ai/claude-agent-sdk`

### What Stays the Same

- ✓ `query()` function signature
- ✓ All 18 tool schemas
- ✓ Message types (with additions)
- ✓ Permission system
- ✓ Hook system
- ✓ MCP integration
- ✓ Custom tool creation

**For full Agent SDK documentation, see [Claude Agent SDK](/agent-sdk-docs).**
