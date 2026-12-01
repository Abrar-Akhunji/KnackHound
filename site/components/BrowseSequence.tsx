"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen, Boxes, Cable } from "lucide-react";
import { useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";

const entries = [
  {
    title: "Skills",
    href: "/skills",
    description: "Find task-specific instructions for your coding agent.",
    Icon: BookOpen,
  },
  {
    title: "Resources",
    href: "/resources",
    description: "Browse developer tools, libraries, and references by category.",
    Icon: Boxes,
  },
  {
    title: "MCP integration",
    href: "/mcp",
    description: "Set up your agent to search the catalog and read skills.",
    Icon: Cable,
  },
];

export function BrowseSequence({
  skills,
  resources,
  domains,
}: {
  skills: number;
  resources: number;
  domains: number;
}) {
  const list = useRef<HTMLOListElement>(null);
  const [visible, setVisible] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const active = hovered ?? focused ?? visible;

  const { scrollYProgress } = useScroll({ target: list, offset: ["start center", "end center"] });
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    setVisible(Math.min(entries.length - 1, Math.floor(progress * entries.length)));
  });

  const notes = [`${skills} entries`, `${resources} entries`, "Setup guide"];

  return (
    <section className="browse-sequence" id="browse" aria-labelledby="browse-title">
      <header className="browse-heading">
        <h2 id="browse-title">Explore the collection.</h2>
        <p>{domains} domains in the catalog</p>
      </header>
      <section className="browse-body" aria-label="Browse by collection">
        <aside className="browse-preview" data-active={active + 1} aria-hidden="true">
          {entries.map(({ title, Icon }, index) => (
            <figure className="browse-art" key={title} data-selected={active === index}>
              <span className="browse-orbits"><i /><i /><i /><i /></span>
              <Icon className="browse-symbol" strokeWidth={1.1} />
              <span className="browse-art-name">{title}</span>
              <span className="browse-art-number">0{index + 1} / 0{entries.length}</span>
            </figure>
          ))}
        </aside>
        <ol className="browse-entries" ref={list}>
          {entries.map(({ title, href, description, Icon }, index) => (
            <li key={href}>
              <Link
                href={href}
                className="browse-entry"
                data-preview={active === index}
                onFocus={() => setFocused(index)}
                onBlur={() => setFocused(null)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setHovered(index);
                }}
                onPointerLeave={() => setHovered(null)}
              >
                <span className="browse-entry-meta"><Icon size={18} aria-hidden="true" />{notes[index]}</span>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="browse-entry-arrow"><ArrowUpRight size={22} aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </section>
  );
}
