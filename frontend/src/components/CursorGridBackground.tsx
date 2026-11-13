'use client';

import React, { useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';

// Deterministic per-cell hash in [0, 1) for subtle staggered architectural construction
function cellHash(col: number, row: number): number {
  const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function CursorGridBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = {
      x: width * 0.5,
      y: height * 0.4,
      targetX: width * 0.5,
      targetY: height * 0.4,
      active: false,
    };

    // Smooth dark <-> light color blend (1 = dark, 0 = light) so animation never resets on toggle
    let darkBlend = themeRef.current === 'dark' ? 1 : 0;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const cellSize = 52;
    const cycleDurationSec = 8.2; // Slow, smooth architectural build-and-dissolve loop
    const startTime = performance.now();

    const render = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;

      // Smoothly interpolate theme blend during black <-> white transitions
      const targetBlend = themeRef.current === 'dark' ? 1 : 0;
      darkBlend += (targetBlend - darkBlend) * 0.12;

      // Smooth cursor tracking
      mouse.x += (mouse.targetX - mouse.x) * 0.1;
      mouse.y += (mouse.targetY - mouse.y) * 0.1;

      ctx.clearRect(0, 0, width, height);

      // Smoothly interpolated RGB channels between Light (20, 20, 24) and Dark (255, 255, 255)
      const strokeR = Math.round(20 + (255 - 20) * darkBlend);
      const strokeG = Math.round(20 + (255 - 20) * darkBlend);
      const strokeB = Math.round(24 + (255 - 24) * darkBlend);

      // 1. Soft Focused Light / Halo Around Normal Cursor (calibrated for both Dark & Light modes)
      const spotlightRadius = 240;
      const spotlight = ctx.createRadialGradient(
        mouse.x,
        mouse.y,
        0,
        mouse.x,
        mouse.y,
        spotlightRadius
      );
      if (darkBlend > 0.5) {
        spotlight.addColorStop(0, `rgba(255, 255, 255, ${(0.065 * darkBlend).toFixed(3)})`);
        spotlight.addColorStop(0.5, `rgba(220, 220, 228, ${(0.022 * darkBlend).toFixed(3)})`);
        spotlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        const lFactor = 1 - darkBlend;
        spotlight.addColorStop(0, `rgba(15, 23, 42, ${(0.055 * lFactor).toFixed(3)})`);
        spotlight.addColorStop(0.5, `rgba(100, 116, 139, ${(0.025 * lFactor).toFixed(3)})`);
        spotlight.addColorStop(1, 'rgba(246, 245, 240, 0)');
      }
      ctx.fillStyle = spotlight;
      ctx.fillRect(0, 0, width, height);

      // 2. Smooth Box-by-Box Building Grid (NO static ambient grid behind)
      const cols = Math.ceil(width / cellSize);
      const rows = Math.ceil(height / cellSize);
      const maxTileDist = Math.max(1, cols + rows);

      // Cycle phases (8.2s total):
      // 0.00 -> 0.58: Slow smooth box-by-box construction from bottom-left (0, rows) across screen
      // 0.58 -> 0.70: Constructed grid rests gently across screen
      // 0.70 -> 0.95: Smooth wave dissolve from bottom-left -> top-right back to clean canvas
      // 0.95 -> 1.00: Brief clean pause before next build cycle
      const cycle = (elapsedSec % cycleDurationSec) / cycleDurationSec;

      const buildFadeSpan = 0.16;
      const buildFrontier =
        cycle < 0.58
          ? smoothstep(0, 0.58, cycle) * (1 + buildFadeSpan)
          : 1 + buildFadeSpan;

      const dissolveFadeSpan = 0.18;
      const dissolveFrontier =
        cycle >= 0.70
          ? smoothstep(0.70, 0.95, cycle) * (1 + dissolveFadeSpan)
          : -dissolveFadeSpan;

      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          const x = i * cellSize;
          const y = j * cellSize;
          const cx = x + cellSize * 0.5;
          const cy = y + cellSize * 0.5;

          // Smooth distance from bottom-left corner (0, rows) with subtle staggered tile offset
          const manhattan = i + (rows - j);
          const euclid = Math.sqrt(i * i + (rows - j) * (rows - j));
          const tileJitter = cellHash(i, j);
          const tileThreshold =
            (manhattan * 0.52 + euclid * 0.48) / maxTileDist +
            (tileJitter - 0.5) * 0.065;

          // Smooth build-in progress [0..1]
          let buildPresence = 0;
          let frontierGlow = 0;

          if (cycle < 0.95) {
            const appearProgress = smoothstep(
              tileThreshold - buildFadeSpan * 0.25,
              tileThreshold + buildFadeSpan * 0.75,
              buildFrontier
            );
            const disappearProgress =
              cycle >= 0.70
                ? smoothstep(
                    tileThreshold - dissolveFadeSpan * 0.2,
                    tileThreshold + dissolveFadeSpan * 0.8,
                    dissolveFrontier
                  )
                : 0;

            buildPresence = Math.max(0, appearProgress * (1 - disappearProgress));

            // Highlight the active construction edge where boxes are currently building
            if (appearProgress > 0.02 && appearProgress < 0.98) {
              frontierGlow = Math.sin(appearProgress * Math.PI);
            }
          }

          // Cursor illumination reveals & softly highlights boxes strictly near the cursor
          const dxM = cx - mouse.x;
          const dyM = cy - mouse.y;
          const distMouse = Math.sqrt(dxM * dxM + dyM * dyM);
          const cursorPresence =
            distMouse < 200 ? Math.pow(1 - distMouse / 200, 1.55) : 0;

          const totalPresence = Math.min(1, Math.max(buildPresence, cursorPresence));

          // Nothing drawn for unbuilt / non-hovered cells (zero static grid)
          if (totalPresence <= 0.01) continue;

          // Subtle scale-in from 0.92 -> 1.0 as each box smoothly builds into place
          const scale = 0.92 + 0.08 * totalPresence;
          const boxSize = cellSize * scale;
          const drawX = cx - boxSize * 0.5;
          const drawY = cy - boxSize * 0.5;

          // Uniform color across every box (calibrated higher contrast in Light mode so white bg never washes it out)
          const lightBoost = 1 + (1 - darkBlend) * 0.85;
          const fillAlpha =
            (buildPresence * 0.04 +
              frontierGlow * 0.045 +
              cursorPresence * 0.048) *
            lightBoost;

          ctx.fillStyle = `rgba(${strokeR}, ${strokeG}, ${strokeB}, ${Math.min(0.14, fillAlpha).toFixed(3)})`;
          ctx.fillRect(drawX + 1, drawY + 1, Math.max(0, boxSize - 2), Math.max(0, boxSize - 2));

          // Uniform smooth architectural box border
          const borderBase = 0.14 + (1 - darkBlend) * 0.13;
          const borderEdge = 0.14 + (1 - darkBlend) * 0.11;
          const borderCursor = 0.2 + (1 - darkBlend) * 0.12;
          const borderAlpha =
            buildPresence * borderBase +
            frontierGlow * borderEdge +
            cursorPresence * borderCursor;

          ctx.lineWidth =
            frontierGlow > 0.35 || cursorPresence > 0.4
              ? 1.15
              : 0.85 + (1 - darkBlend) * 0.15;
          ctx.strokeStyle = `rgba(${strokeR}, ${strokeG}, ${strokeB}, ${Math.min(0.52, borderAlpha).toFixed(3)})`;
          ctx.strokeRect(drawX, drawY, boxSize, boxSize);
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.96 }}
    />
  );
}
