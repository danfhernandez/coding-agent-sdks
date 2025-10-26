# Coding Agent SDK Playground

A Next.js playground for testing and comparing coding agent SDKs, including:
- [OpenAI Codex SDK](https://github.com/openai/codex-sdk) (v0.49.0)
- [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk)
- [Claude Code SDK](https://github.com/anthropics/claude-code)

## Features

- Interactive chat interface for sending prompts to coding agents
- Real-time streaming of agent events (commands, file changes, tool calls, etc.)
- Session metadata display (auth method, API key, model, SDK version)
- Configurable settings (model selection, sandbox mode, git repo checks)
- Support for continuing conversations across multiple turns
- Event visualization with color-coded types

## Getting Started

1. Set your OpenAI API key:
```bash
export OPENAI_API_KEY=sk-...
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

- Enter a prompt in the text area (e.g., "Write a function to calculate factorial")
- Click **Send** to start a new conversation
- View real-time events in the output panel
- Use **Continue** to add follow-up prompts to the same thread
- Click **Start Over** to begin a new conversation

## Configuration

The settings panel allows you to configure:
- **model**: Which model to use (default: `claude-sonnet-4-5`)
- **sandboxMode**: File access level (`read-only`, `workspace-write`, `danger-full-access`)
- **skipGitRepoCheck**: Skip git repository validation
- **Override OPENAI_API_KEY**: Use a different API key for testing

Settings are automatically saved to localStorage.
