"use client";

import { useEffect, useRef } from "react";
import "@/app/hubcity-motion.css";

// Choreography adapted from the supplied HTML's CSS3D renderer.
const LETTERS = [..."hubCity"];
const DEPTH = Array.from({ length: 9 }, (_, index) => index);
const STARTS = [
  [-550, -190, -480, 115, -260, -55],
  [210, -380, -260, -200, 190, 33],
  [-310, 250, 390, 180, -340, 60],
  [580, 160, -440, -110, 265, -65],
  [-210, -240, -620, 250, -190, 24],
  [410, -280, 310, -165, 370, -41],
  [680, 260, -280, 160, -310, 53],
];
const POINTS = Array.from({ length: 64 }, (_, index) => ({
  angle: index * 2.3999,
  radius: 0.1 + (index % 17) / 18,
  speed: 0.3 + (index % 11) / 21,
  size: 0.65 + (index % 4) * 0.48,
}));
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => 1 - Math.pow(1 - clamp(value), 4);

export function HubCityMotion() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const dialog = stage?.closest("dialog");
    if (!stage || !dialog) return;
    const logo = stage.querySelector<HTMLElement>(".hubcity-motion-logo")!;
    const letters = [...stage.querySelectorAll<HTMLElement>(".hubcity-motion-letter")];
    const attribution = stage.querySelector<HTMLElement>(".hubcity-motion-by")!;
    const labs = stage.querySelector<HTMLElement>(".hubcity-motion-labs")!;
    const rule = stage.querySelector<HTMLElement>(".hubcity-motion-rule")!;
    const flare = stage.querySelector<HTMLElement>(".hubcity-motion-flare")!;
    const spark = stage.querySelector<HTMLElement>(".hubcity-motion-spark")!;
    const canvas = stage.querySelector("canvas")!;
    const context = canvas.getContext("2d");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0 };
    let width = 0;
    let height = 0;
    let frame = 0;
    let startedAt = 0;

    function resize() {
      width = stage!.clientWidth;
      height = stage!.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function particles(time: number) {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#f8d979";
      for (const point of POINTS) {
        const angle = point.angle + time * point.speed * 0.065;
        const radius = Math.min(width * 0.39, height * 0.64) * (point.radius * 0.86 + 0.12);
        const twinkle = (Math.sin(time * point.speed * 2.2 + point.angle * 5.4) + 1) / 2;
        context.globalAlpha = 0.06 + twinkle * 0.25;
        context.beginPath();
        context.arc(
          width / 2 + Math.cos(angle) * radius * 1.18,
          height * 0.48 + Math.sin(angle) * radius * 0.7,
          point.size * (0.4 + 0.6 * twinkle),
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      context.globalAlpha = 1;
    }

    function paint(now: number, still = false) {
      frame = 0;
      if (!dialog!.open) return;
      const time = still ? 4.2 : (now - startedAt) / 1000;
      const scale = Math.min(width / 1000, 1);
      logo.style.transform = still
        ? "translate3d(-50%, -50%, 0)"
        : `translate3d(-50%, -49%, 0) rotateY(${pointer.x * 10 + Math.sin(time * 0.55) * 4}deg) rotateX(${-pointer.y * 7 + Math.cos(time * 0.49) * 2.5}deg) translateZ(${Math.sin(time * 0.9) * 7}px)`;
      letters.forEach((letter, index) => {
        const delay = 0.22 + index * 0.13;
        const progress = still ? 1 : ease((time - delay) / 1.43);
        const [dx, dy, dz, rx, ry, rz] = STARTS[index];
        const settled = Math.max(0, time - delay - 1.5);
        const bounce = still ? 0 : Math.sin(settled * 7) * Math.exp(-settled * 3) * 10;
        letter.style.transform = `translate3d(${(1 - progress) * dx * 0.5 * scale}px, ${(1 - progress) * dy * 0.44 * scale + bounce}px, ${(1 - progress) * dz * 0.65 * scale}px) rotateX(${(1 - progress) * rx}deg) rotateY(${(1 - progress) * ry}deg) rotateZ(${(1 - progress) * rz}deg)`;
        letter.style.opacity = String(still ? 1 : clamp((time - delay) / 0.31));
      });
      const by = still ? 1 : ease((time - 1.6) / 0.9);
      attribution.style.opacity = String(by);
      attribution.style.transform = `translate3d(${(1 - by) * -70}px, ${(1 - by) * 24}px, 12px) rotateY(${(1 - by) * -110}deg)`;
      labs.style.opacity = String(by);
      labs.style.transform = `translate3d(${(1 - by) * 70}px, ${(1 - by) * 30}px, 13px) rotateX(${(1 - by) * -70}deg)`;
      const line = still ? 1 : ease((time - 2.23) / 0.63);
      rule.style.transform = `translateX(-50%) scaleX(${line})`;
      rule.style.opacity = String(line);
      const wipe = clamp((time - 2.62) / 1.45);
      flare.style.opacity = String(still ? 0 : Math.sin(wipe * Math.PI) * 0.75);
      flare.style.transform = `translate3d(${-30 + wipe * 140}vw, -50%, 0) rotate(21deg)`;
      spark.style.opacity = String(still ? 0 : Math.pow(Math.sin(wipe * Math.PI), 2) * 0.85);
      spark.style.transform = `translate3d(${(-0.3 + wipe * 0.62) * width}px, 0, 0)`;
      particles(still ? 0 : time);
      if (!still) frame = requestAnimationFrame(paint);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function start() {
      stop();
      if (!dialog!.open) return;
      pointer.x = pointer.y = 0;
      resize();
      startedAt = performance.now();
      if (preference.matches) paint(startedAt, true);
      else paint(startedAt);
    }
    function move(event: PointerEvent) {
      const bounds = stage!.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      pointer.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    }
    function leave() {
      pointer.x = pointer.y = 0;
    }
    const visibility = new MutationObserver(() => {
      if (dialog.open) start();
      else stop();
    });
    visibility.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    const size = new ResizeObserver(() => {
      resize();
      if (dialog.open && preference.matches) paint(performance.now(), true);
    });
    size.observe(stage);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    preference.addEventListener("change", start);
    start();
    return () => {
      stop();
      visibility.disconnect();
      size.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      preference.removeEventListener("change", start);
    };
  }, []);

  return (
    <div ref={stageRef} className="hubcity-motion" role="img" aria-label="by HubCity · WoeLabs">
      <div className="hubcity-motion-ambient" aria-hidden="true" />
      <div className="hubcity-motion-rings" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <canvas className="hubcity-motion-particles" aria-hidden="true" />
      <div className="hubcity-motion-perspective" aria-hidden="true">
        <div className="hubcity-motion-logo">
          <span className="hubcity-motion-by" lang="en">
            by
          </span>
          <div className="hubcity-motion-word-group">
            <div className="hubcity-motion-word">
              {LETTERS.map((letter, index) => (
                <span
                  className={`hubcity-motion-letter ${index < 3 ? "hubcity-motion-hub" : "hubcity-motion-city"}`}
                  key={index}
                >
                  <span className="hubcity-motion-measure">{letter}</span>
                  {DEPTH.map((layer) => (
                    <span
                      key={layer}
                      className="hubcity-motion-depth"
                      style={{ transform: `translateZ(${(layer - 7) * 1.6}px)` }}
                    >
                      {letter}
                    </span>
                  ))}
                  <span className="hubcity-motion-face">{letter}</span>
                </span>
              ))}
            </div>
            <span className="hubcity-motion-labs">woelabs</span>
            <span className="hubcity-motion-rule" />
          </div>
        </div>
      </div>
      <div className="hubcity-motion-flare" aria-hidden="true" />
      <div className="hubcity-motion-spark" aria-hidden="true" />
      <div className="hubcity-motion-vignette" aria-hidden="true" />
      <div className="hubcity-motion-grain" aria-hidden="true" />
    </div>
  );
}
