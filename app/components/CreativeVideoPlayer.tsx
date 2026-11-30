"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import type { MotionProject } from "../lib/creativeCatalog";
import s from "./CreativeVideoPlayer.module.css";

export function VideoPlayer({ item, onClose }: { item: MotionProject; onClose: () => void }) {
  const clip = `/studio-media/${item.slug}-film.mp4`;
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const heading = useId();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    player.current?.play().catch(() => {});
    return () => { document.body.style.overflow = overflow; };
  }, []);

  return (
    <dialog ref={dialog} className={s.dialog} aria-labelledby={heading} onClose={() => {
      player.current?.pause();
      onClose();
    }} onClick={event => {
      if (event.target === dialog.current) dialog.current.close();
    }}>
      <div className={s.player}>
        <div className={s.playerHeading}>
          <h2 id={heading}>{item.name}</h2>
          <button type="button" autoFocus aria-label="Close video" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
        </div>
        <video ref={player} controls playsInline preload="metadata" aria-label={item.name} poster={`/studio-media/${item.cover}`} src={clip} onError={() => setFailed(true)}>
          {item.captions && <track kind="captions" srcLang="en" label="English" src={item.captions}/>}
        </video>
        {failed && <p role="status"><a href={clip}>Open the video in your player</a></p>}
        <p>{item.description} {item.note}</p>
      </div>
    </dialog>
  );
}
