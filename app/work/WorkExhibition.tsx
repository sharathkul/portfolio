"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import WebsiteGallery, { websiteCount } from "./WebsiteGallery";
import { MotionGallery, MOTION_COUNT } from "./WorkGallery";
import { FoldingPrint } from "./BriefPrint";
import { exposeRoom, turnPrint } from "./studioLight";
import s from "./WorkExhibition.module.css";

const lastStop = websiteCount + MOTION_COUNT - 1;
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));

function ease(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

// Give a settled screen a little reading time on either side of its mark.
function settle(position: number) {
  const step = Math.floor(position);
  return step + ease((position - step - .09) / .82);
}

export default function WorkExhibition() {
  const room = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const stepSize = useRef(0);
  const [guided, setGuided] = useState(false);
  const [position, setPosition] = useState(0);
  const initialLayout = useRef(true);

  useLayoutEffect(() => {
    const query = matchMedia("(min-height: 600px) and (prefers-reduced-motion: no-preference)");
    const sync = () => setGuided(query.matches);
    query.addEventListener("change", sync);
    sync();
    return () => query.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    const runway = room.current;
    const pin = stage.current;
    if (!guided || !runway || !pin) return;
    const page = runway.closest<HTMLElement>("[data-creative-room]")!;
    const plane = page.querySelector<HTMLElement>("[data-print-plane]")!;
    const dock = page.querySelector<HTMLElement>("[data-print-dock]")!;
    const projection = pin.querySelector<HTMLElement>("[data-transfer-source]")!;
    let frame = 0;
    let lastShade = -1;
    const read = () => {
      frame = 0;
      const y = -runway.getBoundingClientRect().top;
      const unit = stepSize.current || 1;
      const stop = clamp(y / unit, 0, lastStop);
      // Browsers round the scroll target. Keep the last video playable at its stop.
      const after = Math.max(0, y - unit * lastStop - 2);
      let departure = 0;
      if (after > 0) {
        const rect = dock.getBoundingClientRect();
        departure = clamp(after / Math.max(1, after + rect.top + rect.height / 2 - pin.clientHeight * .31));
        if (departure < 1) turnPrint(plane, projection.getBoundingClientRect(), rect, departure);
      }
      const flight = String(departure > 0 && departure < 1);
      if (page.dataset.printFlight !== flight) {
        page.dataset.printFlight = flight;
        runway.dataset.printFlight = flight;
      }
      const released = String(departure > 0);
      if (runway.dataset.printReleased !== released) runway.dataset.printReleased = released;
      const phase = departure.toFixed(4);
      if (runway.style.getPropertyValue("--departure") !== phase) runway.style.setProperty("--departure", phase);
      const darken = ease((stop - 1.2) / (websiteCount - 1.2));
      const shade = Math.round(160 * darken * (1 - ease(departure))) / 160;
      if (shade !== lastShade) {
        exposeRoom(page, shade);
        lastShade = shade;
      }
      setPosition(stop);
    };
    function queue() {
      if (!frame) frame = requestAnimationFrame(read);
    }
    function measure() {
      stepSize.current = (runway!.offsetHeight - pin!.offsetHeight) / lastStop;
      read();
    }
    measure();
    if (initialLayout.current) {
      initialLayout.current = false;
      // A bookmark can resolve against the server-rendered list before it becomes a stage.
      const hash = window.location.hash;
      if (hash === "#films" || hash === "#brief") {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
        read();
      }
    }
    const resize = new ResizeObserver(measure);
    resize.observe(runway);
    resize.observe(pin);
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", queue);
      for (const key of ["--room-tone", "--stage-ink", "--stage-muted", "--studio-exposure"]) page.style.removeProperty(key);
      runway.style.removeProperty("--departure");
      delete page.dataset.printFlight;
      delete runway.dataset.printFlight;
      delete runway.dataset.printReleased;
    };
  }, [guided]);

  const seek = useCallback((stop: number, behavior: ScrollBehavior = "smooth") => {
    const runway = room.current;
    if (!runway || !stepSize.current) return;
    const top = window.scrollY + runway.getBoundingClientRect().top;
    const target = clamp(stop, 0, lastStop);
    window.scrollTo({ top: top + target * stepSize.current, behavior });
    if (behavior === "instant") setPosition(target);
  }, []);
  const seekVideo = useCallback((index: number, behavior?: ScrollBehavior) => seek(websiteCount + index, behavior), [seek]);

  const turn = ease(position - (websiteCount - 1));
  const motionActive = turn >= .5;
  const travel = settle(position);
  const css = {
    "--last-stop": lastStop,
    "--video-stop": websiteCount,
    "--travel": position / lastStop,
    "--lamp-x": `${47 + (position / lastStop) * 8}%`,
    "--web-type": 1 - ease(turn / .48),
    "--motion-type": ease((turn - .48) / .52),
  } as CSSProperties;

  return (
    <><section id="websites" aria-label="Selected websites and motion work" ref={room}
      className={s.exhibition} style={css} data-exhibit-mode={guided ? "guided" : "flow"}
      data-chapter={guided && motionActive ? "motion" : "websites"}
      data-transition={guided && turn > 0 && turn < 1}>
      {guided && <span id="films" tabIndex={-1} className={s.filmMark} />}
      <div ref={stage} className={s.stage} data-relay-pin>
        <div className={s.light} aria-hidden="true" />
        <span className={s.registration} data-relay-stage aria-hidden="true"/>
        <div className={s.web} inert={guided && motionActive} aria-hidden={guided && motionActive}>
          <WebsiteGallery progress={travel}
            onNavigate={seek} staticLayout={!guided} />
          {guided && <a className={s.skip} href="#films" onClick={event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            if (window.location.hash !== "#films") history.pushState(history.state, "", "#films");
            document.getElementById("films")?.focus({ preventScroll: true });
            seek(websiteCount, "instant");
          }}>Continue to motion work</a>}
        </div>
        {!guided && <span id="films" />}
        <div className={s.film} inert={guided && !motionActive} aria-hidden={guided && !motionActive}>
          <MotionGallery progress={travel - websiteCount}
            onNavigate={seekVideo} stacked={!guided} />
        </div>
      </div>
    </section>
    <FoldingPrint /></>
  );
}
