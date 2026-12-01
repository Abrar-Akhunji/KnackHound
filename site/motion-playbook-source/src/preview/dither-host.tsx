/**
 * Preview host for the real dithercn engine (React 19 + Tailwind v4 + the shadcn-installed components).
 * Loaded lazily by host.ts only for Dithercn entries, so none of it reaches the vanilla shell.
 */
import { Component, StrictMode, Suspense, lazy, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./dither.css";
import { DITHER, ditherParams, type DitherRec } from "../registry/dither-data";

type Props = Record<string, unknown>;
const exampleLoaders = import.meta.glob<{ default: ComponentType }>("../examples/dithercn/*/*.tsx");
const componentLoaders = import.meta.glob<Record<string, ComponentType<Props>>>("../components/dithercn/*.tsx");

/** Gate requestAnimationFrame so Pause / Play works for every shader without touching the engine. */
function gateRaf() {
  let paused = false;
  let id = 0;
  const pending = new Map<number, { callback: FrameRequestCallback; nativeId?: number }>();
  const request = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  function schedule(key: number, item: { callback: FrameRequestCallback; nativeId?: number }) {
    item.nativeId = request((time) => {
      pending.delete(key);
      item.callback(time);
    });
  }
  window.requestAnimationFrame = (callback) => {
    const key = ++id;
    const item = { callback };
    pending.set(key, item);
    if (!paused) schedule(key, item);
    return key;
  };
  window.cancelAnimationFrame = (key) => {
    const item = pending.get(key);
    if (!item) return;
    if (item.nativeId !== undefined) cancel(item.nativeId);
    pending.delete(key);
  };
  return (next: boolean) => {
    if (paused === next) return;
    paused = next;
    for (const [key, item] of pending) {
      if (paused) {
        if (item.nativeId !== undefined) cancel(item.nativeId);
        item.nativeId = undefined;
      } else schedule(key, item);
    }
  };
}

/** Drop unset values ("" / undefined) so the component falls back to its own default. */
const clean = (o: Props) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined));

class Boundary extends Component<{ children: ReactNode; onError: (m: string) => void }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: Error) {
    return { err: e.message };
  }
  componentDidCatch(e: Error) {
    this.props.onError(e.message);
  }
  render() {
    return this.state.err ? (
      <div role="alert" className="grid h-screen place-items-center p-6 text-center text-sm text-muted-foreground">
        This example could not render: {this.state.err}
      </div>
    ) : (
      this.props.children
    );
  }
}

function Playground({ rec, overrides }: { rec: DitherRec; overrides: Props }) {
  const [Comp, setComp] = useState<ComponentType<Props> | null>(null);
  useEffect(() => {
    let live = true;
    componentLoaders[`../components/dithercn/${rec.id}.tsx`]().then((m) => live && setComp(() => m[rec.exportName]));
    return () => {
      live = false;
    };
  }, [rec]);
  if (!Comp) return null;
  return (
    <div className="relative isolate h-screen w-screen overflow-hidden bg-background text-foreground">
      <Comp {...clean(overrides)} className="absolute inset-0" />
      <div className="pointer-events-none relative z-10 flex h-full items-center justify-center p-8 text-center">
        <div>
          <h2 className="text-3xl font-medium tracking-tight sm:text-5xl">{rec.title}</h2>
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">Adjust the controls to reshape it live.</p>
        </div>
      </div>
    </div>
  );
}

function Example({ rec, file }: { rec: DitherRec; file: string }) {
  const Ex = useMemo(() => lazy(exampleLoaders[`../examples/dithercn/${rec.id}/${file}.tsx`]), [rec.id, file]);
  return (
    <Suspense fallback={null}>
      <div className="relative h-screen w-screen overflow-hidden bg-background text-foreground">
        <Ex />
      </div>
    </Suspense>
  );
}

export function start(stage: HTMLElement, id: string, q: URLSearchParams, post: (m: object) => void, setTheme: (t: string) => void) {
  const rec = DITHER.find((d) => d.id === id);
  if (!rec) throw new Error("Unknown dither component: " + id);
  const setPaused = gateRaf();
  let paused = false;
  const sync = () => setPaused(paused || document.hidden);
  document.addEventListener("visibilitychange", sync);
  sync();
  const playground = rec.sub === "backgrounds" && rec.controls.length > 0;
  const variants = [
    ...(playground ? [{ id: "playground", label: "Playground" }] : []),
    ...rec.examples.map((e) => ({ id: e.file, label: e.heading })),
  ];
  const params = ditherParams(rec);
  const state = { variant: q.get("variant") || variants[0].id, overrides: JSON.parse(q.get("p") || "{}") as Props, key: 0 };
  const root = createRoot(stage);
  const render = () =>
    root.render(
      <StrictMode>
        <Boundary key={`${state.key}`} onError={(message) => post({ type: "error", message })}>
          {state.variant === "playground" ? <Playground rec={rec} overrides={state.overrides} /> : <Example rec={rec} file={state.variant} />}
        </Boundary>
      </StrictMode>,
    );
  render();
  post({ type: "ready", params, defaults: {}, variants, variant: state.variant });
  addEventListener("pagehide", (event) => {
    if (!event.persisted) {
      document.removeEventListener("visibilitychange", sync);
      root.unmount();
    }
  });
  addEventListener("message", (e) => {
    const d = e.data;
    if (!d || d.pb !== 1 || e.source !== parent || e.origin !== location.origin) return;
    if (d.type === "update") {
      state.overrides = { ...state.overrides, ...d.params };
      render();
    } else if (d.type === "variant") {
      state.variant = d.value;
      state.key++;
      render();
    } else if (d.type === "replay" || d.type === "remount") {
      if (d.params) state.overrides = d.params;
      state.key++;
      render();
    } else if (d.type === "pause" || d.type === "play") {
      paused = d.type === "pause";
      sync();
    }
    else if (d.type === "theme") {
      setTheme(d.value);
      state.key++;
      render();
    }
  });
}
