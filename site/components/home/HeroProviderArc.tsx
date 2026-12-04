"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, X } from "lucide-react";
import { platforms, type Platform } from "@/lib/platforms";
import { BrandMark } from "@/components/BrandLogo";

function ProviderGlyph({ platform }: { platform: Platform }) {
  if (platform.icon) {
    return (
      <svg className="kh-provider-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={platform.icon.path} />
        {platform.id === "gemini-cli" && <rect x="4" y="21" width="16" height="2" rx="1" />}
      </svg>
    );
  }
  if (platform.id === "chatgpt") {
    return (
      <svg className="kh-provider-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M12 3.2a4.3 4.3 0 0 1 3.9 2.5 4.3 4.3 0 0 1 4.9 4.5 4.3 4.3 0 0 1-1.9 4.6 4.3 4.3 0 0 1-3.1 6 4.3 4.3 0 0 1-5-.9 4.3 4.3 0 0 1-5-4.3 4.3 4.3 0 0 1 1.7-4.8 4.3 4.3 0 0 1 4.5-7.6Z" />
        <circle cx="12" cy="12" r="2.6" />
      </svg>
    );
  }
  if (platform.id === "codex") {
    return (
      <svg className="kh-provider-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2.5 20 7v10l-8 4.5L4 17V7z" />
        <path d="m8.5 10 2.5 2-2.5 2M12.5 14h3" />
      </svg>
    );
  }
  if (platform.id === "antigravity") {
    return (
      <svg className="kh-provider-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3.5 4.8 19.5c2.2-1.8 4.6-2.7 7.2-2.7s5 .9 7.2 2.7L12 3.5Z" />
        <circle cx="12" cy="12.6" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return <span className="kh-provider-fallback">{platform.name.slice(0, 2)}</span>;
}

function quickSnippet(platform: Platform, mcpUrl: string, guideUrl: string): string {
  switch (platform.id) {
    case "claude-code":
      return `claude mcp add --transport http knackhound ${mcpUrl}`;
    case "cursor":
      return JSON.stringify({ mcpServers: { knackhound: { url: mcpUrl } } });
    case "copilot":
      return JSON.stringify({ servers: { knackhound: { type: "http", url: mcpUrl } } });
    case "gemini-cli":
      return JSON.stringify({ mcpServers: { knackhound: { httpUrl: mcpUrl } } });
    case "windsurf":
      return JSON.stringify({ mcpServers: { knackhound: { serverUrl: mcpUrl } } });
    case "codex":
      return "node bin/knackhound.js mcp-config --target codex";
    case "antigravity":
      return "node bin/knackhound.js mcp-config --target antigravity";
    case "chatgpt":
    case "gemini":
      return `Use KnackHound (${guideUrl}). Pick the route for my task: `;
    default:
      return mcpUrl;
  }
}

const LEFT_PROVIDERS = platforms.slice(0, 6);
const RIGHT_PROVIDERS = platforms.slice(6);
const lanes = [-88, -60, -35, -14, 14, 35, 60, 88];

type Props = {
  mcpUrl: string;
  guideUrl: string;
};

export function HeroProviderArc({ mcpUrl, guideUrl }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [centerActive, setCenterActive] = useState(false);
  const [pulseEpoch, setPulseEpoch] = useState(0);
  const [copied, setCopied] = useState(false);
  const laneGradient = useId();

  useEffect(() => {
    setCopied(false);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  const selectedPlatform = selectedId ? platforms.find((p) => p.id === selectedId) : null;
  const triggerHubWave = () => {
    setCenterActive(true);
    setPulseEpoch((n) => n + 1);
  };

  const renderTile = (platform: Platform, slotOffset: number) => {
    const isSelected = selectedId === platform.id;
    const isLit = isSelected || hoveredId === platform.id;
    const hop = Math.abs(slotOffset);
    return (
      <li
        key={platform.id}
        style={{ "--hop": hop } as CSSProperties}
        className={`kh-arc-slot ${isLit ? "is-lit" : ""}`}
      >
        <button
          type="button"
          className={`kh-arc-tile kh-provider-tile ${isSelected ? "is-selected" : ""}`}
          aria-pressed={isSelected}
          aria-label={`${platform.name} — ${platform.method}`}
          data-cursor={platform.name}
          onPointerEnter={() => setHoveredId(platform.id)}
          onPointerLeave={() => setHoveredId((curr) => (curr === platform.id ? null : curr))}
          onFocus={() => setHoveredId(platform.id)}
          onBlur={() => setHoveredId((curr) => (curr === platform.id ? null : curr))}
          onClick={() => setSelectedId((curr) => (curr === platform.id ? null : platform.id))}
        >
          <ProviderGlyph platform={platform} />
          <span className="kh-arc-tooltip">
            <strong>{platform.name}</strong>
            <small>{platform.method}</small>
          </span>
        </button>
      </li>
    );
  };

  const handleCopy = async () => {
    if (!selectedPlatform) return;
    try {
      await navigator.clipboard.writeText(quickSnippet(selectedPlatform, mcpUrl, guideUrl));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div
      className="kh-arc-wrap"
      data-hub-wave={centerActive ? "true" : undefined}
      aria-label="Connected AI agents and editors"
    >
      <div className="kh-arc-network">
        <svg className="kh-arc-lanes" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={laneGradient}>
              <stop offset="0%" stopOpacity="0" />
              <stop offset="21%" stopOpacity=".44" />
              <stop offset="50%" stopOpacity=".8" />
              <stop offset="79%" stopOpacity=".44" />
              <stop offset="100%" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g key={pulseEpoch} stroke={`url(#${laneGradient})`}>
            {lanes.map((lane) => (
              <path key={lane} vectorEffect="non-scaling-stroke" d={`M0 ${100 + lane}C185 ${100 + lane} 285 ${100 + lane * .13} 500 100S815 ${100 + lane} 1000 ${100 + lane}`} />
            ))}
          </g>
        </svg>
        <ul className="kh-arc-tiles" role="list">
          {LEFT_PROVIDERS.map((p, idx) => renderTile(p, idx - 6))}
        </ul>

        <div className="kh-arc-slot is-center">
          <button
            type="button"
            className={`kh-arc-tile tone-blaze kh-arc-hub ${centerActive ? "is-pulsing" : ""}`}
            aria-label="KnackHound — pulse connected agents"
            data-cursor="Pulse"
            data-cursor-label="KnackHound"
            onPointerEnter={triggerHubWave}
            onPointerLeave={() => setCenterActive(false)}
            onFocus={triggerHubWave}
            onBlur={() => setCenterActive(false)}
            onClick={triggerHubWave}
          >
            <span className="kh-hub-sonar" aria-hidden="true">
              <i />
              <i />
            </span>
            <BrandMark className="kh-arc-brand" />
          </button>
        </div>

        <ul className="kh-arc-tiles" role="list">
          {RIGHT_PROVIDERS.map((p, idx) => renderTile(p, idx + 1))}
        </ul>
      </div>

      <div className="kh-provider-dock" aria-live="polite">
        {selectedPlatform && (
          <div className="kh-provider-card">
            <div className="kh-provider-card-head">
              <span className="kh-provider-card-icon">
                <ProviderGlyph platform={selectedPlatform} />
              </span>
              <div>
                <strong>{selectedPlatform.name}</strong>
                <span>{selectedPlatform.method}</span>
              </div>
              <button
                type="button"
                className="kh-provider-close"
                aria-label={`Close ${selectedPlatform.name} setup`}
                onClick={() => setSelectedId(null)}
              >
                <X size={14} />
              </button>
            </div>
            <div className="kh-provider-card-cmd">
              <code>{quickSnippet(selectedPlatform, mcpUrl, guideUrl)}</code>
              <button type="button" onClick={handleCopy} className="kh-provider-copy" data-cursor="Copy">
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <Link href={`/mcp?client=${encodeURIComponent(selectedPlatform.id)}`} className="kh-provider-open" data-cursor="Setup">
                <span>Setup</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
