"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PlaybookLink, playbookPath } from "./PlaybookTransition";

export const returnKey = "knackhound:motion-playbook:return";

export function sameSiteReturn(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    const destination = new URL(value, location.origin);
    if (destination.origin === location.origin && !destination.pathname.startsWith("//") &&
        destination.pathname !== playbookPath) {
      return destination.pathname + destination.search + destination.hash;
    }
  } catch {}
  return undefined;
}

export function MotionPlaybookToggle() {
  const active = usePathname() === playbookPath;
  const openedAsDocument = useRef(active);
  const previousPath = useRef<string | undefined>(undefined);
  const [returnPath, setReturnPath] = useState("/");

  useEffect(() => {
    if (!active) {
      openedAsDocument.current = false;
      return;
    }
    const referrer = openedAsDocument.current ? sameSiteReturn(document.referrer) : undefined;
    let destination = referrer ?? previousPath.current;
    try {
      if (referrer) sessionStorage.setItem(returnKey, referrer);
      destination ??= sameSiteReturn(sessionStorage.getItem(returnKey));
    } catch {}
    setReturnPath(destination ?? "/");
  }, [active]);

  return (
    <PlaybookLink
      className="motion-playbook-toggle"
      data-active={active}
      href={active ? returnPath : playbookPath}
      onNavigate={() => {
        if (active) return;
        previousPath.current = location.pathname + location.search + location.hash;
        try {
          sessionStorage.setItem(returnKey, previousPath.current);
        } catch {}
      }}
    >
      <span className="toggle-sun" aria-hidden="true" />
      <span>{active ? "Back to KnackHound" : "Motion Playbook"}</span>
    </PlaybookLink>
  );
}
