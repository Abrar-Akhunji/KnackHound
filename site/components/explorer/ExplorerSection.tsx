'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Command, LayoutGrid, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Domain, Resource, Skill } from '@/lib/registry';
import { searchResources, searchSkills } from '@/lib/search';
import { cn } from '@/lib/utils';
import { ResourceCard } from './ResourceCard';
import { SkillCard } from './SkillCard';

type ExplorerSectionProps = {
  skills: Skill[];
  domains: Domain[];
  resources: Resource[];
  categories: { id: string; name: string; count: number }[];
  query: string;
  onQueryChange: (value: string) => void;
  domainFilter: string;
  onDomainChange: (value: string) => void;
  onSelectSkill: (skill: Skill) => void;
  onOpenPalette: () => void;
};

const shortLabels: Record<string, string> = {
  orchestrator: 'Orchestrator',
  planning: 'Planning',
  architecture: 'Architecture',
  'engineering-ops': 'Engineering',
  'ui-ux': 'UI/UX',
  frontend: 'Frontend',
  mobile: 'Mobile',
  'backend-api': 'Backend',
  'security-bug-bounty': 'Security',
  automations: 'Automations',
  'scraping-leads': 'Scraping',
  'social-media': 'Social',
  media: 'Media',
  'agent-tooling': 'Tooling',
};

const capabilities = ['templates', 'prompts', 'scripts', 'agents', 'rules'];
const PAGE_SIZE = 18;

export function ExplorerSection({
  skills,
  domains,
  resources,
  categories,
  query,
  onQueryChange,
  domainFilter,
  onDomainChange,
  onSelectSkill,
  onOpenPalette,
}: ExplorerSectionProps) {
  const [tab, setTab] = useState<'skills' | 'resources'>('skills');
  const [capability, setCapability] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('all');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [query, domainFilter, capability, category, tab]);

  const filteredSkills = useMemo(() => {
    const base = domainFilter === 'all' ? skills : skills.filter((skill) => skill.domain === domainFilter);
    const withCapability = capability
      ? base.filter((skill) => skill.capabilities.includes(capability))
      : base;
    return searchSkills(withCapability, query);
  }, [skills, domainFilter, capability, query]);

  const filteredResources = useMemo(() => {
    const base = category === 'all' ? resources : resources.filter((resource) => resource.category === category);
    return searchResources(base, query);
  }, [resources, category, query]);

  const capabilityCounts = useMemo(() => {
    const scope = domainFilter === 'all' ? skills : skills.filter((skill) => skill.domain === domainFilter);
    return Object.fromEntries(
      capabilities.map((name) => [name, scope.filter((skill) => skill.capabilities.includes(name)).length])
    ) as Record<string, number>;
  }, [skills, domainFilter]);

  const shown = tab === 'skills' ? filteredSkills.slice(0, visible) : filteredResources.slice(0, visible);
  const total = tab === 'skills' ? filteredSkills.length : filteredResources.length;

  return (
    <section id="catalog" className="relative scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <div className="mb-3 text-[10px] uppercase tracking-[0.28em] text-bone-faint">02 — Universal explorer</div>
            <h2 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Read the instruction before you trust the skill.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-bone-muted">
              Every card opens the exact{' '}
              <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[11px] text-white">SKILL.md</code>{' '}
              an agent loads, next to the upstream repository, commit, and license recorded in{' '}
              <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[11px] text-white">
                SOURCE.json
              </code>
              .
            </p>
          </motion.div>

          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bone-faint" />
            <input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={`Search ${skills.length} skills and ${resources.length} resources…`}
              aria-label="Search skills and resources"
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.025] pl-10 pr-24 text-sm text-white placeholder:text-bone-faint backdrop-blur transition focus:border-white/25 focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-bone-faint hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenPalette}
                className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-md border border-white/10 px-1.5 py-1 font-mono text-[10px] text-bone-faint transition hover:text-white"
                aria-label="Open command palette"
              >
                <Command className="h-3 w-3" /> K
              </button>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.02] p-1">
            <button
              type="button"
              onClick={() => setTab('skills')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition',
                tab === 'skills' ? 'bg-white text-black' : 'text-bone-muted hover:text-white'
              )}
            >
              Skills <span className="ml-1 font-mono text-[10px] opacity-70">{skills.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('resources')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition',
                tab === 'resources' ? 'bg-white text-black' : 'text-bone-muted hover:text-white'
              )}
            >
              Resources <span className="ml-1 font-mono text-[10px] opacity-70">{resources.length}</span>
            </button>
          </div>

          <span className="ml-auto hidden items-center gap-2 font-mono text-[10px] text-bone-faint sm:flex">
            <LayoutGrid className="h-3 w-3" />
            {total} results
          </span>
        </div>

        {tab === 'skills' ? (
          <>
            <div className="no-scrollbar -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
              <Pill active={domainFilter === 'all'} onClick={() => onDomainChange('all')} count={skills.length}>
                All
              </Pill>
              {domains.map((domain) => (
                <Pill
                  key={domain.id}
                  active={domainFilter === domain.id}
                  onClick={() => onDomainChange(domain.id)}
                  count={domain.skillCount}
                >
                  {shortLabels[domain.id] ?? domain.id}
                </Pill>
              ))}
            </div>

            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[10px] uppercase tracking-[0.18em] text-bone-faint">Capabilities</span>
              {capabilities.map((name) => {
                const count = capabilityCounts[name] ?? 0;
                if (count === 0) return null;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setCapability((value) => (value === name ? null : name))}
                    className={cn(
                      'rounded-md border px-2 py-1 font-mono text-[10px] transition',
                      capability === name
                        ? 'border-white/30 bg-white/[0.1] text-white'
                        : 'border-white/[0.07] text-bone-faint hover:border-white/20 hover:text-white'
                    )}
                  >
                    {name} <span className="opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
            <Pill active={category === 'all'} onClick={() => setCategory('all')} count={resources.length}>
              All
            </Pill>
            {categories.map((entry) => (
              <Pill
                key={entry.id}
                active={category === entry.id}
                onClick={() => setCategory(entry.id)}
                count={entry.count}
              >
                {entry.name}
              </Pill>
            ))}
          </div>
        )}

        <AnimatePresence mode="popLayout">
          <motion.div
            key={`${tab}-${domainFilter}-${capability}-${category}-${query}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {shown.map((item, index) =>
              tab === 'skills' ? (
                <SkillCard key={(item as Skill).id} skill={item as Skill} index={index} onOpen={onSelectSkill} />
              ) : (
                <ResourceCard key={(item as Resource).id} resource={item as Resource} />
              )
            )}
          </motion.div>
        </AnimatePresence>

        {shown.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/10 py-16 text-center">
            <p className="text-sm text-bone-muted">No matches in this slice.</p>
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onDomainChange('all');
                setCapability(null);
                setCategory('all');
              }}
              className="mt-3 text-xs text-white underline underline-offset-4"
            >
              Reset filters
            </button>
          </div>
        )}

        {shown.length < total && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisible((value) => value + PAGE_SIZE)}
              className="rounded-lg border border-white/12 bg-white/[0.03] px-5 py-2.5 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/[0.06]"
            >
              Load {Math.min(PAGE_SIZE, total - shown.length)} more
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Pill({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean;
  count: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition',
        active
          ? 'border-white bg-white text-black'
          : 'border-white/[0.08] bg-white/[0.015] text-bone-muted hover:border-white/25 hover:text-white'
      )}
    >
      {children}
      <span className={cn('font-mono text-[10px]', active ? 'text-black/60' : 'text-bone-faint')}>{count}</span>
    </button>
  );
}
