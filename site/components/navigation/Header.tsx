"use client";
import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "framer-motion";
import { MotionPlaybookToggle } from "./MotionPlaybookToggle";
import { ActionLink } from "../motion/ActionLink";

const links = [
  { href: "/", label: "Discover" },
  { href: "/skills", label: "Skills" },
  { href: "/resources", label: "Resources" },
  { href: "/graph", label: "Skill map" },
  { href: "/mcp", label: "MCP" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const { scrollY, scrollYProgress } = useScroll();
  const reduced = useReducedMotion();

  useMotionValueEvent(scrollY, "change", (value) => setCompact(value > 75));
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    nav.current?.querySelector("a")?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menu.current?.focus();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  if (pathname === "/playbook") return null;

  const trackGlass = (event: React.PointerEvent<HTMLElement>) => {
    if (reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--gl-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--gl-y", `${event.clientY - rect.top}px`);
  };

  return (
    <header
      className={`site-header motion-header kh-floating-header ${compact ? "is-compact" : ""}`}
      data-compact={compact}
    >
      <div className="kh-pill-capsule kh-brand-capsule">
        <BrandLogo />
      </div>

      <nav
        aria-label="Primary"
        id="primary-nav"
        ref={nav}
        className={`kh-pill-capsule kh-nav-capsule ${open ? "mobile-open" : ""}`}
        onPointerMove={trackGlass}
      >
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/" && pathname.startsWith(link.href + "/"));
          return (
            <Link
              key={link.href}
              href={link.href}
              prefetch={link.href === "/skills" || link.href === "/resources" || link.href === "/mcp" ? false : undefined}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
              className="kinetic-nav-link"
              data-cursor={link.label}
            >
              <span className="nav-label">
                <span>{link.label}</span>
                <span aria-hidden="true">{link.label}</span>
              </span>
              {active && (
                <motion.span
                  className="nav-active"
                  layoutId="nav-active"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                />
              )}
            </Link>
          );
        })}
        <motion.span
          className="nav-reading-progress"
          style={{ scaleX: scrollYProgress }}
          aria-hidden="true"
        />
      </nav>

      <div className="header-actions kh-pill-capsule kh-actions-capsule">
        <MotionPlaybookToggle />
        <a
          href="https://github.com/abrar225/KnackHound"
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub repository"
          className="icon-button github-link"
          data-cursor="GitHub"
        >
          <Github size={16} />
        </a>
        <ActionLink href="/mcp" prefetch={false} className="header-connect">
          Connect agent
        </ActionLink>
        <button
          ref={menu}
          type="button"
          className="icon-button menu-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
    </header>
  );
}
