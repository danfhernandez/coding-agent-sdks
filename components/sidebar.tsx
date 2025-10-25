"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";

type SDK = "codex" | "claude-code" | "agent";

const sdkConfig = {
  codex: {
    label: "Codex SDK",
    playgroundPath: "/",
    docsPath: "/docs",
    version: "@openai/codex-sdk v0.49.0",
  },
  "claude-code": {
    label: "Claude Code SDK",
    playgroundPath: "/claude-code-playground",
    docsPath: "/claude-code-docs",
    version: "@anthropic-ai/claude-code v2.0.0",
  },
  agent: {
    label: "Claude Agents SDK",
    playgroundPath: "/agent-playground",
    docsPath: "/agent-sdk-docs",
    version: "@anthropic-ai/claude-agent-sdk v0.1.27",
  },
};

interface SidebarProps {
  currentSDK: SDK;
}

export function Sidebar({ currentSDK }: SidebarProps) {
  const pathname = usePathname();
  const config = sdkConfig[currentSDK];
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSDKChange = (newSDK: SDK) => {
    const newConfig = sdkConfig[newSDK];

    // If currently on playground, go to new SDK's playground, otherwise go to docs
    const isPlayground = pathname === config.playgroundPath;
    window.location.href = isPlayground ? newConfig.playgroundPath : newConfig.docsPath;
    setIsOpen(false);
  };

  return (
    <div className="w-72 bg-white dark:bg-zinc-800 flex flex-col fixed left-0 top-0 bottom-0">
      <div className="p-6">
        <h1 className="text-lg font-bold text-zinc-600 dark:text-zinc-400 font-mono">
          coding agent sdks
        </h1>
      </div>

      <div className="px-6 mb-6" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-3 py-2 text-left border rounded-md bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center justify-between"
        >
          <div>
            <div className="text-lg font-medium">{config.label}</div>
            <div className="text-[0.625rem] text-zinc-500 dark:text-zinc-400 font-mono">{config.version}</div>
          </div>
          <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <div className="absolute mt-1 w-[calc(16rem-3rem)] bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-600 rounded-md shadow-lg z-10">
            {(Object.entries(sdkConfig) as [SDK, typeof sdkConfig[SDK]][]).map(([key, sdk]) => (
              <button
                key={key}
                onClick={() => handleSDKChange(key)}
                className={`w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                  key === currentSDK ? 'bg-zinc-50 dark:bg-zinc-800' : ''
                } first:rounded-t-md last:rounded-b-md`}
              >
                <div className="text-lg font-medium text-zinc-900 dark:text-zinc-100">{sdk.label}</div>
                <div className="text-[0.625rem] text-zinc-500 dark:text-zinc-400 font-mono">{sdk.version}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      <nav className="flex-1 px-4">
        <Link
          href={config.playgroundPath}
          className={`flex items-center py-3 mb-1 relative transition-all duration-500 ease-in-out ${
            pathname === config.playgroundPath
              ? "text-zinc-900 dark:text-zinc-50 text-xl font-bold pl-7"
              : "text-zinc-600 dark:text-zinc-400 text-base font-medium hover:text-zinc-900 dark:hover:text-zinc-50 hover:scale-105 pl-3"
          }`}
        >
          <span className={`absolute left-2 w-1 h-6 bg-zinc-900 dark:bg-zinc-50 transition-all duration-500 ease-in-out origin-center ${
            pathname === config.playgroundPath ? 'opacity-100 scale-100' : 'opacity-0 scale-y-50'
          }`} />
          Playground
        </Link>
        <Link
          href={config.docsPath}
          className={`flex items-center py-3 relative transition-all duration-500 ease-in-out ${
            pathname === config.docsPath
              ? "text-zinc-900 dark:text-zinc-50 text-xl font-bold pl-7"
              : "text-zinc-600 dark:text-zinc-400 text-base font-medium hover:text-zinc-900 dark:hover:text-zinc-50 hover:scale-105 pl-3"
          }`}
        >
          <span className={`absolute left-2 w-1 h-6 bg-zinc-900 dark:bg-zinc-50 transition-all duration-500 ease-in-out origin-center ${
            pathname === config.docsPath ? 'opacity-100 scale-100' : 'opacity-0 scale-y-50'
          }`} />
          Docs
        </Link>
      </nav>
    </div>
  );
}
