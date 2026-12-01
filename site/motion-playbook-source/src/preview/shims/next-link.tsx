import type { AnchorHTMLAttributes } from "react";

/** The Dithercn docs examples target Next.js. In the Playbook preview `next/link` is a plain anchor. */
export default function Link({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a href={href} {...rest} onClick={(e) => { e.preventDefault(); rest.onClick?.(e); }}>
      {children}
    </a>
  );
}
