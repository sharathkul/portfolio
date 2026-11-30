const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const paper = [244, 242, 236];
const chalk = [195, 208, 217];
const booth = [23, 35, 54];

export function exposeRoom(page: HTMLElement, shade: number) {
  const lightSide = shade < .3;
  const a = lightSide ? paper : chalk;
  const b = lightSide ? chalk : booth;
  const t = lightSide ? shade / .3 : (shade - .3) / .7;
  const rgb = a.map((v, i) => Math.round(mix(v, b[i], t)));
  const [r, g, bl] = rgb.map(v => Math.pow((v / 255 + .055) / 1.055, 2.4));
  const luminance = r * .2126 + g * .7152 + bl * .0722;
  const bright = luminance > .185;
  page.style.setProperty("--room-tone", `rgb(${rgb.join(" ")})`);
  page.style.setProperty("--stage-ink", bright ? (luminance > .38 ? "#17263d" : "#060c15") : "#fffdf5");
  page.style.setProperty("--stage-muted", bright ? (luminance > .46 ? "#425363" : "#101923") : (luminance < .075 ? "#c8d3dd" : "#ffffff"));
  page.style.setProperty("--studio-exposure", shade.toFixed(3));
}

export function turnPrint(plane: HTMLElement, from: DOMRect, to: DOMRect, progress: number) {
  const t = progress * progress * (3 - 2 * progress);
  const bow = Math.sin(Math.PI * t);
  const width = mix(from.width, to.width, t);
  const height = mix(from.height, to.height, t);
  const x = mix(from.left + from.width * .5, to.left + to.width * .5, t);
  const y = mix(from.top + from.height * .5, to.top + to.height * .5, t);
  plane.style.setProperty("--print-x", `${x - width * .5}px`);
  plane.style.setProperty("--print-y", `${y - height * .5 - bow * Math.min(32,from.height * .08)}px`);
  plane.style.setProperty("--print-width", `${width}px`);
  plane.style.setProperty("--print-height", `${height}px`);
  plane.style.setProperty("--print-roll", `${-7 * bow}deg`);
  plane.style.setProperty("--print-pitch", `${-11 * bow}deg`);
  plane.style.setProperty("--print-turn", `${180 * t}deg`);
}
