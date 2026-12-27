import { useEffect, useRef } from 'react';
import type { ActiveSeasonalThemeId } from '../types/saas';
import { SEASONAL_THEMES } from '../lib/seasonalThemes';
import { SeasonalMenuFrame } from './SeasonalMenuFrame';

interface SeasonalOverlayProps {
  themeId: ActiveSeasonalThemeId | null;
  isLight?: boolean;
  contained?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
  phase: number;
  colorIdx: number;
  variant: number;
}

/**
 * Lightweight, ornate seasonal/holiday ambient canvas (larger detailed snowflakes,
 * petals, autumn leaves, Novruz sparks, and Halloween embers).
 * Purely visual — pointer-events: none, respects prefers-reduced-motion, pauses when hidden.
 */
export function SeasonalOverlay({
  themeId,
  isLight = false,
  contained = false,
}: SeasonalOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!themeId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const meta = SEASONAL_THEMES[themeId];
    const kind = meta.particleKind;

    const palettes: Record<typeof kind, string[]> = {
      snow: isLight
        ? ['#C59A4B', '#7BA8D4', '#D7B264']
        : ['#FFFFFF', '#F7DA96', '#DCEEFF'],
      novruz: isLight
        ? ['#2E945B', '#C99230', '#DE7A36']
        : ['#68C98F', '#F5CE72', '#F2964B'],
      halloween: isLight
        ? ['#C9621C', '#8C44B8', '#D99430']
        : ['#F59638', '#FFCA6B', '#B36EE0'],
      valentine: isLight
        ? ['#CC5874', '#D98E70', '#E57A92']
        : ['#F090A6', '#F8CEB0', '#E26C8A'],
      autumn: isLight
        ? ['#B85B26', '#C98A32', '#9C4220']
        : ['#E59648', '#F2C672', '#C96332'],
      spring: isLight
        ? ['#D47B9C', '#5CA86E', '#E3A476']
        : ['#F5B5CA', '#A9DFB4', '#FCE4D0'],
    };
    const colors = palettes[kind];

    let width = 1;
    let height = 1;
    let isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const resize = () => {
      const parent = contained ? canvas.parentElement : null;
      width = Math.max(parent ? parent.clientWidth : window.innerWidth, 120);
      height = Math.max(parent ? parent.clientHeight : window.innerHeight, 120);
      isMobile = !contained && width < 768;
      // Cap mobile canvas DPR to 1 to save >2x GPU backing memory on Retina iOS devices
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const scaleFactor = contained ? 0.68 : 1.0;
    const baseCount = contained ? 10 : isMobile ? 12 : 22;
    const particles: Particle[] = [];

    const spawn = (randomY: boolean): Particle => {
      const rising = kind === 'halloween' || (kind === 'novruz' && Math.random() < 0.45);
      const rawSize =
        kind === 'snow'
          ? 6.2 + Math.random() * 6.8
          : kind === 'autumn'
            ? 8.5 + Math.random() * 7.5
            : kind === 'valentine' || kind === 'spring' || kind === 'novruz'
              ? 6.8 + Math.random() * 6.2
              : 6.0 + Math.random() * 6.5;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : rising ? height + 24 : -24,
        vx: (Math.random() - 0.5) * (kind === 'autumn' ? 30 : 20),
        vy: rising
          ? -(16 + Math.random() * 24)
          : 18 + Math.random() * (kind === 'snow' ? 26 : 24),
        size: rawSize * scaleFactor,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.15,
        alpha: 0.34 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        colorIdx: Math.floor(Math.random() * colors.length),
        variant: Math.random(),
      };
    };

    for (let i = 0; i < baseCount; i += 1) {
      particles.push(spawn(true));
    }

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const drawSnowflake = (s: number) => {
      ctx.lineWidth = Math.max(1.1, s * 0.13);
      ctx.lineCap = 'round';
      for (let k = 0; k < 6; k += 1) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s);
        // Delicate crystalline chevron branches
        ctx.moveTo(0, -s * 0.56);
        ctx.lineTo(s * 0.26, -s * 0.78);
        ctx.moveTo(0, -s * 0.56);
        ctx.lineTo(-s * 0.26, -s * 0.78);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawParticle = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      const col = colors[p.colorIdx];
      ctx.fillStyle = col;
      ctx.strokeStyle = col;

      if (kind === 'snow') {
        if (p.variant > 0.25) {
          drawSnowflake(p.size);
        } else {
          ctx.globalAlpha = p.alpha * 0.35;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha * 0.85;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === 'halloween') {
        ctx.globalAlpha = p.alpha * 0.28;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = p.alpha * 0.85;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'valentine') {
        const s = p.size * 0.82;
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s * 1.25, s * 0.2, -s * 1.15, -s * 0.9, 0, -s * 0.34);
        ctx.bezierCurveTo(s * 1.15, -s * 0.9, s * 1.25, s * 0.2, 0, s);
        ctx.fill();
      } else if (kind === 'autumn') {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
        ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
        ctx.fill();
        ctx.globalAlpha = p.alpha * 0.55;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.78);
        ctx.lineTo(0, s * 0.85);
        ctx.stroke();
      } else if (kind === 'novruz' && p.vy < 0) {
        // Rising golden tonqal 4-point spark
        const s = p.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0);
        ctx.quadraticCurveTo(s * 0.16, s * 0.16, 0, s);
        ctx.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0);
        ctx.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s);
        ctx.fill();
      } else {
        // Larger spring / Novruz soft blossom petal
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.72, -s * 0.5, s * 0.65, s * 0.55, 0, s);
        ctx.bezierCurveTo(-s * 0.65, s * 0.55, -s * 0.72, -s * 0.5, 0, -s);
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const elapsedMs = now - last;
      if (isMobile && elapsedMs < 32) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(elapsedMs / 1000, 0.08);
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += (p.vx + Math.sin(elapsed * 1.1 + p.phase) * 14) * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        if (p.vy > 0 && p.y > height + 28) {
          particles[i] = spawn(false);
        } else if (p.vy < 0 && p.y < -28) {
          particles[i] = spawn(false);
        } else if (p.x < -30) {
          p.x = width + 24;
        } else if (p.x > width + 30) {
          p.x = -24;
        }
        drawParticle(particles[i]);
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (!document.hidden && rafId === 0) {
        last = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [themeId, isLight, contained]);

  if (!themeId) return null;
  const meta = SEASONAL_THEMES[themeId];

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none overflow-hidden ${
          contained ? 'absolute inset-0 z-10' : 'fixed inset-0 z-20'
        }`}
        style={{ contain: 'strict' }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: isLight ? meta.ambientGlowLight : meta.ambientGlowDark,
          }}
        />
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      <SeasonalMenuFrame themeId={themeId} isLight={isLight} contained={contained} />
    </>
  );
}
