"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, Radar } from "lucide-react";

type DemoBrief = {
  text: string;
  domain: string;
  stages: string;
};

const AUTONOMOUS_BRIEFS: DemoBrief[] = [
  {
    text: "Redesign my portfolio website in React",
    domain: "ui-ux · frontend",
    stages: "READY · 2 stages",
  },
  {
    text: "Audit my Helm chart and Kubernetes manifests for security",
    domain: "security-bug-bounty",
    stages: "READY · 3 stages",
  },
  {
    text: "Build an interactive WebGL hero with smooth scroll",
    domain: "motion-playbook · frontend",
    stages: "READY · 3 stages",
  },
  {
    text: "Design a multi-tenant Postgres schema with Prisma",
    domain: "backend-api · architecture",
    stages: "READY · 2 stages",
  },
];

function inferRoutePreview(query: string): { domain: string; status: string } {
  const q = query.trim().toLowerCase();
  if (!q) return { domain: "router", status: "STANDBY" };
  if (/react|next|ui|ux|design|css|tailwind|portfolio|component/.test(q)) {
    return { domain: "ui-ux · frontend", status: "READY · MATCH" };
  }
  if (/helm|k8s|kubernetes|security|auth|owasp|audit/.test(q)) {
    return { domain: "security", status: "READY · MATCH" };
  }
  if (/motion|webgl|three|3d|scroll|shader|dither|animation/.test(q)) {
    return { domain: "motion-playbook", status: "READY · MATCH" };
  }
  if (/postgres|prisma|sql|api|backend|db|schema/.test(q)) {
    return { domain: "backend-api", status: "READY · MATCH" };
  }
  return { domain: "sniffing", status: "SNIFF → TRACK" };
}

export function HeroSearchBar({ defaultPlaceholder }: { defaultPlaceholder: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [taskInput, setTaskInput] = useState("");
  const [focused, setFocused] = useState(false);
  const [briefIndex, setBriefIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const currentDemo = AUTONOMOUS_BRIEFS[briefIndex];

  // Autonomous ghost-typing loop when user is not editing.
  useEffect(() => {
    if (reduced || focused || taskInput.length > 0) return;

    let timer: ReturnType<typeof setTimeout>;
    if (charCount < currentDemo.text.length) {
      timer = setTimeout(() => setCharCount((c) => c + 1), 42);
    } else {
      timer = setTimeout(() => {
        setCharCount(0);
        setBriefIndex((idx) => (idx + 1) % AUTONOMOUS_BRIEFS.length);
      }, 2400);
    }
    return () => clearTimeout(timer);
  }, [charCount, briefIndex, currentDemo.text.length, focused, reduced, taskInput.length]);

  const userRoute = useMemo(() => inferRoutePreview(taskInput), [taskInput]);

  const isGhostActive = !focused && taskInput.length === 0;
  const ghostText = reduced ? currentDemo.text : currentDemo.text.slice(0, charCount);
  const ghostReady = reduced || charCount >= currentDemo.text.length;

  const badgeText = isGhostActive
    ? ghostReady
      ? currentDemo.stages
      : `SNIFFING · ${currentDemo.domain}`
    : userRoute.status;

  const handlePointerMove = (e: PointerEvent<HTMLFormElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--bar-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--bar-y", `${e.clientY - rect.top}px`);
  };

  const acceptDemo = () => {
    const value = currentDemo.text;
    setTaskInput(value);
    inputRef.current?.focus();
  };

  return (
    <form
      ref={formRef}
      className={`kh-find kh-find-autonomous ${focused ? "is-focused" : ""} ${isGhostActive ? "is-autonomous" : ""}`}
      {...{
        toolname: "open_task_finder",
        tooldescription: "Open the KnackHound task finder with a brief to browse matching skill kits.",
      }}
      action="/mcp"
      method="get"
      role="search"
      onPointerMove={handlePointerMove}
      onSubmit={(e) => {
        if (!taskInput.trim()) {
          e.preventDefault();
          setTaskInput(currentDemo.text);
          requestAnimationFrame(() => formRef.current?.submit());
        }
      }}
    >
      <span className="kh-find-orbit" aria-hidden="true" />
      <span className="kh-find-glow" aria-hidden="true" />

      <label htmlFor="kh-task" className="sr-only">
        Describe your task
      </label>

      <div className="kh-find-field">
        <Radar size={17} className="kh-find-radar" aria-hidden="true" />
        <div className="kh-find-input-wrap">
          <input
            ref={inputRef}
            id="kh-task"
            name="task"
            {...{ toolparamdescription: "A brief describing the task and its constraints." }}
            value={taskInput}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setTaskInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Tab" && !taskInput && currentDemo.text) {
                e.preventDefault();
                acceptDemo();
              }
            }}
            placeholder={focused ? defaultPlaceholder : ""}
            autoComplete="off"
            maxLength={400}
          />
          {isGhostActive && (
            <span className="kh-find-ghost" aria-hidden="true">
              <span>{ghostText}</span>
              {!reduced && <i className="kh-find-caret" />}
            </span>
          )}
        </div>

        <button
          type="button"
          className={`kh-find-telemetry ${ghostReady || taskInput.trim() ? "is-ready" : ""}`}
          onClick={isGhostActive ? acceptDemo : undefined}
          title={isGhostActive ? "Click to fill this brief" : userRoute.domain}
          tabIndex={isGhostActive ? 0 : -1}
          data-cursor="Fill"
        >
          <i aria-hidden="true" />
          <span>{badgeText}</span>
        </button>
      </div>

      <button type="submit" className="kh-find-submit" data-cursor="Ready">
        <span className="kh-submit-words">
          <span>Track it</span>
          <span aria-hidden="true">Track it</span>
        </span>
        <span className="kh-submit-orb" aria-hidden="true">
          <ArrowRight size={16} />
        </span>
      </button>
    </form>
  );
}
