import { CameraAngleMode, HudSnapshot, InputDeviceKind } from './types';

export interface DeviceEnv {
  coarsePointerNoHover: boolean;
  hasConnectedGamepad: boolean;
}

export function detectInitialInputDevice(env?: DeviceEnv, device?: 'desktop' | 'tablet' | 'mobile'): InputDeviceKind {
  if (env) {
    if (env.hasConnectedGamepad) return 'gamepad';
    if (env.coarsePointerNoHover) return 'touch';
    return 'keyboard';
  }
  if (typeof window === 'undefined') return 'keyboard';
  let hasConnectedGamepad = false;
  try {
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i]?.connected) {
          hasConnectedGamepad = true;
          break;
        }
      }
    }
  } catch {
    // ignore permission errors in sandboxed iframes
  }
  if (hasConnectedGamepad) return 'gamepad';
  if (device) return device === 'desktop' ? 'keyboard' : 'touch';
  const coarsePointerNoHover =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse) and (hover: none)').matches;
  return coarsePointerNoHover ? 'touch' : 'keyboard';
}

export function getFooterControlsHint(inputDevice: InputDeviceKind): string | null {
  if (inputDevice === 'keyboard') return 'WASD Drive · Space Drift · E Interact · M Map';
  if (inputDevice === 'gamepad') return 'RT/LT Drive · LS Steer · X Drift · Start Pause';
  return null;
}

export function getZonePromptLabel(
  zone: HudSnapshot['zonePrompt'],
  inputDevice: InputDeviceKind,
  snowLoad: number,
  compact = false,
): string {
  const rounded = Math.round(snowLoad);
  const prefix = inputDevice === 'keyboard' ? '[E] ' : inputDevice === 'gamepad' ? '[A] ' : '';
  if (compact) {
    if (zone === 'sell') return `${prefix}SELL ${rounded}m³`;
    if (zone === 'silo') return `${prefix}SILO`;
    if (zone === 'upgrade') return `${prefix}UPGRADES`;
    if (zone === 'rebirth') return `${prefix}REBIRTH`;
    return `${prefix}TRUCKS`;
  }
  if (zone === 'sell') return `${prefix}Sell ${rounded} m³`;
  if (zone === 'silo') return `${prefix}Store ${rounded} m³`;
  if (zone === 'upgrade') return `${prefix}Open Upgrades`;
  if (zone === 'rebirth') return `${prefix}Rebirth Shrine`;
  return `${prefix}Truck Shop`;
}

export function getResponsiveCameraParams(
  mode: CameraAngleMode,
  aspect: number,
  zoomLevel: number,
): { baseFov: number; distScale: number } {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 16 / 9;
  const isPortrait = safeAspect < 1.15;
  const isUltrawide = safeAspect > 2.1;

  let baseFov: number;
  if (mode === 'hood') baseFov = isPortrait ? 70 : isUltrawide ? 58 : 62;
  else if (mode === 'chase') baseFov = isPortrait ? 58 : isUltrawide ? 46 : 50;
  else if (mode === 'drone') baseFov = isPortrait ? 52 : isUltrawide ? 38 : 42;
  else baseFov = isPortrait ? 43 : isUltrawide ? 30 : 33;

  const portraitDist = isPortrait ? 1.24 : safeAspect < 1.35 ? 1.1 : 1.0;
  return {
    baseFov,
    distScale: portraitDist * zoomLevel,
  };
}
