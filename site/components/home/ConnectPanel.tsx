"use client";

import { useState } from "react";
import { CopyButton } from "@/components/ui/CopyButton";

type Snippet = { id: string; label: string; where: string; code: string };

export function ConnectPanel({ mcpUrl, guideUrl, repositoryUrl }: { mcpUrl: string; guideUrl: string; repositoryUrl: string }) {
  const prompt = `Use KnackHound (${repositoryUrl}). Read its task map at ${guideUrl}, pick the route for my task, and read only the skill for the current stage. My task: `;
  const snippets: Snippet[] = [
    { id: "claude-code", label: "Claude Code", where: "Terminal", code: `claude mcp add --transport http knackhound ${mcpUrl}` },
    { id: "cursor", label: "Cursor", where: ".cursor/mcp.json", code: JSON.stringify({ mcpServers: { knackhound: { url: mcpUrl } } }, null, 2) },
    { id: "copilot", label: "VS Code · Copilot", where: ".vscode/mcp.json", code: JSON.stringify({ servers: { knackhound: { type: "http", url: mcpUrl } } }, null, 2) },
    { id: "gemini-cli", label: "Gemini CLI", where: "~/.gemini/settings.json", code: JSON.stringify({ mcpServers: { knackhound: { httpUrl: mcpUrl } } }, null, 2) },
    { id: "windsurf", label: "Windsurf", where: "mcp_config.json", code: JSON.stringify({ mcpServers: { knackhound: { serverUrl: mcpUrl } } }, null, 2) },
    { id: "codex", label: "Codex · Antigravity", where: "From a KnackHound checkout", code: "npm ci\nnode bin/knackhound.js mcp-config --target codex        # Codex TOML\nnode bin/knackhound.js mcp-config --target antigravity  # Antigravity JSON" },
    { id: "chat", label: "ChatGPT · Gemini · Claude.ai", where: "Paste into the chat, then add your task", code: prompt },
  ];
  const [active, setActive] = useState(snippets[0].id);
  const snippet = snippets.find(({ id }) => id === active)!;

  return (
    <div className="kh-connect-panel">
      <div className="kh-connect-url">
        <span>MCP endpoint</span>
        <code>{mcpUrl}</code>
        <CopyButton value={mcpUrl} label="Copy URL" compact />
      </div>
      <div role="tablist" aria-label="Client" className="kh-connect-tabs">
        {snippets.map(({ id, label }) => (
          <button key={id} role="tab" aria-selected={id === active} aria-controls="kh-connect-code" onClick={() => setActive(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="kh-connect-code" id="kh-connect-code" role="tabpanel">
        <div className="kh-connect-where">
          <span>{snippet.where}</span>
          <CopyButton value={snippet.code} compact />
        </div>
        <pre><code>{snippet.code}</code></pre>
      </div>
    </div>
  );
}
