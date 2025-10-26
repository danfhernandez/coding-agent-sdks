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

interface HeaderNavProps {
  currentSDK: SDK;
}

export function HeaderNav({ currentSDK }: HeaderNavProps) {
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

  const isPlayground = pathname === config.playgroundPath;
  const isDocs = pathname === config.docsPath;
  const isCompare = pathname === "/compare";

  return (
    <header className="sticky top-0 z-10 w-full border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
      <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="px-3 py-2 text-left border rounded-md bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
          >
            <div>
              <div className="text-base font-medium">{config.label}</div>
              <div className="text-[0.625rem] text-zinc-500 dark:text-zinc-400 font-mono">{config.version}</div>
            </div>
              <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

          {isOpen && (
            <div className="absolute mt-1 min-w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-600 rounded-md shadow-lg z-10">
              {(Object.entries(sdkConfig) as [SDK, typeof sdkConfig[SDK]][]).map(([key, sdk]) => (
                <button
                  key={key}
                  onClick={() => handleSDKChange(key)}
                  className={`w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                    key === currentSDK ? 'bg-zinc-50 dark:bg-zinc-800' : ''
                  } first:rounded-t-md last:rounded-b-md whitespace-nowrap`}
                >
                  <div className="text-base font-medium text-zinc-900 dark:text-zinc-100">{sdk.label}</div>
                  <div className="text-[0.625rem] text-zinc-500 dark:text-zinc-400 font-mono">{sdk.version}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <nav className="flex gap-6">
          <Link
            href={config.playgroundPath}
            className={`text-sm pb-1 border-b-2 transition-colors ${
              isPlayground
                ? "border-zinc-900 dark:border-zinc-50 text-zinc-900 dark:text-zinc-50"
                : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
            }`}
          >
            Playground
          </Link>
          <Link
            href={config.docsPath}
            className={`text-sm pb-1 border-b-2 transition-colors ${
              isDocs
                ? "border-zinc-900 dark:border-zinc-50 text-zinc-900 dark:text-zinc-50"
                : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
            }`}
          >
            Docs
          </Link>
          <Link
            href="/compare"
            className={`text-sm pb-1 border-b-2 transition-colors ${
              isCompare
                ? "border-zinc-900 dark:border-zinc-50 text-zinc-900 dark:text-zinc-50"
                : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
            }`}
          >
            Compare
          </Link>
        </nav>
      </div>
    </header>
  );
}
