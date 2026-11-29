"use no memo";

import { wrapEffect } from "@react-three/postprocessing";
import { BlendFunction, Effect } from "postprocessing";
import * as THREE from "three";

const spiralZoomFragmentShader = /* glsl */ `
  uniform vec2 uCenter;
  uniform float uZoomStrength;
  uniform float uSpiralStrength;
  uniform float uColorSplit;
  uniform float uClearRadius;

  vec2 rotate2d(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  vec2 spiralSampleUv(vec2 baseDelta, float t, float zoomAmt, float spinAmt, float aspect) {
    vec2 p = baseDelta;
    p.x *= aspect;
    p = rotate2d(p, t * spinAmt);
    p *= (1.0 - t * zoomAmt);
    p.x /= aspect;
    return clamp(uCenter + p, vec2(0.001), vec2(0.999));
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    float aspect = resolution.x / max(resolution.y, 1.0);
    vec2 delta = uv - uCenter;
    vec2 aspectDelta = vec2(delta.x * aspect, delta.y);
    float dist = length(aspectDelta);

    // Keep the cup center sharp; ramp up spiral + zoom + RGB split toward the edges
    float edgeMask = smoothstep(uClearRadius, 0.88, dist);
    if (edgeMask < 0.002 || (uZoomStrength < 0.001 && uSpiralStrength < 0.001)) {
      outputColor = inputColor;
      return;
    }

    float zoomAmt = uZoomStrength * edgeMask;
    float spinAmt = uSpiralStrength * edgeMask;
    float split = uColorSplit * edgeMask;

    const int SAMPLES = 14;
    vec3 accum = vec3(0.0);
    float totalWeight = 0.0;

    for (int i = 0; i < SAMPLES; i++) {
      float norm = float(i) / float(SAMPLES - 1); // 0..1
      float t = norm - 0.35; // Slight forward-biased radial smear
      float w = 1.0 - abs(norm - 0.5) * 0.75;

      // Photoshop-style RGB channel dispersion along the spiral-zoom arc
      vec2 uvR = spiralSampleUv(delta, t + split * 0.14, zoomAmt, spinAmt, aspect);
      vec2 uvG = spiralSampleUv(delta, t, zoomAmt, spinAmt, aspect);
      vec2 uvB = spiralSampleUv(delta, t - split * 0.14, zoomAmt, spinAmt, aspect);

      float r = texture2D(inputBuffer, uvR).r;
      float g = texture2D(inputBuffer, uvG).g;
      float b = texture2D(inputBuffer, uvB).b;

      accum += vec3(r, g, b) * w;
      totalWeight += w;
    }

    vec3 blurred = accum / max(totalWeight, 0.0001);

    // Subtle prismatic halation on bright highlights in the blur zone
    float lum = dot(blurred, vec3(0.299, 0.587, 0.114));
    float highlight = smoothstep(0.45, 0.95, lum) * edgeMask * uColorSplit;
    blurred += vec3(0.18, 0.08, -0.05) * highlight * 0.35;

    vec3 finalColor = mix(inputColor.rgb, blurred, clamp(edgeMask * 1.15, 0.0, 1.0));
    outputColor = vec4(finalColor, inputColor.a);
  }
`;

export type SpiralZoomOptions = {
  blendFunction?: BlendFunction;
  center?: THREE.Vector2;
  zoomStrength?: number;
  spiralStrength?: number;
  colorSplit?: number;
  clearRadius?: number;
};

export class SpiralZoomEffectImpl extends Effect {
  constructor({
    blendFunction = BlendFunction.NORMAL,
    center = new THREE.Vector2(0.5, 0.5),
    zoomStrength = 0.14,
    spiralStrength = 0.16,
    colorSplit = 0.35,
    clearRadius = 0.2,
  }: SpiralZoomOptions = {}) {
    super("SpiralZoomEffect", spiralZoomFragmentShader, {
      blendFunction,
      uniforms: new Map<string, THREE.Uniform>([
        ["uCenter", new THREE.Uniform(center.clone())],
        ["uZoomStrength", new THREE.Uniform(zoomStrength)],
        ["uSpiralStrength", new THREE.Uniform(spiralStrength)],
        ["uColorSplit", new THREE.Uniform(colorSplit)],
        ["uClearRadius", new THREE.Uniform(clearRadius)],
      ]),
    });
  }

  get center(): THREE.Vector2 {
    return this.uniforms.get("uCenter")!.value as THREE.Vector2;
  }

  set center(value: THREE.Vector2) {
    (this.uniforms.get("uCenter")!.value as THREE.Vector2).copy(value);
  }

  get zoomStrength(): number {
    return this.uniforms.get("uZoomStrength")!.value as number;
  }

  set zoomStrength(value: number) {
    this.uniforms.get("uZoomStrength")!.value = value;
  }

  get spiralStrength(): number {
    return this.uniforms.get("uSpiralStrength")!.value as number;
  }

  set spiralStrength(value: number) {
    this.uniforms.get("uSpiralStrength")!.value = value;
  }

  get colorSplit(): number {
    return this.uniforms.get("uColorSplit")!.value as number;
  }

  set colorSplit(value: number) {
    this.uniforms.get("uColorSplit")!.value = value;
  }

  get clearRadius(): number {
    return this.uniforms.get("uClearRadius")!.value as number;
  }

  set clearRadius(value: number) {
    this.uniforms.get("uClearRadius")!.value = value;
  }
}

export const SpiralZoom = wrapEffect(SpiralZoomEffectImpl);
