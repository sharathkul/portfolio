"use client";

import { useEffect, useRef } from "react";
import s from "./StudioRelay.module.css";

type Spot = { x: number; y: number };
const between = (n: number, a: number, b: number) => Math.max(0, Math.min(1, (n - a) / Math.max(.001, b - a)));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const center = (r: DOMRect): Spot => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

function curve(a: Spot, b: Spot, c: Spot, d: Spot, t: number): Spot {
  const u = 1 - t;
  return {
    x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x,
    y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y,
  };
}

export default function StudioRelay() {
  const lens = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = lens.current;
    const proof = document.querySelector<HTMLElement>("[data-relay-proof]");
    const origin = document.querySelector<HTMLElement>("[data-relay-origin]");
    const gallery = document.getElementById("websites");
    const brief = document.querySelector<HTMLElement>("[data-relay-brief]");
    if (!img || !proof || !origin || !gallery || !brief) return;

    const optIn = matchMedia("(min-height: 600px) and (prefers-reduced-motion: no-preference)");
    let ready = false;
    let disposed = false;
    let frame = 0;
    let previousLift = -1;

    const lift = (amount: number) => {
      const rounded = Math.round(amount * 100) / 100;
      if (previousLift === rounded) return;
      previousLift = rounded;
      proof.dataset.lifted = String(rounded > 0);
      proof.style.setProperty("--lens-lift", String(rounded));
      proof.dispatchEvent(new Event("studio-lens"));
    };

    const draw = () => {
      frame = 0;
      const target = gallery.querySelector<HTMLElement>("[data-relay-stage]");
      const pin = gallery.querySelector<HTMLElement>("[data-relay-pin]");
      if (!ready || !optIn.matches || !target || !pin || gallery.dataset.exhibitMode !== "guided") {
        img.style.visibility = "hidden";
        lift(0);
        return;
      }
      const y = window.scrollY;
      const source = origin.getBoundingClientRect();
      const dock = center(brief.getBoundingClientRect());
      const slot = center(target.getBoundingClientRect());
      const room = gallery.getBoundingClientRect();
      const sourceCenter = center(source);
      const w = document.documentElement.clientWidth;
      const h = pin.offsetHeight;
      const pageTop = room.top + y;
      const entry = between(y, 12, pageTop);
      if (entry === 0) {
        img.style.visibility = "hidden";
        lift(0);
        return;
      }

      let p: Spot;
      const small = w < 600 ? 11 : 14;
      let diameter = small;
      let angle = 55;
      if (entry < 1) {
        // Roll off the printed proof and land on the first projection's upper edge.
        const t = smooth(entry);
        p = curve(sourceCenter, {
          x: Math.min(w - 18, sourceCenter.x + .13*w), y: sourceCenter.y + .14*h,
        }, { x: slot.x + .18*w, y: slot.y }, slot, t);
        diameter = mix(source.width, small, smooth(Math.min(1, entry * 1.12)));
        angle *= t;
        lift(Math.min(1, .011 + entry * 3.5));
      } else {
        lift(1);
        const trackWidth = Math.max(0, w - 2*slot.x);
        const webToFilm = document.getElementById("films");
        const exit = y + room.bottom - h;
        const filmStart = webToFilm ? webToFilm.getBoundingClientRect().top + y : mix(pageTop, exit, .7);
        // Mark the reading direction above each screen. The motion chapter picks
        // up at the same registration point where the last website leaves off.
        const webRun = between(y, pageTop, filmStart);
        const filmRun = between(y, filmStart, exit);
        p = { x: slot.x + trackWidth*(.66*webRun + .34*filmRun), y: slot.y };
        if (y > exit) {
          const atDock = Math.max(exit + 1, dock.y + y - .47*h);
          const t = smooth(between(y, exit, atDock));
          const departure = Number.parseFloat(gallery.style.getPropertyValue("--departure"));
          const corner = document.querySelector<HTMLElement>("[data-relay-release]");
          if (corner && gallery.dataset.printFlight === "true" && Number.isFinite(departure)) {
            // The last print changes plane. Its projected corner, rather than an
            // approximation of the flip, carries the lens onto the brief.
            const cornerSpot = center(corner.getBoundingClientRect());
            const catchPrint = smooth(between(departure, 0, .13));
            const land = smooth(between(departure, .83, 1));
            p = {
              x: mix(mix(p.x, cornerSpot.x, catchPrint), dock.x, land),
              y: mix(mix(p.y, cornerSpot.y, catchPrint), dock.y, land),
            };
            diameter = mix(small, 8, departure);
          } else if (departure >= 1) {
            p = dock;
            diameter = 8;
          } else {
            const margin = w - Math.max(14, .035*w);
            p = curve(p, { x: margin, y: mix(p.y, dock.y, .73) },
              { x: mix(dock.x, margin, .8), y: dock.y-20 }, dock, t);
            diameter = mix(small, 8, t);
          }
        }
      }
      img.style.visibility = p.y < -diameter || p.y > h + diameter ? "hidden" : "visible";
      img.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) translate(-50%,-50%) scale(${diameter/100}) rotate(${angle}deg)`;
    };

    function request() { if (!frame) frame = requestAnimationFrame(draw); }
    const size = new ResizeObserver(request);
    [proof, gallery, brief, document.body].forEach(el => size.observe(el));
    const phase = new MutationObserver(request);
    phase.observe(gallery, { attributes:true, attributeFilter:["style","data-exhibit-mode","data-print-flight"] });
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    optIn.addEventListener("change", request);
    const plate = proof.querySelector<HTMLImageElement>("[data-relay-paper]");
    Promise.all([img.decode(), plate?.decode()]).then(() => {
      if (!disposed) { ready = true; request(); }
    }).catch(() => {});
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      phase.disconnect();
      window.removeEventListener("scroll",request);
      window.removeEventListener("resize",request);
      optIn.removeEventListener("change",request);
      lift(0);
    };
  }, []);

  return <img ref={lens} className={s.lens} data-studio-relay src="/studio-media/proof-glass.webp"
    width="100" height="100" alt="" aria-hidden="true" draggable={false} />;
}
