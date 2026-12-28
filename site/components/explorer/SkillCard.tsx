"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Star } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";
import type { Skill } from "@/lib/registry";
import { domainNames, formatDate, skillHref, skillTitle } from "@/lib/catalog";
import { CatalogArtwork, SourceLogo, sourceMedia } from "./CatalogArtwork";
type Props = {
  skill: Skill;
  onOpen?: (skill: Skill) => void;
  index?: number;
  views?: number;
};
export function SkillCard({ skill, onOpen, views }: Props) {
  const credit = skill.credit;
  const media = sourceMedia("skills", skill.id);
  const logo = credit?.repository && media?.sourceUrl === `https://github.com/${credit.repository}`
    ? media.logo
    : undefined;
  return (
    <motion.article
      layout="position"
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="catalog-tile skill-tile"
    >
      <Link
        href={skillHref(skill)}
        className="catalog-art-link"
        aria-label={skillTitle(skill.displayName)}
        onClick={() => onOpen?.(skill)}
        data-cursor="Read"
      >
        <CatalogArtwork
          kind="skills"
          id={skill.id}
          name={skillTitle(skill.displayName)}
          label={domainNames[skill.domain]}
        />
      </Link>
      <div className="tile-content">
        <div className="tile-source">
          {logo && credit && <SourceLogo src={logo} name={credit.label} />}
          {credit ? (
            <a href={credit.href} title={credit.label} className="tile-credit" target="_blank" rel="noreferrer">
              {credit.maintainer ?? credit.label} <ArrowUpRight size={11} aria-hidden="true" />
            </a>
          ) : <span className="tile-credit">Original source unverified</span>}
          {skill.featured && (
            <span className="tile-featured" title="Featured in this collection">
              <Star size={11} />
              Featured
            </span>
          )}
        </div>
        <span className="tile-domain">{domainNames[skill.domain]}</span>
        <h3>
          <Link
            href={skillHref(skill)}
            onClick={() => onOpen?.(skill)}
            data-cursor="Read"
          >
            {skillTitle(skill.displayName)}
            <ArrowUpRight size={18} />
          </Link>
        </h3>
        <p className="tile-description">{skill.description}</p>
        <div className="tile-tags">
          {skill.deliverable && skill.capabilities.slice(0, 3).map((capability) => (
            <span key={capability}>{capability}</span>
          ))}
          {!skill.deliverable ? <span>Metadata only</span> : !skill.capabilities.length && <span>Instructions</span>}
        </div>
        <div className="tile-footer">
          {skill.deliverable && <span>{skill.files} files</span>}
          {skill.catalogedAt && (
            <time title="Catalog retrieval date" dateTime={skill.catalogedAt}>
              {formatDate(skill.catalogedAt)}
            </time>
          )}
          <span>
            {views !== undefined
              ? `${views} local ${views === 1 ? "view" : "views"}`
              : skill.license}
          </span>
          {skill.deliverable && <CopyButton
            compact
            label={`Copy export command for ${skill.displayName}`}
            value={`node bin/knackhound.js export --target claude --ids ${skill.id}`}
          />}
        </div>
      </div>
    </motion.article>
  );
}
