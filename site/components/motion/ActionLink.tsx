"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
export function ActionLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`kinetic-action ${className}`}
      data-magnetic
      data-cursor="Open"
    >
      <span className="action-words">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      <span className="action-orbit">
        <ArrowUpRight size={18} />
        <ArrowUpRight size={18} aria-hidden="true" />
      </span>
    </Link>
  );
}
