import { useSyncExternalStore } from "react";

export type SceneTuning = {
  /** Desktop counts */
  beanCount: number;
  blossomCount: number;
  /** Mobile counts (applied when viewport width < 768 px) */
  beanCountMobile: number;
  blossomCountMobile: number;
  powderCount: number;
  windSpeed: number;
  spotIntensity: number;
  ambientIntensity: number;
  dofBokeh: number;
  dofFocusDistance: number;
  dofFocalLength: number;
  bloomIntensity: number;
  chromaticOffset: number;
  spiralZoom: number;
  spiralSpin: number;
  spiralColorSplit: number;
};
export const defaultTuning: SceneTuning = {
  beanCount: 440,
  blossomCount: 580,
  beanCountMobile: 120,
  blossomCountMobile: 160,
  powderCount: 300,
  windSpeed: 0.95,
  spotIntensity: 160,
  ambientIntensity: 0.1,
  dofBokeh: 2.2,
  dofFocusDistance: 8.5,
  dofFocalLength: 1.9,
  bloomIntensity: 1.5,
  chromaticOffset: 0.005,
  spiralZoom: 0.02,
  spiralSpin: 0.02,
  spiralColorSplit: 1,
};
let currentTuning: SceneTuning = { ...defaultTuning };
const listeners = new Set<() => void>();

export function getTuning(): SceneTuning {
  return currentTuning;
}

export function setTuning(patch: Partial<SceneTuning>) {
  currentTuning = { ...currentTuning, ...patch };
  listeners.forEach((fn) => fn());
}

export function resetTuning() {
  currentTuning = { ...defaultTuning };
  listeners.forEach((fn) => fn());
}

export function useSceneTuning(): SceneTuning {
  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    () => currentTuning,
    () => defaultTuning,
  );
}
