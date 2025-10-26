"use client";

import { HeaderNav } from "@/components/header-nav";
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

export default function ClaudeCodeDocsPage() {
  const [markdown, setMarkdown] = useState("");
  const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([]);

  useEffect(() => {
    fetch("/docs/claude-code-sdk.md")
      .then((res) => res.text())
      .then((text) => {
        setMarkdown(text);

        // Parse headings for table of contents
        const headingRegex = /^(#{2,3})\s+(.+)$/gm;
        const matches = [];
        let match;

        while ((match = headingRegex.exec(text)) !== null) {
          const level = match[1].length;
          const text = match[2];
          const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
          matches.push({ id, text, level });
        }

        setHeadings(matches);
      });
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-900">
      <HeaderNav currentSDK="claude-code" />

      <main className="max-w-7xl mx-auto px-8 pt-4 pb-8">
        <div className="flex gap-8">
          {/* Table of Contents */}
          <div className="w-48 flex-shrink-0 sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-auto pt-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">On this page</h3>
            <nav className="space-y-1">
              {headings.map((heading) => (
                <button
                  key={heading.id}
                  onClick={() => scrollToSection(heading.id)}
                  className={`block text-left text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer ${
                    heading.level === 3 ? 'pl-3' : ''
                  }`}
                >
                  {heading.text}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="markdown-content flex-1">
            <div className="mb-8 pb-6 border-b border-zinc-200 dark:border-zinc-800">
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Claude Code SDK</h1>
            </div>
            <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => {
                const id = String(children).toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
                return <h1 id={id} className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-4 mt-8 first:mt-0">{children}</h1>;
              },
              h2: ({ children }) => {
                const id = String(children).toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
                return <h2 id={id} className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-2 mt-8 pb-1.5 border-b border-zinc-200 dark:border-zinc-800">{children}</h2>;
              },
              h3: ({ children }) => {
                const id = String(children).toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
                return <h3 id={id} className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-1 mt-4">{children}</h3>;
              },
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
        </div>
      </main>
    </div>
  );
}
