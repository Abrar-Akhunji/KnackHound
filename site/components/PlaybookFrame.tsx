"use client";

import { playbookReadyEvent } from "./navigation/PlaybookTransition";

export function PlaybookFrame() {
  return (
    <iframe
      className="motion-playbook-frame"
      src="/motion-playbook/index.html"
      title="Motion Playbook"
      allow="fullscreen; clipboard-write"
      onLoad={() => dispatchEvent(new Event(playbookReadyEvent))}
    />
  );
}
