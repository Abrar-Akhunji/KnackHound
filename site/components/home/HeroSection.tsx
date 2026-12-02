"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Compass,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { PlaybookLink } from "@/components/navigation/PlaybookTransition";
import { HeroAuraField } from "./HeroAuraField";
import { HeroProviderArc } from "./HeroProviderArc";
import { HeroSearchBar } from "./HeroSearchBar";

type HeroPreset = {
  stackLabel: string;
  outcomeLabel: string;
  prompt: string;
};

const PRESETS: HeroPreset[] = [
  {
    stackLabel: "React & UI",
    outcomeLabel: "verified proof",
    prompt: "Redesign my portfolio website in React",
  },
  {
    stackLabel: "Motion & 3D",
    outcomeLabel: "live Playbook",
    prompt: "Build an interactive WebGL hero with smooth scroll",
  },
  {
    stackLabel: "Security & Ops",
    outcomeLabel: "zero guesses",
    prompt: "Review my Helm chart and Kubernetes manifests for security issues",
  },
  {
    stackLabel: "APIs & Data",
    outcomeLabel: "staged checks",
    prompt: "Design a multi-tenant Postgres schema with Prisma",
  },
];

const num = new Intl.NumberFormat("en");

type Props = {
  stats: { skills: number; resources: number; domains: number; featured: number };
  atlas: { discovered: number; routable: number };
  motionCount: number;
  mcpUrl: string;
  guideUrl: string;
};

export function HeroSection({ stats, atlas, motionCount, mcpUrl, guideUrl }: Props) {
  const [presetIndex, setPresetIndex] = useState(0);
  const preset = PRESETS[presetIndex];

  const cyclePreset = () => {
    setPresetIndex((prev) => (prev + 1) % PRESETS.length);
  };

  return (
    <section className="kh-hero kh-hero-centered" aria-labelledby="kh-hero-title">
      <HeroAuraField />

      <div className="kh-hero-stage">
        <HeroProviderArc mcpUrl={mcpUrl} guideUrl={guideUrl} />

        <h1 id="kh-hero-title" className="kh-hero-headline">
          <span className="kh-hl-line">
            <span>Route every</span>{" "}
            <span className="kh-pill-group">
              <button
                type="button"
                onClick={cyclePreset}
                className="kh-pill-token is-blaze"
                data-cursor="Cycle"
              >
                <Compass size={22} strokeWidth={2.2} aria-hidden="true" />
                <span>agent task</span>
              </button>
              <span>.</span>
            </span>
          </span>
          <span className="kh-hl-line is-muted">
            <span>Built for your</span>{" "}
            <span className="kh-pill-group">
              <button
                type="button"
                onClick={cyclePreset}
                className="kh-pill-token is-amber"
                data-cursor="Switch"
              >
                <Sparkles size={20} strokeWidth={2.2} aria-hidden="true" />
                <span>{preset.stackLabel}</span>
              </button>
              <span>,</span>
            </span>
          </span>
          <span className="kh-hl-line is-muted">
            <span>backed by</span>{" "}
            <Link href="/skills" className="kh-pill-inline" data-cursor="Browse">
              <Terminal size={20} strokeWidth={2.1} aria-hidden="true" />
              <span>{stats.skills} skills</span>
            </Link>{" "}
            <span>&amp;</span>{" "}
            <span className="kh-pill-group">
              <button
                type="button"
                onClick={cyclePreset}
                className="kh-pill-token is-paper"
                data-cursor="Proof"
              >
                <ShieldCheck size={20} strokeWidth={2.2} aria-hidden="true" />
                <span>{preset.outcomeLabel}</span>
              </button>
              <span>.</span>
            </span>
          </span>
        </h1>

        <p className="kh-lede kh-hero-lede">
          Describe the job. KnackHound tracks down instructions, references and checks from{" "}
          <strong>{stats.skills} curated skills</strong>,{" "}
          <strong>{num.format(atlas.routable)} verified community skills</strong>,{" "}
          <strong>{stats.resources} resources</strong> and{" "}
          <strong>{motionCount} Motion Playbook components</strong>—and says no when nothing fits.
        </p>

        <HeroSearchBar defaultPlaceholder={preset.prompt} />

        <div className="kh-hero-links kh-hero-links-centered">
          <Link href="/mcp" data-cursor="Connect">
            Connect your agent <ArrowUpRight size={16} />
          </Link>
          <PlaybookLink className="kh-hero-playbook" data-cursor="Daylight">
            <span className="toggle-sun" aria-hidden="true" />
            <span>Motion Playbook</span>
          </PlaybookLink>
        </div>
      </div>
    </section>
  );
}
