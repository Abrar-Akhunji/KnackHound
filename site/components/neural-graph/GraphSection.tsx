"use client";
import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
const NeuralCanvas = dynamic(
  () => import("./NeuralCanvas").then((module) => module.NeuralCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="neural-wrap" aria-label="Loading constellation" />
    ),
  },
);
import { ArrowUpRight, Minus, Plus, RotateCcw, Search, X } from "lucide-react";
import type { Domain, Skill } from "@/lib/registry";
import { categoryStyle, domainNames, skillTitle } from "@/lib/catalog";
import { searchSkills } from "@/lib/search";

type Props = {
  skills: Skill[];
  domains: Domain[];
  query: string;
  onQueryChange: (query: string) => void;
  onSelectSkill: (skill: Skill) => void;
  onDomainFocus: (domain: string) => void;
};
export function GraphSection({
  skills,
  domains,
  query,
  onQueryChange,
  onSelectSkill,
  onDomainFocus,
}: Props) {
  const [mode, setMode] = useState<"constellation" | "atlas">("constellation");
  const [labels, setLabels] = useState(true);
  const [edges, setEdges] = useState(true);
  const [satellites, setSatellites] = useState(true);
  const [rotating, setRotating] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{
    x: number;
    y: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Skill | null>(null);
  const matched = useMemo(
    () => new Set(searchSkills(skills, query).map((skill) => skill.id)),
    [skills, query],
  );
  const clusters = useMemo(
    () =>
      domains.map((domain, index) => {
        const row = Math.floor(index / 4),
          col = index % 4;
        const x = 132 + col * 242 + (row % 2 ? 24 : 0),
          y = 100 + row * 155;
        const entries = skills.filter((skill) => skill.domain === domain.id);
        return {
          domain,
          x,
          y,
          nodes: entries.map((skill, i) => {
            const angle = i * 2.399963229728653;
            const radius =
              31 + Math.sqrt(i / Math.max(1, entries.length - 1)) * 49;
            return {
              skill,
              x: Math.round((x + Math.cos(angle) * radius) * 100) / 100,
              y: Math.round((y + Math.sin(angle) * radius * 0.62) * 100) / 100,
            };
          }),
        };
      }),
    [domains, skills],
  );
  const activeDomain = domains.find((domain) => domain.id === active);
  const activeSkills = searchSkills(
    skills.filter((skill) => !active || skill.domain === active),
    query,
  );
  return (
    <section id="graph" className="graph-section">
      <div className="section-heading">
        <div>
          <span className="heading-kicker">A different way in</span>
          <h2>Follow your curiosity.</h2>
          <p>
            Rotate the constellation or switch to the domain atlas. Every point
            leads to real instructions.
          </p>
        </div>
        <span className="graph-count">
          {skills.length} skills / {domains.length} domains
        </span>
      </div>
      <div className="atlas">
        <div className="atlas-main">
          <div className="atlas-toolbar">
            <label className="atlas-search">
              <Search size={15} />
              <input
                aria-label="Search the skill map"
                placeholder="Find a skill on the map…"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
              />
              {query && (
                <button
                  aria-label="Clear map search"
                  onClick={() => onQueryChange("")}
                >
                  <X size={14} />
                </button>
              )}
            </label>
            <div className="atlas-zoom">
              <button
                aria-label="Zoom out"
                disabled={zoom <= 0.7}
                onClick={() => setZoom((value) => Math.max(0.7, value - 0.15))}
              >
                <Minus size={16} />
              </button>
              <output aria-label="Map zoom">{Math.round(zoom * 100)}%</output>
              <button
                aria-label="Zoom in"
                disabled={zoom >= 1.75}
                onClick={() => setZoom((value) => Math.min(1.75, value + 0.15))}
              >
                <Plus size={16} />
              </button>
              <button
                aria-label="Reset map"
                onClick={() => {
                  setZoom(1);
                  setResetKey((value) => value + 1);
                  setPan({ x: 0, y: 0 });
                  setActive(null);
                  onQueryChange("");
                }}
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>
          <div className="map-view-toolbar">
            <div className="graph-mode-switch" aria-label="Map representation">
              <button
                aria-pressed={mode === "constellation"}
                onClick={() => setMode("constellation")}
              >
                3D constellation
              </button>
              <button
                aria-pressed={mode === "atlas"}
                onClick={() => setMode("atlas")}
              >
                Domain atlas
              </button>
            </div>
            <span>{matched.size} matching skills</span>
          </div>
          {mode === "constellation" ? (
            <div className="constellation-stage">
              <NeuralCanvas
                key={resetKey}
                skills={skills}
                domains={domains}
                query={query}
                zoom={zoom}
                showLabels={labels}
                showEdges={edges}
                showSatellites={satellites}
                rotating={rotating}
                focusDomain={active}
                onSelect={onSelectSkill}
                onDomainFocus={setActive}
                onZoomChange={setZoom}
              />
              <div className="constellation-controls">
                <button
                  aria-pressed={labels}
                  onClick={() => setLabels(!labels)}
                >
                  Labels
                </button>
                <button aria-pressed={edges} onClick={() => setEdges(!edges)}>
                  Connections
                </button>
                <button
                  aria-pressed={satellites}
                  onClick={() => setSatellites(!satellites)}
                >
                  Skills
                </button>
                <button
                  className="rotation-control"
                  aria-pressed={!rotating}
                  onClick={() => setRotating(!rotating)}
                >
                  {rotating ? "Pause orbit" : "Resume orbit"}
                </button>
              </div>
            </div>
          ) : (
            <div className="atlas-viewport">
              <svg
                viewBox="0 0 1000 640"
                className="atlas-svg"
                tabIndex={0}
                onKeyDown={(event) => {
                  const moves: Record<string, [number, number]> = {
                    ArrowLeft: [-30, 0],
                    ArrowRight: [30, 0],
                    ArrowUp: [0, -30],
                    ArrowDown: [0, 30],
                  };
                  if (
                    event.target === event.currentTarget &&
                    moves[event.key]
                  ) {
                    event.preventDefault();
                    const [x, y] = moves[event.key];
                    setPan((current) => ({
                      x: current.x + x,
                      y: current.y + y,
                    }));
                  }
                }}
                onPointerDown={(event) => {
                  if ((event.target as Element).closest('[role="button"]'))
                    return;
                  drag.current = {
                    x: event.clientX,
                    y: event.clientY,
                    startX: pan.x,
                    startY: pan.y,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (!drag.current) return;
                  const scale =
                    1000 / event.currentTarget.getBoundingClientRect().width;
                  setPan({
                    x:
                      drag.current.startX +
                      (event.clientX - drag.current.x) * scale,
                    y:
                      drag.current.startY +
                      (event.clientY - drag.current.y) * scale,
                  });
                }}
                onPointerUp={() => {
                  drag.current = null;
                }}
                onPointerCancel={() => {
                  drag.current = null;
                }}
                aria-label="Skill map grouped by domain"
                role="group"
              >
                <g
                  style={{
                    transform: `translate(${500 + pan.x}px, ${320 + pan.y}px) scale(${zoom}) translate(-500px, -320px)`,
                    transition: "transform 350ms cubic-bezier(.2,.8,.2,1)",
                  }}
                >
                  {clusters.map(({ domain, x, y, nodes }) => (
                    <g
                      key={domain.id}
                      style={categoryStyle(domain.id)}
                      className={`atlas-cluster ${active && active !== domain.id ? "dimmed" : ""}`}
                    >
                      <ellipse
                        cx={x}
                        cy={y}
                        rx={96}
                        ry={65}
                        className="cluster-outline"
                      />
                      {nodes.map(({ skill, x: nx, y: ny }) => (
                        <g
                          key={skill.id}
                          className={
                            matched.has(skill.id)
                              ? "map-skill"
                              : "map-skill unmatched"
                          }
                        >
                          <path
                            d={`M ${x} ${y} Q ${Math.round((x + (nx - x) * 0.75) * 100) / 100} ${y} ${nx} ${ny}`}
                            className="node-link"
                          />
                          <g
                            role="button"
                            tabIndex={matched.has(skill.id) && (!active || active === domain.id) ? 0 : -1}
                            aria-label={`View ${skill.displayName}`}
                            onMouseEnter={() => setHovered(skill)}
                            onMouseLeave={() => setHovered(null)}
                            onFocus={() => setHovered(skill)}
                            onBlur={() => setHovered(null)}
                            onClick={() => onSelectSkill(skill)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                onSelectSkill(skill);
                              }
                            }}
                          >
                            <circle cx={nx} cy={ny} r={10} fill="transparent" />
                            <circle
                              cx={nx}
                              cy={ny}
                              r={skill.featured ? 4.2 : 2.8}
                              className="skill-dot"
                            />
                            <title>{skill.displayName}</title>
                          </g>
                        </g>
                      ))}
                      <g
                        role="button"
                        tabIndex={0}
                        aria-label={`Explore ${domainNames[domain.id]}: ${nodes.length} skills`}
                        aria-pressed={active === domain.id}
                        onClick={() =>
                          setActive(active === domain.id ? null : domain.id)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setActive(active === domain.id ? null : domain.id);
                          }
                        }}
                        className="domain-node"
                      >
                        <circle cx={x} cy={y} r={15} className="hub-ring" />
                        <circle cx={x} cy={y} r={6} className="hub-dot" />
                        <text x={x} y={y + 83} textAnchor="middle">
                          {domainNames[domain.id]}
                        </text>
                        <text
                          x={x}
                          y={y + 99}
                          textAnchor="middle"
                          className="hub-count"
                        >
                          {nodes.length} skills
                        </text>
                      </g>
                    </g>
                  ))}
                </g>
              </svg>
              {hovered && (
                <div className="map-tooltip" role="status">
                  <span
                    style={categoryStyle(hovered.domain)}
                    className="category-label"
                  >
                    {domainNames[hovered.domain]}
                  </span>
                  <strong>{skillTitle(hovered.displayName)}</strong>
                  <span>Open to read instructions</span>
                </div>
              )}
            </div>
          )}
          <div className="atlas-bottom">
            <span>
              <i /> Skill <i className="large" /> Domain
            </span>
            <span>Drag to pan · + / − to zoom · Scroll the page</span>
          </div>
        </div>
        <aside className="atlas-detail">
          <div className="heading-kicker">
            {active ? "Selected domain" : "Explore the map"}
          </div>
          <h3>{active ? domainNames[active] : "Find your starting point."}</h3>
          <p>
            {activeDomain?.description ??
              "Choose a cluster to see its skills, or search the whole collection above."}
          </p>
          <div className="atlas-skill-list">
            {activeSkills.slice(0, 6).map((skill) => (
              <button key={skill.id} onClick={() => onSelectSkill(skill)}>
                <span>{skillTitle(skill.displayName)}</span>
                <ArrowUpRight size={15} />
              </button>
            ))}
            {activeSkills.length === 0 && <p>No skills match this search.</p>}
          </div>
          <button
            className="button ghost"
            onClick={() => onDomainFocus(active ?? "all")}
          >
            Browse {active ? `${activeSkills.length} skills` : "all skills"}
            <ArrowUpRight size={15} />
          </button>
          <p className="map-legend-note">
            Connections show domain membership, not dependencies.
          </p>
        </aside>
      </div>
    </section>
  );
}
