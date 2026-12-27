import {
  mountQrinovaRobot3D,
  createFallbackRobotSvg,
} from '../src/lib/qrinovaRobot3D.ts';
import { attachCornerCompanion } from '../src/lib/qrinovaRobotFlight.ts';
import { detectCalendarSeasonalTheme } from '../src/lib/seasonalThemes.ts';

declare global {
  interface Window {
    QrinovaRobot3D?: {
      mount: typeof mountQrinovaRobot3D;
      createFallbackSvg: typeof createFallbackRobotSvg;
      attachCornerCompanion: typeof attachCornerCompanion;
      getActiveSeasonalTheme: typeof detectCalendarSeasonalTheme;
    };
  }
}

window.QrinovaRobot3D = {
  mount: mountQrinovaRobot3D,
  createFallbackSvg: createFallbackRobotSvg,
  attachCornerCompanion,
  getActiveSeasonalTheme: detectCalendarSeasonalTheme,
};
