"use client";

import { useEffect, useRef } from "react";
import { measurePlate, sceneMechanism, type Mechanism } from "./plateThread";
import { inkTrack } from "./threadInk";
import ThreadOrb from "./ThreadOrb";
import { relayCycleShare } from "./relayThread";

const outsideSegments = [0, 1, 2, 3, 4] as const;

export default function StoryThread({ reducedMotion }: { reducedMotion: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const orbLayer = useRef<SVGSVGElement>(null);
  const paused = useRef(reducedMotion);
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    paused.current = reducedMotion;
    refresh.current();
  }, [reducedMotion]);

  useEffect(() => {
    const host = svg.current;
    const story = host?.closest("main");
    const layer = orbLayer.current;
    const orb = layer?.querySelector<SVGGElement>("[data-thread-orb]");
    const map = story?.querySelector<HTMLElement>("[data-journey-map]");
    const signature = story?.querySelector<HTMLElement>("[data-signature]");
    if (!host || !story || !layer || !orb || !map || !signature) return;
    const art = Array.from(story.querySelectorAll<HTMLElement>("[data-story-art]"));
    const segments = Array.from(host.querySelectorAll<SVGGElement>("[data-thread-outside]"));
    const portfolioPort = story.querySelector<HTMLElement>('[data-creative-port="portfolio"]');
    const portfolioTrack = host.querySelector<SVGGElement>('[data-thread-creative="portfolio"]');
    const plates = new Map<HTMLElement, ReturnType<typeof measurePlate>>();
    let strokes: ReturnType<typeof inkTrack>[] = [];
    type Stroke = ReturnType<typeof inkTrack>;
    const mechanisms = art.map(element => ({
      element,
      key: sceneMechanism[element.dataset.scene as keyof typeof sceneMechanism],
      stroke: undefined as Stroke | undefined,
    }));
    const cues = new Map<Stroke, { element: HTMLElement; key: Mechanism }>();
    let mapStart = 0;
    let mapEnd = 1;
    let signStart = 0;
    let signEnd = 1;
    let originY = 0;
    let frame = 0;
    let layoutFrame = 0;
    let viewportHeight = window.innerHeight;
    let storyTop = 0;
    let disposed = false;

    function render() {
      frame = 0;
      if (disposed || document.hidden || !strokes.length || !orb || !map || !signature) return;
      const scroll = Math.max(0, window.scrollY - storyTop);
      const focus = viewportHeight * .54;
      const replay = mechanisms.find(({ element, key, stroke }) => stroke && element.dataset[key + "Replay"] !== undefined);
      let marker = scroll + focus + (originY - focus) * Math.max(0, 1 - scroll / (viewportHeight * .8));
      if (!paused.current && replay?.stroke) {
        const { element, key, stroke } = replay;
        marker = stroke.start + (stroke.end - stroke.start) * Number(element.dataset[key + "Replay"]);
      }
      let showOrb = false;
      strokes.forEach((stroke, i) => {
        const amount = paused.current ? 1 : Math.max(0, Math.min(1, (marker - stroke.start) / Math.max(1, stroke.end - stroke.start)));
        const active = !paused.current && (marker >= stroke.start || i === 0) && (marker < stroke.end || (i === strokes.length - 1 && marker === signStart));
        const cue = cues.get(stroke);
        if (cue) {
          const { element, key } = cue;
          const action = key === "bridge" ? amount : Math.min(1, amount / relayCycleShare);
          if (element.dataset[key + "Progress"] !== String(action)) {
            element.dataset[key + "Progress"] = String(action);
            element.dispatchEvent(new CustomEvent(`thread:${key}-progress`, { detail: action }));
          }
        }
        stroke.paint(amount, active ? orb : null);
        if (active) showOrb = true;
      });
      orb.setAttribute("visibility", showOrb ? "visible" : "hidden");
      const signed = paused.current ? 1 : Math.max(0, Math.min(1, (marker - signStart) / Math.max(1, signEnd - signStart)));
      const ink = signed.toFixed(6);
      if (signature.dataset.signatureProgress !== ink) {
        signature.dataset.signatureProgress = ink;
        signature.dispatchEvent(new CustomEvent("thread:signature-progress", { detail: signed }));
      }
      const mapProgress = Math.max(0, Math.min(1, (marker - mapStart) / Math.max(1, mapEnd - mapStart)));
      const progressText = mapProgress.toFixed(6);
      if (map.dataset.threadMapProgress !== progressText || map.dataset.threadMapReduced !== String(paused.current)) {
        map.dataset.threadMapProgress = progressText;
        map.dataset.threadMapReduced = String(paused.current);
        map.dispatchEvent(new CustomEvent("thread:map-progress", { detail: { progress: mapProgress, reducedMotion: paused.current } }));
      }
    }
    function request() {
      if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(render);
    }
    refresh.current = request;

    const measure = () => {
      layoutFrame = 0;
      const bounds = story.getBoundingClientRect();
      const origin = story.querySelector("[data-connector-origin]")?.getBoundingClientRect();
      const intro = story.querySelector(".introduction-copy")?.getBoundingClientRect();
      const portrait = story.querySelector(".portrait-composition")?.getBoundingClientRect();
      const mobile = bounds.width <= 960;
      const drawing = story.querySelector(`[data-journey-drawing="${mobile ? "mobile" : "desktop"}"]`);
      const entry = drawing?.querySelector("[data-thread-port='entry']")?.getBoundingClientRect();
      const exit = drawing?.querySelector("[data-thread-port='exit']")?.getBoundingClientRect();
      const contact = story.querySelector("#contact")?.getBoundingClientRect();
      const signaturePort = signature.querySelector("[data-signature-entry]")?.getBoundingClientRect();
      if (!origin || !portrait || !intro || !entry || !exit || !contact || !signaturePort || art.length !== 3) return;
      storyTop = bounds.top + window.scrollY;
      viewportHeight = window.innerHeight;
      const left = mobile ? 14 : Math.max(24, bounds.width * .035);
      const right = bounds.width - left;
      const first = { x: origin.left - bounds.left + origin.width / 2, y: origin.top - bounds.top + origin.height / 2 };
      originY = first.y;
      const bend = mobile ? Math.min(first.y + 30, intro.top - bounds.top - 14) : Math.max(first.y + 36, portrait.bottom - bounds.top + 18);
      let rail = left;
      let previousBottom = 0;
      let startY = first.y;
      let d = `M${first.x} ${first.y} C${first.x - 28} ${first.y + 12} ${rail} ${bend - 18} ${rail} ${bend}`;
      strokes = [];
      cues.clear();
      function switchRail(next: number) {
        if (next === rail) return;
        const y = previousBottom - 48;
        d += ` L${rail} ${y - 20} C${rail} ${y + 36} ${next} ${y - 36} ${next} ${y + 20}`;
        rail = next;
      }
      function finishOutside(segment: SVGGElement, end: number) {
        const paths = segment.querySelectorAll("path");
        paths.forEach(path => path.setAttribute("d", d));
        strokes.push(inkTrack(paths[1], startY, end, 0, 0, true));
      }
      for (const [index, mechanism] of mechanisms.entries()) {
        const { element, key } = mechanism;
        const rect = element.getBoundingClientRect();
        const x = rect.left - bounds.left;
        const y = rect.top - bounds.top;
        const fromLeft = mobile || key !== "bridge" || x + rect.width / 2 < bounds.width / 2;
        const plate = measurePlate(element, key, fromLeft);
        plates.set(element, plate);
        plate.draw();
        switchRail(fromLeft ? left : right);
        const edge = x + plate.entry.x;
        const entryY = y + plate.entry.y;
        const exitY = y + plate.exit.y;
        const middle = (entryY + exitY) / 2;
        const handoff = Math.min(viewportHeight * .36, 270);
        const start = middle - handoff;
        const end = middle + handoff;
        if (key === "bridge") {
          // Chapter navigation should bring the reader in before the first
          // impact, even when the phone layout places the art above the title.
          const chapter = element.closest("section")!;
          const chapterTop = chapter.getBoundingClientRect().top - bounds.top;
          const scrollAtApproach = start + (end - start) * .16 - viewportHeight * .54;
          chapter.style.scrollMarginTop = `${Math.max(0, chapterTop - scrollAtApproach)}px`;
        } else {
          const scrollAtApproach = start + (end - start) * .08 - viewportHeight * .54;
          element.style.scrollMarginTop = `${Math.max(0, y - scrollAtApproach)}px`;
        }
        const corner = Math.min(Math.abs(edge - rail) * .65, mobile ? 24 : 65);
        d += ` L${rail} ${entryY - corner} Q${rail} ${entryY} ${edge} ${entryY}`;
        finishOutside(segments[index], start);
        const stroke = inkTrack(plate.ink, start, end, x, y, false, plate.fraction);
        mechanism.stroke = stroke;
        cues.set(stroke, mechanism);
        strokes.push(stroke);
        if (key === "practice") rail = right;
        d = `M${x + plate.exit.x} ${exitY} Q${rail} ${exitY} ${rail} ${exitY + corner}`;
        startY = end;
        previousBottom = element.closest("section")!.getBoundingClientRect().bottom - bounds.top;
      }
      // The practice folder releases onto the right. Cross in its lower
      // margin, then follow the creative work down the left to the journey map.
      switchRail(left);
      if (portfolioPort && portfolioTrack) {
        const rect = portfolioPort.getBoundingClientRect();
        const x = rect.left + rect.width / 2 - bounds.left;
        const y = rect.top + rect.height / 2 - bounds.top;
        const reach = x - rail;
        const turn = Math.min(12, Math.abs(reach) / 3);
        // Stay in the gutter while the carousel turns, then visit its exit link.
        d += ` V${y - 2 * turn} Q${rail} ${y - turn} ${rail + reach * .3} ${y - turn}`;
        d += ` C${rail + reach * .6} ${y - turn} ${x} ${y - turn} ${x} ${y}`;
        finishOutside(portfolioTrack, y);
        startY = y;
        d = `M${x} ${y} C${x} ${y + turn} ${rail + reach * .6} ${y + turn} ${rail + reach * .3} ${y + turn}`;
        d += ` Q${rail} ${y + turn} ${rail} ${y + 2 * turn}`;
      }
      const mapEntryX = entry.left - bounds.left + entry.width / 2;
      const mapEntryY = entry.top - bounds.top + entry.height / 2;
      d += ` L${rail} ${mapEntryY - 28} Q${rail} ${mapEntryY} ${mapEntryX} ${mapEntryY}`;
      const mapBox = drawing!.getBoundingClientRect();
      mapStart = Math.max(startY + 1, mapBox.top - bounds.top + mapBox.height * .08);
      // Leave scroll room for the signing stroke even when the form folds
      // down to its confirmation or a tablet has an unusually tall viewport.
      const lastMarker = document.documentElement.scrollHeight - viewportHeight * .46 - storyTop;
      const span = Math.min(176, viewportHeight * .23);
      const reserved = Math.min(span * 1.45, (lastMarker - mapStart) * .46);
      mapEnd = Math.max(mapStart + 1, Math.min(mapBox.bottom - bounds.top - mapBox.height * .09, lastMarker - reserved));
      finishOutside(segments[3], mapStart);

      const mapExitX = exit.left - bounds.left + exit.width / 2;
      const mapExitY = exit.top - bounds.top + exit.height / 2;
      const endX = signaturePort.left - bounds.left + signaturePort.width / 2;
      const endY = signaturePort.top - bounds.top + signaturePort.height / 2;
      const outer = Math.min(right, Math.max(mapExitX + 38, contact.right - bounds.left + 24));
      const upperBend = Math.min(32, (outer - mapExitX) * .75);
      const lowerBend = Math.min(48, (outer - endX) * .48);
      // Come in from the right, tangent to the opening stroke of the S.
      startY = mapEnd;
      d = `M${mapExitX} ${mapExitY} Q${outer} ${mapExitY} ${outer} ${mapExitY + upperBend}`;
      d += ` V${endY - lowerBend} Q${outer} ${endY} ${outer - lowerBend} ${endY} H${endX}`;
      signEnd = Math.max(mapEnd + 2, Math.min(lastMarker - 1, endY + span * .52));
      signStart = Math.max(mapEnd + (signEnd - mapEnd) * .3, signEnd - span);
      finishOutside(segments[4], signStart);
      host.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
      layer.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
      host.style.opacity = "1";
      render();
    };
    const scheduleMeasure = () => {
      if (!layoutFrame && !disposed) layoutFrame = requestAnimationFrame(measure);
    };
    const mechanismLayout = (event: Event) => {
      plates.get(event.currentTarget as HTMLElement)?.draw();
      request();
    };
    mechanisms.forEach(({ element, key }) => {
      element.addEventListener(`thread:${key}-layout`, mechanismLayout);
      element.addEventListener("thread:replay-frame", request);
    });
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(story);
    story.querySelectorAll("[data-story-art], [data-plate-drawing], .story-part, .portrait-composition, .introduction-copy, [data-journey-map], #contact, [data-signature], #websites-motion, [data-creative-port]")
      .forEach(element => observer.observe(element));
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    window.addEventListener("scroll", request, { passive: true });
    document.addEventListener("visibilitychange", request);
    document.fonts.ready.then(scheduleMeasure);
    scheduleMeasure();

    return () => {
      disposed = true;
      refresh.current = () => {};
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      observer.disconnect();
      mechanisms.forEach(({ element, key }) => {
        element.removeEventListener(`thread:${key}-layout`, mechanismLayout);
        element.removeEventListener("thread:replay-frame", request);
      });
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", request);
      document.removeEventListener("visibilitychange", request);
    };
  }, []);

  return (
    <>
      <svg ref={svg} className="story-thread" fill="none" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {outsideSegments.map(index => <g key={index} data-thread-outside={index}>
          <path className="story-thread-base" />
          <path className="story-thread-drawn" />
        </g>)}
        <g data-thread-creative="portfolio">
          <path className="story-thread-base" />
          <path className="story-thread-drawn" />
        </g>
      </svg>
      <svg ref={orbLayer} className="story-thread-orb-layer" fill="none" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <ThreadOrb />
      </svg>
    </>
  );
}
