import { useEffect, useRef } from 'react';
import {
  mountQrinovaRobot3D,
  type QrinovaRobotController,
  type RobotMood,
} from '../lib/qrinovaRobot3D';
import type { ActiveSeasonalThemeId } from '../types/saas';

interface QrinovaRobotHead3DProps {
  size?: number;
  mood?: RobotMood;
  hovered?: boolean;
  interactive?: boolean;
  seasonalTheme?: ActiveSeasonalThemeId | null;
  className?: string;
  onControllerReady?: (controller: QrinovaRobotController | null) => void;
}

export function QrinovaRobotHead3D({
  size = 68,
  mood = 'idle',
  hovered = false,
  interactive = true,
  seasonalTheme,
  className = '',
  onControllerReady,
}: QrinovaRobotHead3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<QrinovaRobotController | null>(null);
  const onReadyRef = useRef(onControllerReady);
  onReadyRef.current = onControllerReady;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = mountQrinovaRobot3D({
      container: el,
      size,
      interactive,
      initialMood: mood,
      seasonalTheme,
    });
    controllerRef.current = ctrl;
    onReadyRef.current?.(ctrl);
    return () => {
      onReadyRef.current?.(null);
      ctrl.dispose();
      controllerRef.current = null;
    };
    // Mount mascot once per container instance or seasonal theme change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive, seasonalTheme]);

  useEffect(() => {
    controllerRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    controllerRef.current?.setHovered(hovered);
  }, [hovered]);

  return (
    <div
      ref={mountRef}
      className={`relative shrink-0 select-none overflow-visible ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
