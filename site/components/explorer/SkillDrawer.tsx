"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  FileText,
  GitCommitHorizontal,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CopyButton } from "@/components/ui/CopyButton";
import type { Skill } from "@/lib/registry";

type Provenance = {
  license?: string;
  licenseDetail?: string | null;
  licenseStatus?: string;

};

type Detail = {
  skill: Skill;
  instructions: string;
  provenance: Provenance | null;
};

type SkillDrawerProps = {
  skill: Skill | null;
  onClose: () => void;
};

function stripFrontmatter(markdown: string) {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(markdown);
  return match ? markdown.slice(match[0].length) : markdown;
}

export function SkillDrawer({ skill, onClose }: SkillDrawerProps) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cache = useRef(new Map<string, Detail>());
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!skill) return;

    const cached = cache.current.get(skill.id);
    if (cached) {
      setDetail(cached);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setDetail(null);
    setError(null);

    fetch(`/api/skill?id=${encodeURIComponent(skill.id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            body?.error ?? `Request failed with ${response.status}`,
          );
        }
        return (await response.json()) as Detail;
      })
      .then((payload) => {
        cache.current.set(skill.id, payload);
        setDetail(payload);
      })
      .catch((err: Error) => {
        if (err.name !== "AbortError") setError(err.message);
      });

    return () => controller.abort();
  }, [skill]);

  useEffect(() => {
    if (!skill) return;
    const previous = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeRef.current?.focus(), 80);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab" && panelRef.current) {
        const items = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button, a[href], input, select, [tabindex="0"]',
          ),
        ).filter((item) => !item.hasAttribute("disabled"));
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
      previousFocus?.focus();
      window.removeEventListener("keydown", onKey);
    };
  }, [skill, onClose]);

  const provenance = detail?.provenance;
  const credit = detail?.skill.credit ?? skill?.credit;
  const sourceHref = credit?.href;
  const command = skill
    ? `node bin/knackhound.js export --target claude --ids ${skill.id}`
    : "";

  return (
    <AnimatePresence>
      {skill && (
        <motion.div
          className="fixed inset-0 z-[80] flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-hidden="true"
            onClick={onClose}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="skill-drawer-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="relative flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-obsidian-900/95 shadow-[-40px_0_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-5 sm:px-7">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-bone-muted">
                    {skill.domain}
                  </span>
                  <span className="font-mono text-[10px] text-bone-faint">
                    {skill.id}
                  </span>
                </div>
                <h2
                  id="skill-drawer-title"
                  className="truncate text-xl font-semibold tracking-tight text-white"
                >
                  {skill.displayName}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-bone-muted">
                  {skill.description}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close skill details"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-bone-muted transition hover:border-white/25 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {skill.deliverable && <CopyButton value={command} label="Copy export command" />}
                {sourceHref && (
                  <a
                    href={sourceHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-xs font-medium text-bone transition hover:border-white/25 hover:text-white"
                  >
                    Upstream <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <section className="mb-6 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="mb-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-bone-faint">
                  <ShieldCheck className="h-3.5 w-3.5" /> Provenance
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-bone-faint">Origin</dt>
                    <dd className="mt-0.5 text-white">
                      {credit?.pinnedCommit ? "Pinned upstream" : credit ? "External source" : "Catalog copy"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-bone-faint">License</dt>
                    <dd className="mt-0.5 text-white">
                      {provenance?.license ?? skill.license}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-bone-faint">Status</dt>
                    <dd className="mt-0.5 break-words text-white">
                      {provenance?.licenseStatus ??
                        skill.licenseDetail ??
                        "recorded"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-bone-faint">Source</dt>
                    <dd className="mt-0.5 break-all text-white">
                      {credit?.label ?? "Original source unverified"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-bone-faint">Files</dt>
                    <dd className="mt-0.5 text-white">{skill.files}</dd>
                  </div>
                </dl>
                {credit?.pinnedCommit && (
                  <div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-3 font-mono text-[10px] text-bone-faint">
                    <GitCommitHorizontal className="h-3 w-3" />
                    {credit.pinnedCommit.slice(0, 12)}
                  </div>
                )}
              </section>

              <div className="mb-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-bone-faint">
                <FileText className="h-3.5 w-3.5" /> {skill.deliverable ? "SKILL.md" : "Metadata only"}
              </div>

              {!detail && !error && (
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.015] px-4 py-8 text-sm text-bone-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  Loading instructions…
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-white/12 bg-white/[0.03] px-4 py-6 text-sm text-bone">
                  {error}
                </div>
              )}

              {detail && (
                <div className="prose-skill">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      a: ({ node: _node, ...props }) => (
                        <a {...props} target="_blank" rel="noreferrer" />
                      ),
                    }}
                  >
                    {stripFrontmatter(detail.instructions)}
                  </ReactMarkdown>
                </div>
              )}
            </div>

            {skill.deliverable && <div className="border-t border-white/[0.08] bg-obsidian-950/60 px-5 py-3 backdrop-blur sm:px-7">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="shrink-0 font-mono text-[10px] text-bone-faint">
                  $
                </span>
                <code className="whitespace-nowrap font-mono text-[11px] text-bone">
                  {command}
                </code>
                <CopyButton
                  value={command}
                  compact
                  label="Copy command"
                  className="ml-auto shrink-0"
                />
              </div>
            </div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
