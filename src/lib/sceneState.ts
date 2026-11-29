export type SceneKey = "hero" | "ritual" | "menu" | "location";

export type ScenePreset = {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  liquid: number;
  windFlow: number;
  bgTop: string;
  bgBottom: string;
  glow: string;
  glowIntensity: number;
};

export type DrinkPalette = {
  primary: string;
  secondary: string;
  foam: string;
  label: string;
};

export type SceneState = ScenePreset & {
  pointerX: number;
  pointerY: number;
  velocity: number;
  dragRotX: number;
  dragRotY: number;
  isDragging: boolean;
  stirEnergy: number;
  iceImpulse: number;
  liquidPrimary: string;
  liquidSecondary: string;
  foamColor: string;
  activeDrink: string;
  activeSection: SceneKey;
  hoverFocus: {
    active: boolean;
    x: number;
    y: number;
    z: number;
  };
};

export const drinkPalettes: Record<string, DrinkPalette> = {
  "matcha-latte": {
    primary: "#6c913a",
    secondary: "#f3ede1",
    foam: "#95b855",
    label: "Matcha Latte",
  },
  "matcha-caramel": {
    primary: "#688b39",
    secondary: "#d9b074",
    foam: "#90b055",
    label: "Matcha Caramel",
  },
  "matcha-oreo": {
    primary: "#64853b",
    secondary: "#dcd6ca",
    foam: "#8ba856",
    label: "Matcha Oreo",
  },
  "matcha-sea-salt": {
    primary: "#749940",
    secondary: "#f5f1e8",
    foam: "#f2efe6",
    label: "Matcha Sea Salt",
  },
  "matcha-strawberry": {
    primary: "#72963e",
    secondary: "#d97b80",
    foam: "#97b65c",
    label: "Matcha Strawberry",
  },
  americano: {
    primary: "#2a170e",
    secondary: "#4e2d1b",
    foam: "#8a5a38",
    label: "Americano",
  },
  "aren-latte": {
    primary: "#6a4126",
    secondary: "#efe5d4",
    foam: "#c79e72",
    label: "Aren Latte",
  },
  "kopi-susu": {
    primary: "#7c5032",
    secondary: "#f1e7d6",
    foam: "#d4b38c",
    label: "Kopi Susu",
  },
};

export const sceneState: SceneState = {
  x: 1.75,
  y: -0.05,
  z: 0,
  scale: 0.86,
  rotX: -0.06,
  rotY: -0.2,
  rotZ: -0.04,
  liquid: 0,
  windFlow: 0.15,
  bgTop: "#1a130e",
  bgBottom: "#0b0806",
  glow: "#8cab64",
  glowIntensity: 0.65,
  pointerX: 0,
  pointerY: 0,
  velocity: 0,
  dragRotX: 0,
  dragRotY: 0,
  isDragging: false,
  stirEnergy: 0.2,
  iceImpulse: 0,
  liquidPrimary: drinkPalettes["matcha-latte"].primary,
  liquidSecondary: drinkPalettes["matcha-latte"].secondary,
  foamColor: drinkPalettes["matcha-latte"].foam,
  activeDrink: "Matcha Latte",
  activeSection: "hero",
  hoverFocus: {
    active: false,
    x: 1.75,
    y: -0.05,
    z: 0,
  },
};

export function setHoverFocus(point: { x: number; y: number; z: number } | null) {
  if (!point) {
    sceneState.hoverFocus.active = false;
    return;
  }
  sceneState.hoverFocus.active = true;
  sceneState.hoverFocus.x = point.x;
  sceneState.hoverFocus.y = point.y;
  sceneState.hoverFocus.z = point.z;
}

export function triggerCupStir(intensity = 1) {
  sceneState.stirEnergy = Math.min(1.8, sceneState.stirEnergy + intensity);
  sceneState.iceImpulse = Math.min(1.5, sceneState.iceImpulse + intensity);
}

export function setDrinkPalette(id: string) {
  const palette = drinkPalettes[id];
  if (!palette) {
    return;
  }

  sceneState.liquidPrimary = palette.primary;
  sceneState.liquidSecondary = palette.secondary;
  sceneState.foamColor = palette.foam;
  sceneState.activeDrink = palette.label;
  triggerCupStir(0.85);
}

export const scenePresets: Record<SceneKey, ScenePreset> = {
  hero: {
    x: 1.75,
    y: -0.05,
    z: 0,
    scale: 0.86,
    rotX: -0.06,
    rotY: -0.2,
    rotZ: -0.04,
    liquid: 0,
    windFlow: 0.15,
    bgTop: "#1a140f",
    bgBottom: "#0b0806",
    glow: "#8cab64",
    glowIntensity: 0.65,
  },
  ritual: {
    x: -1.75,
    y: 0.08,
    z: 0,
    scale: 0.74,
    rotX: 0.08,
    rotY: 0.45,
    rotZ: 0.07,
    liquid: 0.15,
    windFlow: 1.0,
    bgTop: "#13180e",
    bgBottom: "#090b07",
    glow: "#9ab872",
    glowIntensity: 0.55,
  },
  menu: {
    x: 2.35,
    y: -0.1,
    z: 0,
    scale: 0.62,
    rotX: -0.04,
    rotY: -0.35,
    rotZ: 0.06,
    liquid: 0.5,
    windFlow: 0.35,
    bgTop: "#1b120d",
    bgBottom: "#0b0806",
    glow: "#c87d55",
    glowIntensity: 0.45,
  },
  location: {
    x: -2.2,
    y: -0.3,
    z: 0,
    scale: 0.52,
    rotX: 0.04,
    rotY: 0.35,
    rotZ: -0.06,
    liquid: 1,
    windFlow: 0.2,
    bgTop: "#16110e",
    bgBottom: "#0a0806",
    glow: "#8c5c3e",
    glowIntensity: 0.4,
  },
};

export function getScenePreset(key: SceneKey, isMobile: boolean): ScenePreset {
  const preset = scenePresets[key];

  if (!isMobile) {
    return preset;
  }

  const mobile: Record<SceneKey, Partial<ScenePreset>> = {
    hero: { x: 0.72, y: 0.95, scale: 0.46 },
    ritual: { x: 0.9, y: -0.55, scale: 0.4 },
    menu: { x: 1.05, y: 0.65, scale: 0.36 },
    location: { x: -1.15, y: -0.55, scale: 0.36 },
  };

  return { ...preset, ...mobile[key] };
}
