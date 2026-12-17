'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useThemeAudio } from '../../context/ThemeAudioContext';
import { startAnimationLoop, FPS_BY_TIER } from '../../lib/animationLoop';
import { CircleBatch, alphaRamp } from '../../lib/canvasBatch';
import { themeRgb } from '../../lib/constellation';

// Glow halo of a lattice node. Identical to `shadowBlur: 6` with a 60% shadow colour, but
// pre-rendered once per radius instead of blurred again for every node on every frame.
const GLOW_BLUR = 6; // device pixels, like canvas shadowBlur (which ignores the transform)
const GLOW_RADIUS_STEP = 0.25; // device pixels between cached halo sizes

export default function QuantumMatrixBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, targetX: -1000, targetY: -1000 });
  const { theme, perfTier } = useThemeAudio();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The lattice paints an opaque background every frame, so the canvas needs no alpha
    // channel: the browser can skip blending it with the page.
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let width = 0;
    let drawStatic: (() => void) | null = null; // set once render exists; used to repaint after resize
    let height = 0;
    let dpr = 1;
    let time = 0;
    // Canvas position, cached so mousemove never forces a synchronous layout.
    let canvasLeft = 0;
    let canvasTop = 0;

    const color = themeRgb(theme);
    const rgb = `${color.r}, ${color.g}, ${color.b}`;
    const lineStyle = `rgba(${rgb}, 0.17)`;
    const diagonalStyle = `rgba(${rgb}, 0.07)`;
    const majorStyles = alphaRamp(rgb, 0.25, 0.25);
    const glowCoreStyles = alphaRamp(rgb, 0.4, 0.85);

    let ambientGrad: CanvasGradient | null = null;
    const glowSprites = new Map<number, HTMLCanvasElement>();

    /** Halo only (no core), at full strength; drawn with globalAlpha = node opacity. */
    const getGlowSprite = (radiusDevicePx: number) => {
      const key = Math.round(radiusDevicePx / GLOW_RADIUS_STEP);
      let sprite = glowSprites.get(key);
      if (sprite) return sprite;

      const r = key * GLOW_RADIUS_STEP;
      const half = Math.ceil(r + GLOW_BLUR * 2);
      sprite = document.createElement('canvas');
      sprite.width = sprite.height = half * 2;
      const sctx = sprite.getContext('2d');
      if (sctx) {
        // Draw the disc outside the sprite and offset its shadow back in: only the halo lands.
        const offset = half * 4;
        sctx.shadowColor = `rgba(${rgb}, 0.6)`;
        sctx.shadowBlur = GLOW_BLUR;
        sctx.shadowOffsetX = offset;
        sctx.fillStyle = `rgb(${rgb})`;
        sctx.beginPath();
        sctx.arc(half - offset, half, r, 0, Math.PI * 2);
        sctx.fill();
      }
      glowSprites.set(key, sprite);
      return sprite;
    };

    const updateOffset = () => {
      const rect = canvas.getBoundingClientRect();
      canvasLeft = rect.left;
      canvasTop = rect.top;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth / 2, height: window.innerHeight };
      const nextDpr = Math.min(window.devicePixelRatio || 1, perfTier === 'high' ? 2 : 1);
      if (nextDpr !== dpr) glowSprites.clear();
      dpr = nextDpr;

      width = rect.width;
      height = rect.height;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      // Subtle diffuse ambient glow; depends only on size and theme, so built here, not per frame.
      ambientGrad = ctx.createRadialGradient(width * 0.45, height * 0.5, 20, width * 0.45, height * 0.5, width * 0.65);
      ambientGrad.addColorStop(0, `rgba(${rgb}, 0.055)`);
      ambientGrad.addColorStop(0.6, `rgba(${rgb}, 0.02)`);
      ambientGrad.addColorStop(1, 'transparent');

      updateOffset();
      // Resizing clears the canvas; redraw the single static frame in reduced-motion mode.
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
      document.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    }

    // 3D Grid Parameters
    const cols = perfTier === 'saver' ? 18 : perfTier === 'med' ? 24 : 30;
    const rows = perfTier === 'saver' ? 24 : perfTier === 'med' ? 32 : 40;
    const fov = 450;
    const maxDist = isMobileOrTouch ? 180 : 200;
    const warpStrength = isMobileOrTouch ? 0.26 : 0.35;
    const zPull = isMobileOrTouch ? 50 : 70;

    // Per-frame vertex buffers, allocated once (no objects created inside the frame loop).
    const total = rows * cols;
    const ptX = new Float32Array(total);
    const ptY = new Float32Array(total);
    const ptScale = new Float32Array(total);
    const ptNear = new Uint8Array(total);
    // Constant parts of the wave terms.
    const radialBase = new Float32Array(total);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) radialBase[r * cols + c] = Math.sqrt(c * c + r * r) * 0.4;
    }
    const waveCol = new Float32Array(cols);
    const waveRow = new Float32Array(rows);
    const waveDiag = new Float32Array(rows + cols);

    const glowCores = new CircleBatch();
    const majorNodes = new CircleBatch();

    // dt: elapsed time in 60 fps frames, so speed no longer depends on the display refresh rate
    const render = (dt: number) => {
      time += (perfTier === 'saver' ? 0.012 : 0.018) * dt;
      const ease = Math.min(1, 0.08 * dt);
      const idleEase = Math.min(1, 0.04 * dt);

      let mx, my;
      if (isMobileOrTouch) {
        // Continuous, organic autonomous motion on mobile/touch screens
        mx = width * 0.5 + Math.sin(time * 0.85) * (width * 0.28);
        my = height * 0.5 + Math.cos(time * 0.65) * (height * 0.24);
      } else {
        // Desktop: follow cursor smoothly if hovered, otherwise float smoothly
        if (mouseRef.current.targetX > -500) {
          mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * ease;
          mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * ease;
        } else {
          const idleX = width * 0.5 + Math.sin(time * 0.85) * (width * 0.28);
          const idleY = height * 0.5 + Math.cos(time * 0.65) * (height * 0.24);
          mouseRef.current.x += (idleX - mouseRef.current.x) * idleEase;
          mouseRef.current.y += (idleY - mouseRef.current.y) * idleEase;
        }
        mx = mouseRef.current.x;
        my = mouseRef.current.y;
      }

      // Deep dark obsidian background (opaque, so no clearRect is needed)
      ctx.fillStyle = '#040608';
      ctx.fillRect(0, 0, width, height);

      if (ambientGrad) {
        ctx.fillStyle = ambientGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Center point for 3D coordinate space
      const gridWidth = width * 1.35;
      const gridHeight = height * 1.35;
      const cellW = gridWidth / (cols - 1);
      const cellH = gridHeight / (rows - 1);
      const halfW = width * 0.5;
      const halfH = height * 0.5;

      // Quantum harmonic breathing wave: the separable terms are computed once per row/column.
      for (let c = 0; c < cols; c++) waveCol[c] = Math.sin(c * 0.35 + time * 0.8);
      for (let r = 0; r < rows; r++) waveRow[r] = Math.cos(r * 0.35 + time * 0.6);
      for (let s = 0; s < rows + cols; s++) waveDiag[s] = Math.sin(s * 0.25 - time * 1.2) * 18;
      const radialPhase = time * 1.5;

      for (let r = 0; r < rows; r++) {
        const baseY = -gridHeight * 0.5 + r * cellH;
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const baseX = -gridWidth * 0.5 + c * cellW;

          let z = waveCol[c] * waveRow[r] * 28 + waveDiag[c + r] + Math.sin(radialBase[i] - radialPhase) * 12;

          // Gravitational warp / distortion under cursor or autonomous epicenter
          let warpX = 0;
          let warpY = 0;
          let near = 0;

          const dx = halfW + baseX - mx;
          const dy = halfH + baseY - my;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDist) {
            near = 1;
            const force = (1 - dist / maxDist);
            warpX = -dx * force * warpStrength;
            warpY = -dy * force * warpStrength;
            z -= force * zPull;
          }

          const scale = fov / (fov + z + 120);
          ptX[i] = halfW + (baseX + warpX) * scale;
          ptY[i] = halfH + (baseY + warpY) * scale;
          ptScale[i] = scale;
          ptNear[i] = near;
        }
      }

      ctx.lineWidth = 0.85;
      ctx.strokeStyle = lineStyle;

      // Horizontal lattice lines (one path for all rows)
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const row = r * cols;
        ctx.moveTo(ptX[row], ptY[row]);
        for (let c = 1; c < cols; c++) ctx.lineTo(ptX[row + c], ptY[row + c]);
      }
      ctx.stroke();

      // Vertical lattice lines (one path for all columns)
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        ctx.moveTo(ptX[c], ptY[c]);
        for (let r = 1; r < rows; r++) ctx.lineTo(ptX[r * cols + c], ptY[r * cols + c]);
      }
      ctx.stroke();

      // Draw diagonal quantum energy cross-threads
      ctx.beginPath();
      for (let r = 0; r < rows - 1; r += 2) {
        for (let c = 0; c < cols - 1; c += 2) {
          const i1 = r * cols + c;
          const i2 = i1 + cols + 1;
          ctx.moveTo(ptX[i1], ptY[i1]);
          ctx.lineTo(ptX[i2], ptY[i2]);
        }
      }
      ctx.strokeStyle = diagonalStyle;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      // Glowing Quantum Lattice Nodes: halos are sprites, cores and dots are batched paths.
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isMajorNode = (r % 3 === 0 && c % 3 === 0);
          const i = r * cols + c;
          if (!isMajorNode && !ptNear[i]) continue;

          const pulse = Math.sin(time * 2 + c * 0.2 + r * 0.2) * 0.5 + 0.5;
          const isGlowNode = ptNear[i] === 1 || (isMajorNode && pulse > 0.75);
          const x = ptX[i];
          const y = ptY[i];

          if (isGlowNode) {
            const radius = (1.8 + pulse * 1.2) * ptScale[i];
            const sprite = getGlowSprite(radius * dpr);
            const size = sprite.width / dpr;
            ctx.globalAlpha = 0.4 + pulse * 0.45;
            ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
            glowCores.add(pulse, x, y, radius);
          } else {
            majorNodes.add(1, x, y, 1.2 * ptScale[i]);
          }
        }
      }
      ctx.globalAlpha = 1;
      glowCores.fill(ctx, glowCoreStyles);
      majorNodes.fill(ctx, majorStyles);
    };

    if (reducedMotion) drawStatic = () => render(0);

    const stopLoop = startAnimationLoop(render, {
      element: canvas,
      fps: FPS_BY_TIER[perfTier] ?? 60,
      staticFrame: Boolean(reducedMotion),
    });

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateOffset);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [theme, perfTier, reducedMotion]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* 3D Quantum Matrix Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block w-full h-full"
      />

      {/* Atmospheric edge gradients */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0e14]/60 via-transparent to-[#0a0e14]/70 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a0e14]/70 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
