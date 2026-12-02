"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { playbookReadyEvent, usePlaybookTransition } from "./navigation/PlaybookTransition";
import { returnKey, sameSiteReturn } from "./navigation/MotionPlaybookToggle";

function resolveReturnPath() {
  const referrer = sameSiteReturn(typeof document !== "undefined" ? document.referrer : null);
  let stored: string | undefined;
  try {
    if (referrer) sessionStorage.setItem(returnKey, referrer);
    stored = sameSiteReturn(sessionStorage.getItem(returnKey));
  } catch {}
  return referrer ?? stored ?? "/";
}

export function PlaybookFrame() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const loadFallbackRef = useRef<number>(0);
  const router = useRouter();
  const go = usePlaybookTransition();

  useEffect(() => {
    const dest = resolveReturnPath();
    try {
      router.prefetch(dest);
    } catch { /* ignore */ }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      const data = event.data as { pb?: number; type?: string; href?: string; x?: number; y?: number } | null;
      if (!data) return;
      if (data.type === "knackhound:playbookGridReady") {
        if (loadFallbackRef.current) {
          window.clearTimeout(loadFallbackRef.current);
          loadFallbackRef.current = 0;
        }
        dispatchEvent(new Event(playbookReadyEvent));
        return;
      }
      if (data.type !== "knackhound:return") return;
      try {
        (event.source as Window | null)?.postMessage({ pb: 1, type: "knackhound:returnAck" }, location.origin);
      } catch { /* ignore */ }
      const target = sameSiteReturn(data.href) ?? resolveReturnPath();
      const rect = frameRef.current?.getBoundingClientRect();
      const from =
        rect && typeof data.x === "number" && typeof data.y === "number"
          ? { x: rect.left + data.x, y: rect.top + data.y }
          : undefined;
      if (go) go(target, from);
      else location.assign(target);
    };
    window.addEventListener("message", onMessage);
    return () => {
      if (loadFallbackRef.current) {
        window.clearTimeout(loadFallbackRef.current);
        loadFallbackRef.current = 0;
      }
      window.removeEventListener("message", onMessage);
    };
  }, [go, router]);

  return (
    <iframe
      ref={frameRef}
      className="motion-playbook-frame"
      src="/motion-playbook/index.html"
      title="Motion Playbook"
      allow="fullscreen; clipboard-write"
      onLoad={() => {
        const returnPath = resolveReturnPath();
        frameRef.current?.contentWindow?.postMessage(
          { pb: 1, type: "knackhound:returnPath", value: returnPath },
          location.origin,
        );
        if (loadFallbackRef.current) window.clearTimeout(loadFallbackRef.current);
        loadFallbackRef.current = window.setTimeout(() => {
          loadFallbackRef.current = 0;
          dispatchEvent(new Event(playbookReadyEvent));
        }, 360);
      }}
    />
  );
}
