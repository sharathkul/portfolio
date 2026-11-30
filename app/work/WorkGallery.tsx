"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { videos as projects, type MotionProject as Video } from "../lib/creativeCatalog";
import { VideoPlayer } from "../components/CreativeVideoPlayer";
import { exhibitArc } from "./exhibitArc";
import s from "./MotionGallery.module.css";

export const MOTION_COUNT = projects.length;

const poster = (item: Video) => `/studio-media/${item.cover}`;

type MotionGalleryProps = {
  progress: number;
  stacked: boolean;
  onNavigate: (index: number, behavior?: ScrollBehavior) => void;
};

function HemiFrames({ distance }: { distance: number }) {
  // Nine frames from the original edit. Scrolling sets the exposure in both directions.
  const frame = Math.round(8 * Math.max(0, Math.min(1, 1 - distance)));
  return <span aria-hidden="true" className={s.frames} style={{
    backgroundPosition: `${(frame % 3) * 50}% ${Math.floor(frame / 3) * 50}%`,
  }}/>;
}

export function MotionGallery({ progress, stacked, onNavigate }: MotionGalleryProps) {
  const index = Math.max(0, Math.min(MOTION_COUNT - 1, Math.round(progress)));
  const region = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState<Video | null>(null);

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (stacked || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const keys: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: MOTION_COUNT - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    region.current?.focus({ preventScroll: true });
    onNavigate(Math.max(0, Math.min(MOTION_COUNT - 1, keys[event.key])), "instant");
  }

  return (
    <section className={s.section} data-stacked={stacked} aria-labelledby="motion-title">
      <header className={s.heading} data-exhibit-copy>
        <h2 id="motion-title">Motion &amp; campaigns</h2>
        {!stacked && <div className={s.transport}>
          <span className={s.count} aria-live="polite"><span className="sr-only">Video </span>{index + 1} / {MOTION_COUNT}</span>
          <button type="button" disabled={index === 0} aria-label="Previous video" aria-controls="motion-reel" onClick={event => onNavigate(index - 1, event.detail ? "smooth" : "instant")}><ArrowLeft size={17} aria-hidden="true"/></button>
          <button type="button" disabled={index === MOTION_COUNT - 1} aria-label="Next video" aria-controls="motion-reel" onClick={event => onNavigate(index + 1, event.detail ? "smooth" : "instant")}><ArrowRight size={17} aria-hidden="true"/></button>
        </div>}
      </header>
      <div className={s.room} id="motion-reel" data-exhibit-art ref={region} role="region" aria-label="Product and healthcare videos"
        aria-roledescription={stacked ? undefined : "carousel"} tabIndex={stacked ? undefined : 0} onKeyDown={keyDown}>
        {projects.map((item, i) => {
          const distance = i - progress;
          const available = stacked || i === index;
          const isPleat = item.slug === "pleat";
          return (
            <div className={s.slide} key={item.slug} data-slide={item.slug} style={stacked ? undefined : exhibitArc(distance)}
              role="group" aria-label={`${i + 1} of ${MOTION_COUNT}, ${item.name}`}>
              <button type="button" className={s.projection} id={`watch-${item.slug}`} tabIndex={available ? 0 : -1}
                data-transfer-source={isPleat || undefined}
                aria-label={available ? `Play ${item.name}, ${item.format}, ${item.runtime}` : `Show ${item.name}`}
                onClick={() => available ? setPlaying(item) : onNavigate(i)}>
                <img src={poster(item)} data-transfer-image={isPleat || undefined} width="1200" height="675"
                  loading={stacked ? "lazy" : "eager"} decoding="async" draggable={false} alt=""/>
                {!stacked && i === 0 && distance > 0 && distance < 1.35 && <HemiFrames distance={distance}/>}
              </button>
              {stacked && <VideoCaption item={item}/>}
            </div>
          );
        })}
      </div>
      {!stacked && <VideoCaption item={projects[index]}/>}
      {playing && <VideoPlayer item={playing} onClose={() => setPlaying(null)}/>}
    </section>
  );
}

function VideoCaption({ item }: { item: Video }) {
  return (
    <div className={s.caption} data-exhibit-copy>
      <div className={s.byline}>
        <p className={s.format}>{item.format}</p>
        <label htmlFor={`watch-${item.slug}`} className={s.watch}>Watch <span>{item.runtime}</span></label>
      </div>
      <h3>{item.name}</h3>
      <p className={s.description}>{item.description}</p>
    </div>
  );
}
