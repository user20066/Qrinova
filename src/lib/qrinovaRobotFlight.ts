import type { QrinovaRobotController, RobotAction } from './qrinovaRobot3D';

export interface CompanionBubbleState {
  text: string;
  visible: boolean;
}

export interface CornerCompanionOptions {
  motionEl: HTMLElement;
  getRobot: () => QrinovaRobotController | null;
  getBubbleLines: () => string[];
  onBubbleChange?: (state: CompanionBubbleState) => void;
}

export interface CornerCompanionController {
  setHovered: (hovered: boolean) => void;
  setPaused: (paused: boolean) => void;
  refreshBubbleLocale: () => void;
  dispose: () => void;
}

/**
 * Keeps the animated Qrinova AI companion anchored cleanly in the bottom-right corner
 * while driving immediate lively hops, 360° spins, cute head-tilts, continuous floating,
 * and localized obsidian-and-gold mini speech bubbles without ever stalling on mobile.
 */
export function attachCornerCompanion(
  options: CornerCompanionOptions,
): CornerCompanionController {
  const { motionEl, getRobot, getBubbleLines, onBubbleChange } = options;

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;

  let disposed = false;
  let paused = false;
  let hovered = false;
  let rafId = 0;

  let elapsed = 0;
  let lastTs = performance.now();

  // Lively bottom-right corner trick sequence (hop -> spin360 -> tilt)
  const actionCycle: RobotAction[] = ['hop', 'spin360', 'tilt'];
  let actionCursor = 0;
  let trickCount = 0;
  let nextTrickIn = 2.6;

  let initialGreetDone = false;
  let initialGreetIn = 0.55;

  let bubbleVisible = false;
  let bubbleTimer = 0;
  let bubbleText = '';
  let bubbleCursor = 0;

  function emitBubble(visible: boolean, text = bubbleText) {
    bubbleVisible = visible;
    bubbleText = text;
    onBubbleChange?.({
      text: bubbleText,
      visible: bubbleVisible,
    });
  }

  function showNextBubble(durationSec = 4.0) {
    const lines = getBubbleLines();
    if (!lines || lines.length === 0) return;
    const nextText = lines[bubbleCursor % lines.length];
    bubbleCursor += 1;
    bubbleTimer = durationSec;
    emitBubble(true, nextText);
  }

  const ensureRunning = () => {
    if (!document.hidden && !disposed) {
      lastTs = performance.now();
      if (rafId === 0) {
        rafId = requestAnimationFrame(tick);
      }
    }
  };
  document.addEventListener('visibilitychange', ensureRunning);
  window.addEventListener('pageshow', ensureRunning);
  window.addEventListener('focus', ensureRunning);

  function tick(now: number) {
    rafId = 0;
    if (disposed) return;

    const dt = Math.min(Math.max((now - lastTs) / 1000, 0.001), 0.08);
    lastTs = now;

    if (document.hidden || paused) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    elapsed += dt;

    // Auto-hide mini speech bubble after its display window
    if (bubbleVisible && bubbleTimer > 0) {
      bubbleTimer -= dt;
      if (bubbleTimer <= 0) {
        emitBubble(false);
      }
    }

    // Immediate friendly greeting hop + bubble right after load
    if (!initialGreetDone) {
      initialGreetIn -= dt;
      if (initialGreetIn <= 0) {
        initialGreetDone = true;
        getRobot()?.triggerAction('hop');
        showNextBubble(4.1);
      }
    }

    // Continuous lively levitation on the corner wrapper
    const floatY = hovered ? -2.2 : Math.sin(elapsed * 2.35) * 3.4;
    motionEl.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0)`;

    // Trigger next playful corner trick periodically (never blocked by touch devices)
    if (!hovered && initialGreetDone) {
      nextTrickIn -= dt;
      if (nextTrickIn <= 0) {
        const nextAction = actionCycle[actionCursor % actionCycle.length];
        actionCursor += 1;
        trickCount += 1;
        getRobot()?.triggerAction(nextAction);

        if (trickCount % 2 === 1) {
          showNextBubble(3.9);
        }

        nextTrickIn = 2.9 + Math.random() * 1.1;
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  return {
    setHovered(nextHovered: boolean) {
      hovered = isCoarsePointer ? false : nextHovered;
    },
    setPaused(nextPaused: boolean) {
      paused = nextPaused;
      if (paused && bubbleVisible) {
        emitBubble(false);
      } else if (!paused) {
        ensureRunning();
      }
    },
    refreshBubbleLocale() {
      if (bubbleVisible) {
        const lines = getBubbleLines();
        if (lines && lines.length > 0) {
          const idx = Math.max(0, bubbleCursor - 1) % lines.length;
          emitBubble(true, lines[idx]);
        }
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', ensureRunning);
      window.removeEventListener('pageshow', ensureRunning);
      window.removeEventListener('focus', ensureRunning);
      motionEl.style.transform = '';
    },
  };
}
