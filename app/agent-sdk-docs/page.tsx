"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useState } from "react";
import { Light as SyntaxHighlighter } from "react-syntax-highlighter";
import typescript from "react-syntax-highlighter/dist/esm/languages/hljs/typescript";
import bash from "react-syntax-highlighter/dist/esm/languages/hljs/bash";
import { atomOneLight } from "react-syntax-highlighter/dist/esm/styles/hljs";

SyntaxHighlighter.registerLanguage("typescript", typescript);
SyntaxHighlighter.registerLanguage("bash", bash);

// Custom theme with darker comments for better contrast
const customAtomOneLight = {
  ...atomOneLight,
  'hljs-comment': {
    ...atomOneLight['hljs-comment'],
    color: '#6b7280', // Darker grey for better contrast
  },
};

export default function AgentSDKDocsPage() {
  const [markdown, setMarkdown] = useState("");

  useEffect(() => {
    fetch("/docs/claude-agent-sdk.md")
      .then((res) => res.text())
      .then((text) => setMarkdown(text));
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 p-6">
      <main className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                Claude Agent SDK API Reference
              </h1>
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
                RECOMMENDED
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">@anthropic-ai/claude-agent-sdk v0.1.27</p>
          </div>
          <div className="flex gap-2">
            <Link href="/claude-code-docs">
              <Button variant="outline" size="sm">
                View Legacy SDK
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm">
                ← Playground
              </Button>
            </Link>
          </div>
        </div>

        <div className="markdown-content">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => (
                <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-4 mt-8 first:mt-0">{children}</h1>
              ),
              h2: ({ children }) => (
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-2 mt-8 pb-1.5 border-b border-zinc-200 dark:border-zinc-800">{children}</h2>
              ),
              h3: ({ children }) => (
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-1 mt-4">{children}</h3>
              ),
              h4: ({ children }) => (
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1 mt-3">{children}</h4>
              ),
              p: ({ children }) => (
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 leading-relaxed">{children}</p>
              ),
              code: ({ inline, className, children, ...props }: any) => {
                const match = /language-(\w+)/.exec(className || "");
                const language = match ? match[1] : "";

                return !inline && language ? (
                  <SyntaxHighlighter
                    style={customAtomOneLight}
                    language={language}
                    PreTag="div"
                    customStyle={{
                      margin: 0,
                      marginBottom: "0.75rem",
                      padding: "0.625rem",
                      fontSize: "0.75rem",
                      lineHeight: "1.5",
                      borderRadius: "0.375rem",
                      border: "1px solid #e4e4e7",
                      backgroundColor: "#f4f4f5",
                    }}
                    {...props}
                  >
                    {String(children).replace(/\n$/, "")}
                  </SyntaxHighlighter>
                ) : (
                  <code className="text-xs bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-1 py-0.5 rounded font-mono" {...props}>
                    {children}
                  </code>
                );
              },
              pre: ({ children }) => <>{children}</>,
              ul: ({ children }) => (
                <ul className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 ml-3 space-y-1 list-disc list-inside">{children}</ul>
              ),
              li: ({ children }) => (
                <li className="text-sm text-zinc-600 dark:text-zinc-400">{children}</li>
              ),
              strong: ({ children }) => (
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{children}</strong>
              ),
              hr: () => (
                <hr className="my-6 border-zinc-200 dark:border-zinc-800" />
              ),
              table: ({ children }) => (
                <div className="overflow-x-auto mb-4">
                  <table className="w-full text-xs border-collapse">{children}</table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="border-b border-zinc-300 dark:border-zinc-700">{children}</thead>
              ),
              tbody: ({ children }) => (
                <tbody>{children}</tbody>
              ),
              tr: ({ children }) => (
                <tr className="border-b border-zinc-200 dark:border-zinc-800">{children}</tr>
              ),
              th: ({ children }) => (
                <th className="text-left py-1.5 px-2 font-semibold text-zinc-900 dark:text-zinc-100">{children}</th>
              ),
              td: ({ children }) => (
                <td className="py-1.5 px-2 text-zinc-700 dark:text-zinc-300">{children}</td>
              ),
            }}
          >
            {markdown}
          </ReactMarkdown>
        </div>
      </main>
    </div>
  );
}
