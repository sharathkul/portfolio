"use client";

import { useEffect, useRef } from "react";
import styles from "./WorkAtmosphere.module.css";

const vertex = `
attribute vec2 point;
void main() { gl_Position = vec4(point, 0.0, 1.0); }
`;

// One orthographic ray per pixel, through a glass sphere and onto two printed proofs.
// The same ink function supplies both the artwork and its magnified reflection.
const fragment = `
precision highp float;
uniform vec2 viewport;
uniform vec3 pose;
uniform float detached;
uniform float lift;
const vec3 paper = vec3(.957, .949, .925);
const vec3 light = vec3(-.62, .74, -.25);
const float radius = .96;
const float beadRadius = .16;

vec2 rotate2(vec2 p, float a) {
  return vec2(cos(a)*p.x - sin(a)*p.y, sin(a)*p.x + cos(a)*p.y);
}
float box(vec2 p, vec2 halfSize) {
  vec2 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x,d.y), 0.0);
}
vec2 proof(vec3 p) { return rotate2(p.xz - vec2(-.05,.02), -.22); }
vec2 under(vec3 p) { return rotate2(p.xz - vec2(.15,.03), -.065); }
vec3 ball() { return vec3(.40 + .15*pose.x + .18*pose.z, radius+.072, .24 + .045*pose.y); }
vec3 bead() { return vec3(-1.41,.235,.40); }

float shade(vec3 p, vec3 center, float r) {
  vec3 delta = center - p;
  float along = dot(delta,light);
  float distance = length(delta - light*max(along,0.0));
  return (1.0-smoothstep(.30*r, r+.22*max(0.0,along), distance))*step(0.0,along);
}
vec3 printInk(vec2 p) {
  vec3 stock = vec3(.88,.90,.90);
  // Offset concentric arcs, clipped to the printable area of the upper sheet.
  float field = box(p, vec2(1.98,1.05));
  vec2 center = p - vec2(-1.36,-.78);
  float ring = length(vec2(center.x*.90, center.y));
  float cycles = ring*30.0 + .75*sin(center.y*2.3);
  float aa = min(.85, 135.0 / viewport.y);
  float stripes = smoothstep(-aa, aa, cos(cycles) - .09);
  float disk = 1.0-smoothstep(1.30,1.31,ring);
  vec3 ink = mix(vec3(.24,.37,.54),vec3(.075,.13,.24),disk);
  float fieldMask = 1.0 - smoothstep(-.005,.005,field);
  vec3 color = mix(stock, ink, stripes*fieldMask*.94);
  // A crop mark and a warm register stripe show the sheet orientation through the glass.
  float stripe = box(p - vec2(1.61,-.03), vec2(.058,1.04));
  color = mix(color, vec3(.90,.39,.20), (1.0 - smoothstep(-.004,.004,stripe))*fieldMask);
  return color;
}
float softbox(vec3 direction, vec3 axis, vec2 size) {
  axis = normalize(axis);
  vec3 across = normalize(cross(axis, vec3(0.0,1.0,0.0)));
  vec3 up = cross(across,axis);
  float depth = dot(direction,axis);
  vec2 p = vec2(dot(direction,across),dot(direction,up))/max(depth,.001);
  return (1.0 - smoothstep(-.025,.046,box(p,size))) * step(0.0,depth);
}
vec3 studio(vec3 d) {
  float sky = smoothstep(-.04,.80,d.y);
  vec3 c = mix(vec3(.10,.14,.21),vec3(.74,.82,.90), sky);
  c += vec3(.64,.62,.53) * softbox(d,vec3(-.9,.9,-.35), vec2(.37,.075));
  c += vec3(.51,.51,.50) * softbox(d,vec3(.62,.8,-.58), vec2(.09,.49));
  c -= vec3(.18,.17,.14) * softbox(d,vec3(-.48,.60,.71), vec2(.14,.48));
  return c;
}

vec4 sheetOrDesk(vec3 origin, vec3 d) {
  if (d.y >= -.001) return vec4(studio(d), 1.0);
  vec3 top = origin + d*((.070-origin.y)/d.y);
  vec3 lower = origin + d*((.039-origin.y)/d.y);
  vec3 floorPoint = origin + d*(-origin.y/d.y);
  vec2 size = vec2(2.17,1.23);
  vec2 topUv = proof(top);
  float topDist = box(topUv,size);
  float lowerDist = box(under(lower), size);
  vec3 pos = floorPoint;
  vec3 color = paper;
  float opacity;
  if (topDist < 0.0 && origin.y >= .069) {
    pos = top;
    color = printInk(topUv);
    opacity = 1.0;
  } else if (lowerDist < 0.0 && origin.y >= .038) {
    pos = lower;
    color = vec3(.71,.77,.82);
    color *= 1.0-.13*exp(-14.0*max(0.0,topDist));
    opacity = 1.0;
  } else {
    float sheetShadow = min(box(proof(floorPoint - vec3(.11,0.0,.07)),size),
                            box(under(floorPoint - vec3(.065,0.0,.035)),size));
    float strength = .23*exp(-9.0*max(0.0,sheetShadow)) + .055*exp(-3.0*max(0.0,sheetShadow));
    opacity = clamp(strength + .25*(1.0-lift)*shade(pos,ball(),radius),0.0,.68);
    return vec4(mix(paper,vec3(.17,.22,.29),opacity), opacity);
  }
  float shadow = (1.0-lift)*shade(pos,ball(),radius);
  color *= vec3(1.0) - vec3(.45,.40,.30)*shadow;
  vec2 contact = (pos.xz - ball().xz)/radius;
  color *= 1.0 - (1.0-lift)*.26*exp(-5.0*dot(contact,contact));
  color *= 1.0 - .36*shade(pos,bead(),beadRadius);
  vec2 causticUV = (pos.xz - ball().xz - vec2(.48,.13))/vec2(.66,.50);
  float caustic = exp(-7.5*abs(length(causticUV)-.88));
  color += vec3(.08,.115,.17)*caustic*shadow;
  return vec4(color,opacity);
}
float hit(vec3 eye, vec3 dir, vec3 center, float r) {
  vec3 offset = eye-center;
  float b = dot(dir,offset);
  float q = b*b-dot(offset,offset)+r*r;
  return q > 0.0 ? -b - sqrt(q) : 1.0e4;
}
vec4 casting(vec3 eye, vec3 dir) {
  vec3 center = ball();
  float t = detached > .5 ? 1.0e4 : hit(eye,dir,center,radius);
  float tb = hit(eye,dir,bead(),beadRadius);
  if (tb < t) {
    vec3 n = normalize(eye+tb*dir-bead());
    vec3 r = reflect(dir,n);
    vec3 metal = sheetOrDesk(bead()+n*(beadRadius+.0001),r).rgb;
    float spec = softbox(r,vec3(-.7,1.0,.0),vec2(.15,.38));
    return vec4((.70*metal+.30*studio(r))*vec3(.88,.95,1.0) + .16*spec,1.0);
  }
  if (t > 9000.0) return sheetOrDesk(eye,dir);
  vec3 entry = eye+t*dir;
  vec3 n = normalize(entry-center);
  vec3 through = refract(dir,n,1.0/1.50);
  float thickness = -2.0*dot(through,n)*radius;
  vec3 exitPoint = entry + through*thickness;
  vec3 exitNormal = normalize(exitPoint-center);
  vec3 outRay = refract(through,-exitNormal,1.50);
  vec3 transmission = sheetOrDesk(exitPoint + .0002*outRay,outRay).rgb;
  vec3 absorption = exp(-thickness*vec3(.98,.55,.17));
  float fresnel = .046+.954*pow(1.0-clamp(-dot(dir,n),0.0,1.0),5.0);
  vec3 reflection = reflect(dir,n);
  vec3 specular = sheetOrDesk(entry+.0002*reflection,reflection).rgb;
  float strip = softbox(reflection,vec3(-.65,1.0,.25),vec2(.31,.048));
  float upright = softbox(reflection,vec3(.8,.7,-.25),vec2(.045,.33));
  vec3 c = mix(transmission*absorption, specular, fresnel);
  c += (.34*strip + .23*upright) * vec3(.85,.93,1.0);
  c += .055*pow(max(0.0,1.0-abs(dot(outRay,light))),3.0)*vec3(.09,.36,.80);
  return vec4(c,1.0);
}
void main() {
  vec2 uv = (2.0*gl_FragCoord.xy-viewport)/viewport.y;
  vec3 camera = vec3(.72 + pose.x*.58,6.15 + pose.y*.43 + pose.z*.49,6.8);
  vec3 dir = normalize(-camera);
  vec3 right = normalize(cross(dir,vec3(0.0,1.0,0.0)));
  vec3 up = cross(right,dir);
  float zoom = max(1.76, 3.18*viewport.y/viewport.x);
  vec3 eye = camera + vec3(0.0,.54,0.0) + (right*uv.x + up*uv.y)*zoom;
  vec4 sampleColor = casting(eye,dir);
  // The floor is transparent. Its cast shadow blends into the host page's own stock.
  vec3 c = sampleColor.a < .999 ? vec3(.17,.22,.29) : sampleColor.rgb;
  gl_FragColor = vec4(c*sampleColor.a, sampleColor.a);
}
`;

function compile(gl: WebGLRenderingContext, type: number, code: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

export default function WorkAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let dispose: (() => void) | undefined;

    function setup() {
      dispose?.();
      dispose = undefined;
      if (!canvas || reduce.matches) return;
      const surface = canvas;
      const host = surface.parentElement;
      if (!host) return;
      const gl = surface.getContext("webgl", {
        alpha: true, antialias: false, depth: false, stencil: false,
        premultipliedAlpha: true, powerPreference: "low-power",
      });
      if (!gl || gl.isContextLost()) return;
      const program = gl.createProgram();
      const vs = compile(gl, gl.VERTEX_SHADER, vertex);
      const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
      const quad = gl.createBuffer();
      function release() {
        gl!.deleteProgram(program);
        gl!.deleteShader(vs);
        gl!.deleteShader(fs);
        gl!.deleteBuffer(quad);
      }
      if (!program || !vs || !fs || !quad) { release(); return; }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { release(); return; }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
      const point = gl.getAttribLocation(program, "point");
      gl.enableVertexAttribArray(point);
      gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
      const viewport = gl.getUniformLocation(program, "viewport");
      const pose = gl.getUniformLocation(program, "pose");
      const detached = gl.getUniformLocation(program, "detached");
      const lift = gl.getUniformLocation(program, "lift");
      const lensOrigin = host.querySelector<HTMLElement>("[data-relay-origin]");
      let frame = 0;
      let visible = true;
      let x = 0, y = 0, scroll = 0;
      let goalX = 0, goalY = 0, goalScroll = 0;
      let pageTop = 0;
      let travel = 1;

      function draw() {
        frame = 0;
        if (!visible || document.hidden) return;
        x += (goalX-x)*.22;
        y += (goalY-y)*.22;
        scroll += (goalScroll-scroll)*.22;
        // Project the sphere center through the same orthographic camera so
        // lifting it still lines up after pointer parallax or a reverse scroll.
        if (lensOrigin && host!.dataset.lifted !== "true") {
          const aspect = surface.width / surface.height;
          const zoom = Math.max(1.76, 3.18/aspect);
          const cx = .72 + x*.58, cy = 6.15 + y*.43 + scroll*.49;
          const planar = Math.hypot(cx, 6.8);
          const view = Math.hypot(planar, cy);
          const bx = .40 + .15*x + .18*scroll, bz = .24 + .045*y;
          const horizontal = (6.8*bx - cx*bz) / planar;
          const vertical = (.492*planar - (cx*bx + 6.8*bz)*cy/planar) / view;
          lensOrigin.style.left = `${50 + 50*horizontal/(aspect*zoom)}%`;
          lensOrigin.style.top = `${50 - 50*vertical/zoom}%`;
          lensOrigin.style.height = `${96/zoom}%`;
        }
        gl!.uniform3f(pose,x,y,scroll);
        gl!.uniform1f(detached,host!.dataset.lifted === "true" ? 1 : 0);
        gl!.uniform1f(lift,Number(host!.style.getPropertyValue("--lens-lift")) || 0);
        gl!.drawArrays(gl!.TRIANGLES,0,3);
        if (!host!.dataset.ready) host!.dataset.ready = "true";
        if (Math.max(Math.abs(goalX-x),Math.abs(goalY-y),Math.abs(goalScroll-scroll)) > .004) request();
      }
      function request() { if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw); }
      function onScroll() {
        goalScroll = Math.max(-1,Math.min(1,(window.scrollY-pageTop)/travel));
        request();
      }
      function measure() {
        const box = surface.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 1.75, 1050 / Math.max(1,box.width));
        const w = Math.max(1,Math.round(box.width*ratio));
        const h = Math.max(1,Math.round(box.height*ratio));
        if (surface.width !== w || surface.height !== h) {
          surface.width = w; surface.height = h;
        }
        gl!.viewport(0,0,w,h);
        gl!.uniform2f(viewport,w,h);
        pageTop = box.top + window.scrollY;
        travel = Math.max(window.innerHeight*.58,box.height);
        onScroll();
      }
      function follow(e: PointerEvent) {
        if (!visible || !finePointer.matches || e.pointerType === "touch") return;
        goalX = 2*e.clientX/window.innerWidth-1;
        goalY = 1-2*e.clientY/window.innerHeight;
        request();
      }
      function rest() { goalX = goalY = 0; request(); }
      const size = new ResizeObserver(measure);
      size.observe(surface);
      const inView = new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible) onScroll();
        else { cancelAnimationFrame(frame); frame = 0; }
      });
      inView.observe(surface);
      window.addEventListener("pointermove",follow,{passive:true});
      window.addEventListener("scroll",onScroll,{passive:true});
      host.addEventListener("studio-lens",request);
      window.addEventListener("blur",rest);
      document.documentElement.addEventListener("pointerleave",rest);
      document.addEventListener("visibilitychange",request);
      measure();
      dispose = () => {
        cancelAnimationFrame(frame);
        size.disconnect(); inView.disconnect();
        window.removeEventListener("pointermove",follow);
        window.removeEventListener("scroll",onScroll);
        host!.removeEventListener("studio-lens",request);
        window.removeEventListener("blur",rest);
        document.documentElement.removeEventListener("pointerleave",rest);
        document.removeEventListener("visibilitychange",request);
        release();
        delete host!.dataset.ready;
      };
    }
    function onLost(event: Event) {
      event.preventDefault();
      dispose?.(); dispose = undefined;
    }
    setup();
    reduce.addEventListener("change",setup);
    canvas.addEventListener("webglcontextlost",onLost);
    canvas.addEventListener("webglcontextrestored",setup);
    return () => {
      dispose?.();
      reduce.removeEventListener("change",setup);
      canvas.removeEventListener("webglcontextlost",onLost);
      canvas.removeEventListener("webglcontextrestored",setup);
    };
  }, []);

  return (
    <div className={styles.atelier} aria-hidden="true" data-relay-proof>
      <img className={styles.poster} src="/studio-media/proof-lens.webp" alt="" width="660" height="348" />
      <img className={styles.bareProof} data-relay-paper src="/studio-media/proof-paper.webp" alt="" width="660" height="348" />
      <canvas className={styles.art} ref={canvasRef} />
      <span className={styles.origin} data-relay-origin />
    </div>
  );
}
