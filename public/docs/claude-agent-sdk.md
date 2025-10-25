> **✓ RECOMMENDED:** Use this package for all new projects.
> Migrating from Claude Code SDK? See the [Migration Guide](#migration-from-claude-code-sdk) below.

## Installation

```bash
# Requires Node.js 18+
npm install @anthropic-ai/claude-agent-sdk
```

**Note:** The SDK bundles the Claude Agent CLI binary (9.5 MB) directly in the npm package. No separate installation required. The SDK spawns this binary as a subprocess when you call `query()`.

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
// Main function for querying Claude Agent SDK
query(params: {
  prompt: string | AsyncIterable<SDKUserMessage>;
  options?: Options;
}): Query

// Options:
type Options = {
  abortController?: AbortController;
  additionalDirectories?: string[];
  agents?: Record<string, AgentDefinition>;  // **NEW**
  allowedTools?: string[];
  allowDangerouslySkipPermissions?: boolean;  // **NEW**
  canUseTool?: CanUseTool;
  continue?: boolean;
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
  plugins?: SdkPluginConfig[];  // **NEW**
  resume?: string;
  resumeSessionAt?: string;
  settingSources?: SettingSource[];  // **NEW**
  stderr?: (data: string) => void;
  strictMcpConfig?: boolean;
  systemPrompt?: string | SystemPromptPreset;  // **CHANGED**
}

// Query interface (AsyncGenerator):
interface Query extends AsyncGenerator<SDKMessage, void> {
  interrupt(): Promise<void>;
  setPermissionMode(mode: PermissionMode): Promise<void>;
  setModel(model?: string): Promise<void>;
  setMaxThinkingTokens(tokens: number | null): Promise<void>;  // **NEW**
  supportedCommands(): Promise<SlashCommand[]>;
  supportedModels(): Promise<ModelInfo[]>;
  mcpServerStatus(): Promise<McpServerStatus[]>;
  accountInfo(): Promise<AccountInfo>;  // **NEW**
}

// Example:
import { query } from '@anthropic-ai/claude-agent-sdk';

const response = query({
  prompt: "Help me debug this test failure",
  options: {
    model: 'claude-sonnet-4-5',
    cwd: '/path/to/project',
    systemPrompt: 'You are an expert debugger'
  }
});

for await (const message of response) {
  console.log(message.type, message);
}
```

## Options

### System Prompts **[CHANGED]**

```typescript
// String format - custom system prompt
type SystemPromptString = string;

// Preset format - use built-in preset with optional append
type SystemPromptPreset = {
  type: 'preset';
  preset: 'claude_code';
  append?: string;
}

type Options = {
  systemPrompt?: string | SystemPromptPreset;
}

// Example: Custom prompt
options: {
  systemPrompt: "You are a helpful coding assistant focused on TypeScript"
}

// Example: Preset with append
options: {
  systemPrompt: {
    type: 'preset',
    preset: 'claude_code',
    append: 'Additional context: This is a React project using Next.js 15'
  }
}
```

### Agents & Subagents **[NEW]**

```typescript
type AgentDefinition = {
  description: string;
  tools?: string[];
  prompt: string;
  model?: 'sonnet' | 'opus' | 'haiku' | 'inherit';
}

// Define custom agent types
options: {
  agents: {
    'code-reviewer': {
      description: 'Reviews code for best practices and bugs',
      model: 'sonnet',
      prompt: 'You are an expert code reviewer. Focus on security, performance, and maintainability.',
      tools: ['file_read', 'grep', 'glob']
    },
    'test-writer': {
      description: 'Writes comprehensive unit tests',
      model: 'sonnet',
      prompt: 'You are a test writing specialist. Create thorough test coverage.',
      tools: ['file_read', 'file_write', 'bash']
    },
    'bug-fixer': {
      description: 'Fixes bugs found in code',
      model: 'opus',
      prompt: 'You are a debugging expert. Identify root causes and implement fixes.',
      tools: ['file_read', 'file_edit', 'bash', 'grep']
    }
  }
}

// Use agents with the Agent tool
// The model will automatically dispatch to the appropriate agent
```

### Plugins **[NEW]**

```typescript
type SdkPluginConfig = {
  type: 'local';
  path: string;
}

// Load plugins to extend capabilities
options: {
  plugins: [
    { type: 'local', path: './my-custom-plugin' },
    { type: 'local', path: '/absolute/path/to/plugin' }
  ]
}

// Plugins can provide:
// - Custom commands
// - Custom agents
// - Custom skills
// - Custom hooks
```

### Setting Sources **[NEW]**

```typescript
type SettingSource = 'user' | 'project' | 'local';

// Control which config files to load
options: {
  settingSources: ['project', 'local']  // Only load project and local configs
}

// Default behavior: No automatic loading (explicit control required)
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

// **NEW:** Bypass permissions entirely (dangerous!)
options: {
  allowDangerouslySkipPermissions: true  // Use with extreme caution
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

## Query Control Methods

```typescript
// Interrupt ongoing execution
await response.interrupt();

// Change permission mode mid-execution
await response.setPermissionMode('acceptEdits');

// Change model mid-execution
await response.setModel('claude-opus-4');

// **NEW:** Set max thinking tokens (null to clear limit)
await response.setMaxThinkingTokens(1000);

// Get available slash commands
const commands = await response.supportedCommands();
// [{ name: '/bug', description: 'Report a bug', argumentHint: '<description>' }, ...]

// Get available models
const models = await response.supportedModels();
// [{ value: 'claude-sonnet-4-5', displayName: 'Claude Sonnet 4.5', description: '...' }, ...]

// Get MCP server status
const servers = await response.mcpServerStatus();
// [{ name: 'github', status: 'connected', serverInfo: { name: 'GitHub', version: '1.0.0' } }, ...]

// **NEW:** Get account info
const info = await response.accountInfo();
// { email: 'user@example.com', organization: 'Acme Inc', subscriptionType: 'pro', ... }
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
  | SDKCompactBoundaryMessage
  | SDKHookResponseMessage;  // **NEW**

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

// Result message (success or error)
type SDKResultMessage = {
  uuid: UUID;
  session_id: string;
  type: 'result';
  subtype: 'success' | 'error_max_turns' | 'error_during_execution';
  duration_ms: number;
  duration_api_ms: number;
  is_error: boolean;
  num_turns: number;
  result?: string;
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

// System initialization message **[EXTENDED]**
type SDKSystemMessage = {
  uuid: UUID;
  session_id: string;
  type: 'system';
  subtype: 'init';
  agents?: string[];
  apiKeySource: 'user' | 'project' | 'org' | 'temporary';
  claude_code_version: string;  // **NEW**
  cwd: string;
  tools: string[];
  mcp_servers: Array<{ name: string; status: string }>;
  model: string;
  permissionMode: PermissionMode;
  slash_commands: string[];
  output_style: string;
  skills: string[];  // **NEW**
  plugins: Array<{ name: string; path: string }>;  // **NEW**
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

// **NEW:** Hook response message
type SDKHookResponseMessage = {
  uuid: UUID;
  session_id: string;
  type: 'system';
  subtype: 'hook_response';
  hook_name: string;
  hook_event: string;
  stdout: string;
  stderr: string;
  exit_code?: number;
}
```

## Tools

All available tool input schemas (same as Claude Code SDK):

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
  "-B"?: number;
  "-A"?: number;
  "-C"?: number;
  "-n"?: boolean;
  "-i"?: boolean;
  type?: string;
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
  dangerouslyDisableSandbox?: boolean;  // **NEW** in Agent SDK
}

// Get background shell output
type BashOutputInput = {
  bash_id: string;
  filter?: string;
}

// Kill background shell
type KillShellInput = {
  shell_id: string;
}
```

### Subagents

```typescript
type AgentInput = {
  description: string;
  prompt: string;
  subagent_type: string;
}

type ExitPlanModeInput = {
  plan: string;
}
```

### Other Tools

See [Claude Code SDK documentation](/claude-code-docs#tools) for complete tool schemas.

## Custom Tools

```typescript
import { tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';

// Create a custom tool
const deployTool = tool(
  'deploy',
  'Deploy application to production',
  {
    environment: z.string().describe('Target environment'),
    skipTests: z.boolean().optional().describe('Skip running tests')
  },
  async (args, extra) => {
    console.log(`Deploying to ${args.environment}...`);
    // Implementation
    return {
      content: [{
        type: 'text',
        text: `Successfully deployed to ${args.environment}`
      }]
    };
  }
);

// Create MCP server with tools
const mcpServer = createSdkMcpServer({
  name: 'deployment-tools',
  version: '1.0.0',
  tools: [deployTool]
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

### Basic Query

```typescript
import { query } from '@anthropic-ai/claude-agent-sdk';

const response = query({
  prompt: "Help me debug this test failure",
  options: {
    model: 'claude-sonnet-4-5',
    cwd: '/path/to/project',
    systemPrompt: {
      type: 'preset',
      preset: 'claude_code',
      append: 'Focus on Jest testing framework'
    }
  }
});

for await (const message of response) {
  switch (message.type) {
    case 'system':
      if (message.subtype === 'init') {
        console.log('Session:', message.session_id);
        console.log('Tools:', message.tools);
        console.log('Plugins:', message.plugins);  // **NEW**
        console.log('Skills:', message.skills);    // **NEW**
      }
      break;

    case 'assistant':
      console.log('Assistant:', message.message.content);
      break;

    case 'result':
      if (message.subtype === 'success') {
        console.log('Result:', message.result);
        console.log('Cost: $' + message.total_cost_usd.toFixed(4));
      }
      break;
  }
}
```

### Multi-Agent Workflow **[NEW]**

```typescript
const response = query({
  prompt: "Review the codebase, identify issues, write tests, and fix bugs",
  options: {
    model: 'claude-sonnet-4-5',
    agents: {
      'reviewer': {
        description: 'Code review specialist',
        model: 'sonnet',
        prompt: 'Review code for bugs, security issues, and best practices',
        tools: ['file_read', 'grep', 'glob']
      },
      'tester': {
        description: 'Test writing specialist',
        model: 'sonnet',
        prompt: 'Write comprehensive unit and integration tests',
        tools: ['file_read', 'file_write', 'bash']
      },
      'fixer': {
        description: 'Bug fixing specialist',
        model: 'opus',
        prompt: 'Fix bugs and implement improvements',
        tools: ['file_read', 'file_edit', 'bash']
      }
    },
    systemPrompt: 'Coordinate multiple agents to analyze and improve the codebase'
  }
});

// The model will automatically dispatch tasks to appropriate agents
for await (const message of response) {
  if (message.type === 'assistant') {
    console.log(message.message.content);
  }
}
```

### With Plugins **[NEW]**

```typescript
const response = query({
  prompt: "Run custom linting and deploy",
  options: {
    model: 'claude-sonnet-4-5',
    plugins: [
      { type: 'local', path: './plugins/custom-linter' },
      { type: 'local', path: './plugins/deployment' }
    ],
    systemPrompt: 'Use custom plugins for linting and deployment'
  }
});
```

### Dynamic Control **[NEW]**

```typescript
const response = query({
  prompt: "Refactor the codebase",
  options: {
    model: 'claude-sonnet-4-5',
    maxThinkingTokens: 2000
  }
});

// Change model mid-execution
setTimeout(async () => {
  await response.setModel('claude-opus-4');
  console.log('Switched to Opus for complex reasoning');
}, 10000);

// Increase thinking tokens for hard problems
setTimeout(async () => {
  await response.setMaxThinkingTokens(5000);
  console.log('Increased thinking token limit');
}, 20000);

// Get account info
const info = await response.accountInfo();
console.log('Account:', info.email, info.subscriptionType);
```

## Migration from Claude Code SDK

### Package Update

```bash
# Uninstall old package
npm uninstall @anthropic-ai/claude-code

# Install new package
npm install @anthropic-ai/claude-agent-sdk
```

### Import Changes

```typescript
// Before
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-code';

// After
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
```

### System Prompt Migration

```typescript
// Before (Claude Code 2.0.0)
options: {
  customSystemPrompt: "You are a helpful assistant",
  appendSystemPrompt: "Additional context"
}

// After (Agent SDK)
options: {
  systemPrompt: "You are a helpful assistant"
}

// Or with preset + append
options: {
  systemPrompt: {
    type: 'preset',
    preset: 'claude_code',
    append: 'Additional context'
  }
}
```

### New Capabilities

#### 1. Agents

```typescript
// Now you can define specialized agents
options: {
  agents: {
    'code-reviewer': {
      description: 'Reviews code',
      model: 'sonnet',
      prompt: 'Expert code reviewer',
      tools: ['file_read', 'grep']
    }
  }
}
```

#### 2. Plugins

```typescript
// Load custom plugins
options: {
  plugins: [
    { type: 'local', path: './my-plugin' }
  ]
}
```

#### 3. Enhanced Query Methods

```typescript
// New methods available
await response.setMaxThinkingTokens(1000);
const accountInfo = await response.accountInfo();
```

#### 4. Settings Control

```typescript
// Explicit control over config loading
options: {
  settingSources: ['project', 'local']
}
```

### Breaking Changes

1. **System Prompt API:** `customSystemPrompt` and `appendSystemPrompt` replaced by `systemPrompt`
2. **Settings:** No automatic config loading (must specify `settingSources`)
3. **Package Name:** All imports must use `@anthropic-ai/claude-agent-sdk`

### What Stays the Same

- ✓ `query()` function signature
- ✓ All 18 tool schemas
- ✓ Message types (with additions)
- ✓ Permission system
- ✓ Hook system
- ✓ MCP integration
- ✓ Custom tool creation

**For legacy documentation, see [Claude Code SDK](/claude-code-docs).**
