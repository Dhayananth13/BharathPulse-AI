import React, { useEffect, useRef } from 'react';

interface Dot {
  x: number;
  y: number;
  vx: number;
  life: number;
  green: boolean;
}

/**
 * Reports fall from citizens towards the crews. Scrolling grows the orb in the
 * gap between them; from then on it catches the dots and passes them along.
 */
export const GapScene: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const orb = orbRef.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dots: Dot[] = [];
    let raf = 0;
    let visible = false;
    let last = 0;
    let spawn = 0;

    const progress = () => {
      const room = section.offsetHeight - window.innerHeight;
      return Math.min(1, Math.max(0, -section.getBoundingClientRect().top / Math.max(1, room)));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const grow = still ? 1 : Math.min(1, Math.max(0, (progress() - 0.25) / 0.35));
      const eased = 1 - Math.pow(1 - grow, 3);
      const radius = eased * Math.min(74, h * 0.09);
      const cx = w / 2;
      const top = h * 0.33;
      const bottom = h * 0.7;
      const mid = (top + bottom) / 2;
      orb.style.transform = `translate(-50%, -50%) scale(${eased})`;
      orb.style.top = `${mid}px`;
      section.dataset.bridged = String(grow > 0.6);

      const dark = document.documentElement.classList.contains('dark');
      const ink = dark ? '236,236,238' : '55,62,73';
      const green = dark ? '139,220,156' : '61,127,52';

      ctx.strokeStyle = `rgba(${ink},0.22)`;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      spawn += dt * 9;
      while (spawn > 1) {
        spawn -= 1;
        dots.push({
          x: cx + (Math.random() - 0.5) * Math.min(420, w * 0.8),
          y: top - 6 + Math.random() * 14,
          vx: (Math.random() - 0.5) * 34,
          life: 1,
          green: false,
        });
      }

      dots = dots.filter((d) => d.life > 0 && d.y < bottom);
      for (const d of dots) {
        if (d.green) {
          d.y += 120 * dt;
          d.x += (cx - d.x) * 0.1;
        } else if (radius > 14) {
          const dx = cx - d.x;
          const dy = mid - d.y;
          const dist = Math.hypot(dx, dy) || 1;
          d.x += (dx / dist) * 130 * dt;
          d.y += (dy / dist) * 130 * dt;
          if (dist < radius) {
            d.green = true;
            d.x = cx;
            d.y = mid + radius * 0.6;
          }
        } else {
          d.y += 46 * dt;
          d.x += d.vx * dt;
          if (d.y > top + (mid - top) * 0.55) d.life -= dt * 0.9;
        }
        ctx.fillStyle = `rgba(${d.green ? green : ink},${Math.max(0, d.life) * (d.green ? 1 : 0.72)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.green ? 3.6 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      frame(now);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    if (still) {
      for (let i = 0; i < 240; i++) {
        last = 0;
        frame(NaN);
      }
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(section);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={sectionRef} className="bp-gap">
      <div className="bp-gap-in">
        <canvas ref={canvasRef} aria-hidden="true" />
        <span ref={orbRef} className="bp-orb bp-gap-orb" />
        <div className="bp-gap-side top">
          <h2 className="bp-h2">People who see the problem</h2>
          <p className="lost">Reports get lost on the way.</p>
          <p className="found">BharatPulse picks them up and passes them on.</p>
        </div>
        <div className="bp-gap-side bottom">
          <h2 className="bp-h2">Crews who can fix it</h2>
        </div>
      </div>
    </section>
  );
};
