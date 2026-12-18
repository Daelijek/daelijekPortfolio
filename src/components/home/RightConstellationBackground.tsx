'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useThemeAudio } from '../../context/ThemeAudioContext';
import { startAnimationLoop, FPS_BY_TIER } from '../../lib/animationLoop';
import { createConstellationPainter, themeRgb, type ConstellationParticle } from '../../lib/constellation';

const LOOK = {
  hubLineAlpha: 0.3,
  lineAlpha: 0.15,
  mouseLinkRadius: 130,
  mouseLinkAlpha: 0.45,
  hubScale: 1.2,
  hubPulseScale: 0.4,
  hubAlpha: 0.8,
  nodeAlpha: 0.4,
  nodePulseAlpha: 0.3,
  auraAlpha: 0.1,
  auraPulseAlpha: 0.12,
};

export default function RightConstellationBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, targetX: -1000, targetY: -1000 });
  const { theme, perfTier } = useThemeAudio();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let drawStatic: (() => void) | null = null; // set once render exists; used to repaint after resize
    let height = 0;
    // Canvas position, cached so mousemove never forces a synchronous layout.
    let canvasLeft = 0;
    let canvasTop = 0;

    const updateOffset = () => {
      const rect = canvas.getBoundingClientRect();
      canvasLeft = rect.left;
      canvasTop = rect.top;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent
        ? parent.getBoundingClientRect()
        : { width: window.innerWidth / 2, height: window.innerHeight };
      const dpr = Math.min(window.devicePixelRatio || 1, perfTier === 'high' ? 2 : 1);

      width = rect.width;
      height = rect.height;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      updateOffset();
      if (drawStatic) drawStatic();
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', updateOffset, { passive: true });

    const isMobileOrTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
       'ontouchstart' in window ||
       (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
       window.innerWidth < 1024);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = e.clientX - canvasLeft;
      mouseRef.current.targetY = e.clientY - canvasTop;
    };

    const handleMouseLeave = () => {
      mouseRef.current.targetX = -1000;
      mouseRef.current.targetY = -1000;
    };

    if (!isMobileOrTouch) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      if (canvas.parentElement) {
        canvas.parentElement.addEventListener('mouseleave', handleMouseLeave);
      }
    }

    const paint = createConstellationPainter(themeRgb(theme), LOOK);

    // Initialize particles
    const count = perfTier === 'saver' ? 24 : perfTier === 'med' ? 45 : 70;
    const particles: ConstellationParticle[] = [];

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * (width || 600),
        y: Math.random() * (height || 800),
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 1,
        pulseSpeed: 0.02 + Math.random() * 0.03,
        pulsePhase: Math.random() * Math.PI * 2,
        isHub: Math.random() > 0.8,
      });
    }

    let time = 0;

    // dt: elapsed time in 60 fps frames, so speed no longer depends on the display refresh rate
    const render = (dt: number) => {
      time += 0.02 * dt;
      const ease = Math.min(1, 0.08 * dt);
      ctx.clearRect(0, 0, width, height);

      // Autonomous gentle motion on mobile, smooth mouse follow on desktop
      if (isMobileOrTouch) {
        mouseRef.current.x = (width * 0.5) + Math.cos(time * 0.7) * (width * 0.3);
        mouseRef.current.y = (height * 0.45) + Math.sin(time * 0.9) * (height * 0.25);
      } else {
        mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * ease;
        mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * ease;
      }

      const mouse = mouseRef.current;
      const connectionDist = width < 500 ? 95 : 120;

      // Update positions
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Wrap around boundaries with margin
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // Interactive mouse funnel/repulsion
        if (mouse.x > -500) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 19600 && d2 > 0.0001) {
            const dist = Math.sqrt(d2);
            const force = (1 - dist / 140) * 1.5 * dt;
            p.x -= (dx / dist) * force;
            p.y -= (dy / dist) * force;
          }
        }
      }

      paint(ctx, particles, mouse, connectionDist, time);
    };

    if (reducedMotion) drawStatic = () => render(0);

    const stopLoop = startAnimationLoop(render, {
      element: canvas,
      fps: FPS_BY_TIER[perfTier] ?? 60,
      staticFrame: Boolean(reducedMotion),
    });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateOffset);
      if (!isMobileOrTouch) {
        window.removeEventListener('mousemove', handleMouseMove);
        if (canvas.parentElement) {
          canvas.parentElement.removeEventListener('mouseleave', handleMouseLeave);
        }
      }
      resizeObserver.disconnect();
      stopLoop();
    };
  }, [theme, perfTier, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none select-none z-0 opacity-80"
    />
  );
}
