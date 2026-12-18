'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useThemeAudio } from '../../context/ThemeAudioContext';
import { useLocalizedPath } from '../../i18n/I18nProvider';
import { startAnimationLoop, FPS_BY_TIER } from '../../lib/animationLoop';
import { createConstellationPainter, themeRgb, type ConstellationParticle } from '../../lib/constellation';

const LOOK = {
  hubLineAlpha: 0.35,
  lineAlpha: 0.18,
  mouseLinkRadius: 140,
  mouseLinkAlpha: 0.45,
  hubScale: 1.15,
  hubPulseScale: 0.35,
  hubAlpha: 0.85,
  nodeAlpha: 0.45,
  nodePulseAlpha: 0.3,
  auraAlpha: 0.12,
  auraPulseAlpha: 0.14,
};

// Case-study pages: the same field, quieter, so it never competes with text and screenshots.
const CALM_LOOK = {
  ...LOOK,
  hubLineAlpha: 0.16,
  lineAlpha: 0.08,
  hubAlpha: 0.5,
  nodeAlpha: 0.22,
  nodePulseAlpha: 0.18,
  auraAlpha: 0.05,
  auraPulseAlpha: 0.06,
};

const NO_MOUSE = { x: -1000, y: -1000 };

export default function ParticlesCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, targetX: -1000, targetY: -1000 });
  const { theme, perfTier } = useThemeAudio();
  const reducedMotion = useReducedMotion();
  // The home page paints its own opaque full-screen HUD over this canvas, so animating it
  // there would burn CPU on pixels nobody can see.
  const { path } = useLocalizedPath();
  const isHome = path === '/';
  // Fewer, slower, dimmer nodes with no cursor interaction on case studies.
  const calm = path.startsWith('/projects/');

  useEffect(() => {
    if (isHome) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let drawStatic: (() => void) | null = null; // set once render exists; used to repaint after resize
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isMobileOrTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
        window.innerWidth < 1024);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      // Resizing clears the canvas; redraw the single static frame in reduced-motion mode.
      if (drawStatic) drawStatic();
    };
    window.addEventListener('resize', handleResize);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = e.clientX;
      mouseRef.current.targetY = e.clientY;
    };

    const handleMouseLeave = () => {
      if (!isMobileOrTouch) {
        mouseRef.current.targetX = -1000;
        mouseRef.current.targetY = -1000;
      }
    };

    const interactive = !isMobileOrTouch && !calm;
    if (interactive) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave);
    }

    const paint = createConstellationPainter(themeRgb(theme), calm ? CALM_LOOK : LOOK);
    const speed = calm ? 0.45 : 1;

    // Calculate dynamic node count based on screen area & performance tier
    const area = width * height;
    const baseDensity = perfTier === 'saver' ? 32000 : perfTier === 'med' ? 19000 : 12500;
    const density = calm ? baseDensity * 2.2 : baseDensity;
    const particleCount = Math.min(150, Math.max(calm ? 20 : 35, Math.round(area / density)));

    const particles: ConstellationParticle[] = [];
    for (let i = 0; i < particleCount; i++) {
      const isHub = Math.random() > 0.82; // 18% are primary hub nodes
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45 * speed,
        vy: (Math.random() - 0.5) * 0.45 * speed,
        radius: isHub ? Math.random() * 1.5 + 1.8 : Math.random() * 1.3 + 0.8,
        pulseSpeed: 0.02 + Math.random() * 0.03,
        pulsePhase: Math.random() * Math.PI * 2,
        isHub,
      });
    }

    let time = 0;

    // dtModifier: elapsed time in 60 fps frames (provided by the shared loop driver)
    const render = (dtModifier: number) => {
      time += 0.025 * dtModifier * speed;

      // On touch / mobile devices, provide autonomous gentle orbital drifting
      if (isMobileOrTouch && !calm) {
        mouseRef.current.targetX = width * 0.5 + Math.sin(time * 0.4) * (width * 0.35);
        mouseRef.current.targetY = height * 0.5 + Math.cos(time * 0.3) * (height * 0.3);
      }

      // Mouse position easing
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.08 * dtModifier;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.08 * dtModifier;

      ctx.clearRect(0, 0, width, height);
      const mouse = mouseRef.current;
      const connectionDist = width < 640 ? 95 : 125;

      // Update positions
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * dtModifier;
        p.y += p.vy * dtModifier;

        // Wrap around boundaries
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // Interactive mouse repulsion/funnel
        if (!calm && mouse.x > -500) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 19600 && d2 > 0.0001) {
            const dist = Math.sqrt(d2);
            const force = ((1 - dist / 140) * 1.4) * dtModifier;
            p.x -= (dx / dist) * force;
            p.y -= (dy / dist) * force;
          }
        }
      }

      paint(ctx, particles, calm ? NO_MOUSE : mouse, connectionDist, time);
    };

    if (reducedMotion) drawStatic = () => render(0);

    const stopLoop = startAnimationLoop(render, {
      // The calm drift moves a fraction of a pixel per frame: 30 fps looks identical.
      fps: calm ? Math.min(30, FPS_BY_TIER[perfTier] ?? 60) : FPS_BY_TIER[perfTier] ?? 60,
      staticFrame: Boolean(reducedMotion),
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      if (interactive) {
        window.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseleave', handleMouseLeave);
      }
      stopLoop();
    };
  }, [theme, perfTier, reducedMotion, isHome, calm]);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 pointer-events-none z-0 select-none transition-opacity duration-700 ${calm ? 'opacity-60' : 'opacity-85'} ${isHome ? 'hidden' : ''}`}
    />
  );
}
