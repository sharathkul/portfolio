"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import { videos, websites, type MotionProject } from "../lib/creativeCatalog";
import { VideoPlayer } from "./CreativeVideoPlayer";
import styles from "./CreativeWork.module.css";

const cuts = videos.filter(({ slug }) => slug === "hemi" || slug === "kidney-education");

function MotionStrip({ still, onWatch }: { still: boolean; onWatch: (item: MotionProject) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const transport = useRef<HTMLInputElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [paused, setPaused] = useState(false);
  const scrubPosition = useRef<number | null>(null);

  useEffect(() => {
    const host = strip.current;
    if (!host) return;
    let visible = false;
    const update = () => {
      const active = visible && !document.hidden;
      setOnScreen(active);
      if (active) setLoaded(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, { threshold: .01 });
    observer.observe(host);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const running = loaded && onScreen && !still && !paused;
  useEffect(() => {
    const elements = strip.current?.querySelectorAll("video");
    if (!elements) return;
    let active = true;
    for (const video of elements) {
      if (running) {
        video.play().catch((error: DOMException) => {
          if (active && error.name === "NotAllowedError") setPaused(true);
        });
      } else video.pause();
    }
    return () => {
      active = false;
      for (const video of elements) video.pause();
    };
  }, [running]);

  function seek(video: HTMLVideoElement, fraction: number) {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      video.currentTime = fraction * Math.max(0, video.duration - .045);
    }
  }

  function scrub(value: number) {
    scrubPosition.current = value / 100;
    setPaused(true);
    setLoaded(true);
    for (const video of strip.current?.querySelectorAll("video") ?? []) {
      video.pause();
      if (video.readyState === 0 && video.networkState === video.NETWORK_IDLE) video.load();
      seek(video, value / 100);
    }
  }

  return (
    <div className={styles.edit} ref={strip}>
      <div className={styles.reel}>
        {cuts.map((item, index) => (
          <button key={item.slug} type="button" className={styles.cut}
            aria-label={`Watch ${item.name} in full, ${item.runtime}`} aria-haspopup="dialog"
            onClick={() => onWatch(item)}>
            <video src={loaded ? `/studio-media/${item.slug}-preview.mp4` : undefined}
              poster={`/studio-media/${item.slug}-preview.webp`} muted playsInline loop
              preload={loaded ? "metadata" : "none"} aria-hidden="true" tabIndex={-1}
              onLoadedMetadata={event => {
                if (scrubPosition.current !== null) seek(event.currentTarget, scrubPosition.current);
              }}
              onTimeUpdate={index !== 0 ? undefined : event => {
                const video = event.currentTarget;
                if (!video.paused && video.duration && transport.current) {
                  transport.current.value = String(Math.round(100 * video.currentTime / video.duration));
                }
              }} />
            <span className={styles.cutName}>{item.name}</span>
            <span className={styles.cutMeta}>
              <span>{item.note ? "Review cut" : "Product explainer"}</span><span>{item.runtime}</span>
            </span>
          </button>
        ))}
      </div>
      <div className={styles.transport}>
        <label htmlFor="preview-shuttle">Scrub both clips</label>
        <div className={styles.controls}>
          {!still && <button type="button" className={styles.playback}
            aria-label={paused ? "Play both previews" : "Pause both previews"} onClick={() => {
              scrubPosition.current = null;
              setPaused(!paused);
            }}>
            {paused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
          </button>}
          <input ref={transport} type="range" id="preview-shuttle" min="0" max="100" defaultValue="0"
            onChange={event => scrub(Number(event.currentTarget.value))} />
        </div>
      </div>
    </div>
  );
}

export default function CreativeWork({ reducedMotion }: { reducedMotion: boolean }) {
  const [playing, setPlaying] = useState<MotionProject | null>(null);
  const chapter = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = chapter.current;
    if (!section || location.hash !== `#${section.id}`) return;
    const inputs = new AbortController();
    const cancel = () => inputs.abort();
    const options = { passive: true, once: true, signal: inputs.signal };
    window.addEventListener("wheel", cancel, options);
    window.addEventListener("pointerdown", cancel, options);
    window.addEventListener("keydown", cancel, options);
    let frame = 0;
    document.fonts.ready.then(() => {
      if (inputs.signal.aborted) return;
      frame = requestAnimationFrame(() => {
        if (inputs.signal.aborted || location.hash !== `#${section.id}`) return;
        const heading = section.querySelector("h2")?.getBoundingClientRect();
        const header = document.querySelector(".story-header")?.getBoundingClientRect();
        if (heading && header && heading.top < header.bottom && heading.bottom > 0) {
          section.scrollIntoView({ behavior: "instant", block: "start" });
        }
        cancel();
      });
    });
    return () => { cancel(); cancelAnimationFrame(frame); };
  }, []);

  function shiftFold(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion || event.pointerType !== "mouse") return;
    const deck = event.currentTarget;
    const rect = deck.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    deck.style.setProperty("--peek", `${(x * 6).toFixed(2)}deg`);
  }

  return (
    <section ref={chapter} id="websites-motion" className={styles.chapter}
      aria-labelledby="creative-title" data-still={reducedMotion || undefined}>
      <div className={styles.desk} onPointerMove={shiftFold}
        onPointerLeave={event => event.currentTarget.style.removeProperty("--peek")}>
        <header className={styles.intro}>
          <h2 id="creative-title">Studio work<span>.</span></h2>
          <p>I also design and build websites, make videos and create artwork for social campaigns.</p>
        </header>

        <div className={styles.table}>
          <div className={styles.returnFold} aria-hidden="true" />
          <ul className={styles.fold} aria-label="Selected website designs">
            {websites.map(item => (
              <li key={item.slug}>
                <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${item.name} in a new tab`}>
                  <img src={`/studio-media/${item.image}.webp`} alt={item.alt}
                    loading="lazy" width="1280" height="750" decoding="async" draggable={false} />
                  <span className={styles.siteName}>{item.name}</span>
                </a>
              </li>
            ))}
          </ul>

          <MotionStrip still={reducedMotion || playing !== null} onWatch={setPlaying} />
        </div>
      </div>

      <div className={styles.handoff}>
        <i data-creative-port="portfolio" aria-hidden="true" />
        <a href="/work">Explore the full portfolio</a>
      </div>
      {playing && <VideoPlayer item={playing} onClose={() => setPlaying(null)} />}
    </section>
  );
}
