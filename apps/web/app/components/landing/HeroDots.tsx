"use client";

import { useEffect, useRef } from "react";
import { DOT_SPACING, dotRadius } from "./dot-wave";

const DOT_COLOR = "rgba(59, 59, 214, 0.55)";

/** Animated dot field for the hero background. Dots keep a fixed CSS-pixel spacing at every width. */
export default function HeroDots({
  className,
}: {
  className?: string;
}): React.ReactNode {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let width = 0;
    let height = 0;
    let frame = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (seconds: number) => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = DOT_COLOR;
      for (let y = DOT_SPACING / 2; y < height; y += DOT_SPACING) {
        for (let x = DOT_SPACING / 2; x < width; x += DOT_SPACING) {
          context.beginPath();
          context.arc(x, y, dotRadius(x, y, seconds), 0, Math.PI * 2);
          context.fill();
        }
      }
    };

    const loop = (time: number) => {
      draw(time / 1000);
      frame = requestAnimationFrame(loop);
    };

    resize();
    if (reducedMotion) draw(0);
    else frame = requestAnimationFrame(loop);

    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion) draw(0);
    });
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
