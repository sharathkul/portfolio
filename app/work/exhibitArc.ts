import type { CSSProperties } from "react";

export function exhibitArc(distance: number): CSSProperties {
  // A row of screens faces inwards. A work that leaves the room stays behind us.
  const magnitude = Math.min(Math.abs(distance), 1.65);
  const angle = magnitude * .87;
  const turn = Math.sign(distance);
  const opacity = Math.min(1, Math.max(0, (1.65 - magnitude) * 4));
  return {
    "--offset": turn * (Math.sin(angle) / Math.sin(.87) + Math.max(0, magnitude - 1) * .82),
    "--depth": 1 - Math.cos(angle),
    "--yaw": `${-turn * Math.min(magnitude, 1.4) * 55}deg`,
    "--lean": `${turn * Math.sin(angle) * 1.4}deg`,
    "--size": 1 - Math.min(magnitude, 1.65) * .15,
    "--shade": Math.min(magnitude, 1.5) * .32,
    "--shade-side": turn >= 0 ? "to right" : "to left",
    "--edge-x": turn >= 0 ? "100%" : "0%",
    "--visibility": opacity,
    zIndex: Math.round(30 - 7 * magnitude),
    visibility: opacity ? "visible" : "hidden",
  } as CSSProperties;
}
