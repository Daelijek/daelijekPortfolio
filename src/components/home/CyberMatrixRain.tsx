'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { startAnimationLoop } from '@/lib/animationLoop';

// Full-height Cyber Terminal Matrix Rain Canvas
export default function CyberMatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (!parent) return;
    let width = (canvas.width = parent.offsetWidth);
    let height = (canvas.height = parent.offsetHeight);


    const tokens = [
      '0', '1', '0x7F', '0xA4', '0xFF', '0x00', '0x9C', '0x1A', '0x3E', '0x88',
      'KERNEL', 'QUANTUM', 'ASTANA', 'DIAS', 'YERMEK', 'SHADER', 'NODE',
      'VRAM', 'GL2', 'PIPE', 'BUFFER', 'SYNC', 'WEBGL2', 'LATENCY',
      '14MS', '60FPS', '51.16N', '71.44E', '2026', 'OK', 'READY', '101', '010',
      '01100', '10011', '0xFE', '0x2B', 'PORTFOLIO', 'SYS_INIT', 'HEX_STREAM'
    ];

    const columnWidth = 26;
    const columns = Math.floor(width / columnWidth);
    const drops: number[] = [];
    const speeds: number[] = [];

    for (let i = 0; i < columns; i++) {
      drops[i] = Math.random() * -60;
      speeds[i] = 1 + Math.random() * 2.2;
    }

    const handleResize = () => {
      if (!canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.offsetWidth;
      height = canvas.height = canvas.parentElement.offsetHeight;
      const targetColumns = Math.floor(width / columnWidth);
      while (drops.length < targetColumns) {
        drops.push(Math.random() * -60);
        speeds.push(1 + Math.random() * 2.2);
      }
    };

    window.addEventListener('resize', handleResize);

    // Glyph cache: every token is rasterized once per colour and then blitted with
    // drawImage + globalAlpha, which is much cheaper than ~180 fillText calls per frame.
    // (Opaque glyph drawn at globalAlpha a == glyph drawn in a colour with alpha a.)
    const FONT = '10px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
    const GLYPH_HEIGHT = 16;
    const GLYPH_BASELINE = 12;
    const glyphCache = new Map<string, HTMLCanvasElement>();
    const getGlyph = (text: string, color: string) => {
      const key = `${color}|${text}`;
      let glyph = glyphCache.get(key);
      if (glyph) return glyph;
      glyph = document.createElement('canvas');
      const gctx = glyph.getContext('2d');
      if (gctx) {
        gctx.font = FONT;
        glyph.width = Math.max(1, Math.ceil(gctx.measureText(text).width) + 2);
        glyph.height = GLYPH_HEIGHT;
        gctx.font = FONT; // resizing a canvas resets its state
        gctx.fillStyle = color;
        gctx.fillText(text, 0, GLYPH_BASELINE);
      }
      glyphCache.set(key, glyph);
      return glyph;
    };
    // Re-rasterize once web fonts have loaded, so glyphs never stay in a fallback font.
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) glyphCache.clear();
    });

    const WHITE = '#ffffff';
    const GREEN = 'rgb(0, 255, 159)';

    // dtModifier: elapsed time in 60 fps frames (provided by the shared loop driver)
    const draw = (dtModifier: number) => {

      // Clear canvas completely to keep 100% transparency
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < drops.length; i++) {
        const x = i * columnWidth + 6;
        const headY = drops[i] * 16;

        // Render head + trailing 5 fading characters
        for (let t = 0; t < 6; t++) {
          const charY = headY - t * 16;
          if (charY > -20 && charY < height + 20) {
            const text = tokens[(Math.floor(drops[i] * 7 + t + i * 13)) % tokens.length];

            // Leading character clean bright white, then white, then trailing fading green
            ctx.globalAlpha = t === 0 ? 0.7 : t === 1 ? 0.4 : Math.max(0.04, 0.28 - t * 0.05);
            ctx.drawImage(getGlyph(text, t < 2 ? WHITE : GREEN), x, Math.round(charY) - GLYPH_BASELINE);
          }
        }

        // Frame-rate independent respawn probability matching 60fps base rate (0.04)
        const resetProbability = 1 - Math.pow(0.96, dtModifier);
        if ((headY > height + 80 && Math.random() < resetProbability) || headY > height + 350) {
          drops[i] = -Math.random() * 10;
          speeds[i] = 1 + Math.random() * 2;
        }

        drops[i] += speeds[i] * 0.35 * dtModifier;
      }
      ctx.globalAlpha = 1;

    };

    // Reduced motion: no falling characters at all (a static frame would be empty anyway).
    if (reducedMotion) {
      return () => {
        active = false;
        window.removeEventListener('resize', handleResize);
      };
    }

    // Fixed 60 fps cap: the rain only plays on the boot screen, where the visitor switches
    // perf tiers — depending on the tier would restart the animation on every click.
    const stopLoop = startAnimationLoop(draw, { element: canvas, fps: 60 });

    return () => {
      active = false;
      window.removeEventListener('resize', handleResize);
      stopLoop();
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none opacity-40 select-none"
    />
  );
}
