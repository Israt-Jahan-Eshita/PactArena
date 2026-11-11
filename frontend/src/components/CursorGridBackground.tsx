'use client';

import React, { useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';

export default function CursorGridBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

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
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);

    const cellSize = 48;

    const render = () => {
      // Smooth mouse interpolation
      mouse.x += (mouse.targetX - mouse.x) * 0.08;
      mouse.y += (mouse.targetY - mouse.y) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const isDark = theme === 'dark';
      
      // Base cell border color
      const baseCellBorder = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(20, 20, 20, 0.06)';
      const guideColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(20, 20, 20, 0.08)';

      // 1. Draw structural vertical guide hairlines at 17%, 50%, 83%
      ctx.lineWidth = 1;
      ctx.strokeStyle = guideColor;
      const guides = [0.17 * width, 0.5 * width, 0.83 * width];
      guides.forEach((gx) => {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      });

      // 2. Draw architectural grid cells (boxes) across entire viewport
      const cols = Math.ceil(width / cellSize);
      const rows = Math.ceil(height / cellSize);

      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          const originX = i * cellSize;
          const originY = j * cellSize;

          // Distance from mouse to cell center
          const centerX = originX + cellSize * 0.5;
          const centerY = originY + cellSize * 0.5;
          const dx = centerX - mouse.x;
          const dy = centerY - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          // Draw individual cell box
          if (dist < 260) {
            // Illuminated active cell near cursor
            const intensity = 1 - dist / 260;
            ctx.lineWidth = 1;
            ctx.strokeStyle = isDark
              ? `rgba(255, 255, 255, ${0.05 + intensity * 0.32})`
              : `rgba(20, 20, 20, ${0.06 + intensity * 0.32})`;
            
            // Subtle fill glow inside cell
            ctx.fillStyle = isDark
              ? `rgba(255, 255, 255, ${intensity * 0.035})`
              : `rgba(20, 20, 20, ${intensity * 0.03})`;
            ctx.fillRect(originX, originY, cellSize, cellSize);
            ctx.strokeRect(originX, originY, cellSize, cellSize);

            // Small corner dot at intersection
            ctx.fillStyle = isDark
              ? `rgba(255, 255, 255, ${0.2 + intensity * 0.5})`
              : `rgba(20, 20, 20, ${0.2 + intensity * 0.5})`;
            ctx.fillRect(originX - 1, originY - 1, 2, 2);
          } else {
            // Standard ambient cell box
            ctx.lineWidth = 0.75;
            ctx.strokeStyle = baseCellBorder;
            ctx.strokeRect(originX, originY, cellSize, cellSize);

            // Tiny faint intersection dot
            ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(20, 20, 20, 0.07)';
            ctx.fillRect(originX - 0.75, originY - 0.75, 1.5, 1.5);
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.9 }}
    />
  );
}
