"use client";

import type { KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { websites as projects, type WebsiteProject } from "../lib/creativeCatalog";
import { exhibitArc } from "./exhibitArc";
import styles from "./WebsiteGallery.module.css";

export const websiteCount = projects.length;

type GalleryProps = {
  progress: number;
  onNavigate: (index: number, behavior?: ScrollBehavior) => void;
  staticLayout?: boolean;
};

function ProjectScreen({ project, onStage = false }: { project: WebsiteProject; onStage?: boolean }) {
  return (
    <span className={styles.screen}>
      <img width="1280" height={project.slug === "tmpg" || project.slug === "karewell" ? 747 : 760}
        src={`/studio-media/${project.image}.webp`} alt={project.alt} loading={onStage || project.slug === "ncare" ? "eager" : "lazy"} decoding="async" draggable={false}/>
    </span>
  );
}

export default function WebsiteGallery({ progress, onNavigate, staticLayout = false }: GalleryProps) {
  const current = Math.max(0, Math.min(websiteCount - 1, Math.round(progress)));
  const project = projects[current];

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const targets: Record<string, number> = {
      ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: websiteCount - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    onNavigate(Math.max(0, Math.min(websiteCount - 1, targets[event.key])), "instant");
  }

  if (staticLayout) {
    return (
      <section className={styles.staticGallery} aria-labelledby="websites-title">
        <h2 id="websites-title">Websites</h2>
        <ol className={styles.staticList}>
          {projects.map(item => (
            <li key={item.slug} data-project={item.slug}>
              <a href={item.url} target="_blank" rel="noreferrer">
                <ProjectScreen project={item}/>
                <div className={styles.staticTitle}><h3>{item.name}</h3><ArrowUpRight size={19} aria-hidden="true"/></div>
                <p>{item.caption}</p>
              </a>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section className={styles.gallery} aria-labelledby="websites-title" data-active-project={project.slug}
      onKeyDown={handleKey}>
      <div className={styles.heading} data-exhibit-copy>
        <h2 id="websites-title">Websites</h2>
        <div className={styles.controls}>
          <span className={styles.count} aria-label={`Website ${current + 1} of ${websiteCount}`}>
            {String(current + 1).padStart(2, "0")} <span>/</span> {String(websiteCount).padStart(2, "0")}
          </span>
          <button type="button" aria-label="Previous website" aria-controls="website-arc" disabled={current === 0} onClick={event => onNavigate(current - 1, event.detail ? "smooth" : "instant")}>
            <ArrowLeft size={19} aria-hidden="true"/>
          </button>
          <button type="button" aria-label="Next website" aria-controls="website-arc" disabled={current === websiteCount - 1} onClick={event => onNavigate(current + 1, event.detail ? "smooth" : "instant")}>
            <ArrowRight size={19} aria-hidden="true"/>
          </button>
        </div>
      </div>
      <div className={styles.viewport} id="website-arc" data-exhibit-art role="region" aria-roledescription="carousel" aria-label="Website projects" tabIndex={0}>
        <ol className={styles.arc} aria-label="Website previews">
          {projects.map((item, index) => (
            <li key={item.slug} className={styles.plate} data-project={item.slug} style={exhibitArc(index - progress)}>
              <ProjectScreen project={item} onStage/>
              {index === current
                ? <a className={styles.surface} href={item.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-label={`Visit ${item.name} website`}/>
                : <button className={styles.surface} type="button" tabIndex={-1} aria-label={`Show ${item.name}`} onClick={() => onNavigate(index)}/>}
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.caption} data-exhibit-copy>
        <div className={styles.captionCopy}>
          <h3>{project.name}</h3>
          <p>{project.caption}</p>
        </div>
        <a href={project.url} target="_blank" rel="noreferrer" aria-label={`Visit ${project.name} website (opens in a new tab)`}>
          Visit website <ArrowUpRight size={17} aria-hidden="true"/>
        </a>
      </div>
    </section>
  );
}
