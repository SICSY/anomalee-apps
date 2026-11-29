import * as THREE from "three";

const _toPoint = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _pushDir = new THREE.Vector3();

/**
 * Updates a per-instance 3D repulsion offset buffer so instances scatter away
 * from the active mouse ray and spring back smoothly when the pointer leaves.
 */
export function updatePointerRepulsion(
  index: number,
  point: THREE.Vector3,
  offsetBuffer: Float32Array,
  rayOrigin: THREE.Vector3,
  rayDir: THREE.Vector3,
  hasPointer: boolean,
  delta: number,
  radius = 1.3,
  maxPush = 0.95,
): number {
  const base = index * 3;
  let tx = 0;
  let ty = 0;
  let tz = 0;

  if (hasPointer) {
    _toPoint.subVectors(point, rayOrigin);
    const proj = _toPoint.dot(rayDir);
    if (proj > 0) {
      _closest.copy(rayOrigin).addScaledVector(rayDir, proj);
      _pushDir.subVectors(point, _closest);
      const dist = _pushDir.length();

      if (dist < radius) {
        const falloff = 1 - dist / radius;
        const force = falloff * falloff * maxPush;
        if (dist > 0.0001) {
          _pushDir.divideScalar(dist);
        } else {
          _pushDir.set(0, 1, 0);
        }
        tx = _pushDir.x * force;
        ty = _pushDir.y * force;
        tz = _pushDir.z * force * 0.65;
      }
    }
  }

  const isPushed = tx !== 0 || ty !== 0 || tz !== 0;
  const smooth = 1 - Math.exp(-delta * (isPushed ? 11.0 : 3.2));

  const ox = offsetBuffer[base] + (tx - offsetBuffer[base]) * smooth;
  const oy = offsetBuffer[base + 1] + (ty - offsetBuffer[base + 1]) * smooth;
  const oz = offsetBuffer[base + 2] + (tz - offsetBuffer[base + 2]) * smooth;

  offsetBuffer[base] = ox;
  offsetBuffer[base + 1] = oy;
  offsetBuffer[base + 2] = oz;

  point.x += ox;
  point.y += oy;
  point.z += oz;

  return Math.hypot(ox, oy, oz);
}
