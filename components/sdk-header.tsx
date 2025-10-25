import { Button } from "@/components/ui/button";
import Link from "next/link";

type SDK = "codex" | "agent" | "claude-code";
type View = "playground" | "docs";

type SDKHeaderProps = {
  currentSDK: SDK;
  currentView: View;
  title: string;
  version: string;
  extraButtons?: React.ReactNode;
};

const sdkConfig = {
  codex: {
    playgroundPath: "/",
    docsPath: "/docs",
    label: "Codex SDK",
  },
  "claude-code": {
    playgroundPath: "/claude-code-playground",
    docsPath: "/claude-code-docs",
    label: "Claude Code SDK",
  },
  agent: {
    playgroundPath: "/agent-playground",
    docsPath: "/agent-sdk-docs",
    label: "Claude Agent SDK",
  },
};

export function SDKHeader({ currentSDK, currentView, title, version, extraButtons }: SDKHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-200 dark:border-zinc-800">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {title}
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{version}</p>
      </div>
      <div className="flex gap-2">
        <div className="flex gap-1 border border-zinc-300 dark:border-zinc-700 rounded-md p-1">
          {(Object.keys(sdkConfig) as SDK[]).map((sdk) => {
            const config = sdkConfig[sdk];
            const path = currentView === "playground" ? config.playgroundPath : config.docsPath;
            const isActive = sdk === currentSDK;

            return isActive ? (
              <Button key={sdk} variant="default" size="sm" className="h-7 text-xs">
                {config.label}
              </Button>
            ) : (
              <Link key={sdk} href={path}>
                <Button variant="ghost" size="sm" className="h-7 text-xs">
                  {config.label}
                </Button>
              </Link>
            );
          })}
        </div>
        <div className="flex gap-1 border border-zinc-300 dark:border-zinc-700 rounded-md p-1">
          {currentView === "playground" ? (
            <>
              <Button variant="default" size="sm" className="h-7 text-xs">
                Playground
              </Button>
              <Link href={sdkConfig[currentSDK].docsPath}>
                <Button variant="ghost" size="sm" className="h-7 text-xs">
                  Docs
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href={sdkConfig[currentSDK].playgroundPath}>
                <Button variant="ghost" size="sm" className="h-7 text-xs">
                  Playground
                </Button>
              </Link>
              <Button variant="default" size="sm" className="h-7 text-xs">
                Docs
              </Button>
            </>
          )}
        </div>
        {extraButtons}
      </div>
    </div>
  );
}
