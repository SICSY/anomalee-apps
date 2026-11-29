import * as THREE from "three";

export type DropBodyState = {
  pos: Float32Array;     // x, y, z
  vel: Float32Array;     // vx, vy, vz
  rot: Float32Array;     // rx, ry, rz
  angVel: Float32Array;  // wx, wy, wz
  restitution: Float32Array;
  radius: Float32Array;
  settled: Uint8Array;
};

const FLOOR_Y = -1.24;
const GRAVITY = 10.5;
const GRID_RES = 36;
const GRID_MIN_X = -4.2;
const GRID_MAX_X = 4.2;
const GRID_MIN_Z = -2.8;
const GRID_MAX_Z = 2.6;

export function createDropBodies(maxCount: number, seedStart: number): DropBodyState {
  const pos = new Float32Array(maxCount * 3);
  const vel = new Float32Array(maxCount * 3);
  const rot = new Float32Array(maxCount * 3);
  const angVel = new Float32Array(maxCount * 3);
  const restitution = new Float32Array(maxCount);
  const radius = new Float32Array(maxCount);
  const settled = new Uint8Array(maxCount);

  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < maxCount; i += 1) {
    restitution[i] = 0.28 + rand() * 0.22;
    radius[i] = 0.065 + rand() * 0.035;
  }

  return { pos, vel, rot, angVel, restitution, radius, settled };
}

export function resetDropBodies(
  bodies: DropBodyState,
  activeCount: number,
  gatherX: number,
  seedStart: number,
) {
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < activeCount; i += 1) {
    const i3 = i * 3;
    const angle = rand() * Math.PI * 2;
    const spread = Math.sqrt(rand()) * 2.55;

    // Gather in a cloud above the floor before raining down
    bodies.pos[i3] = gatherX + Math.cos(angle) * spread;
    bodies.pos[i3 + 1] = 2.1 + rand() * 4.2;
    bodies.pos[i3 + 2] = Math.sin(angle) * spread * 0.72 - 0.15;

    // Slight inward gather velocity
    bodies.vel[i3] = -Math.cos(angle) * (0.25 + rand() * 0.45);
    bodies.vel[i3 + 1] = -(0.4 + rand() * 1.2);
    bodies.vel[i3 + 2] = -Math.sin(angle) * (0.2 + rand() * 0.35);

    bodies.rot[i3] = rand() * Math.PI * 2;
    bodies.rot[i3 + 1] = rand() * Math.PI * 2;
    bodies.rot[i3 + 2] = rand() * Math.PI * 2;

    bodies.angVel[i3] = (rand() - 0.5) * 8.0;
    bodies.angVel[i3 + 1] = (rand() - 0.5) * 8.0;
    bodies.angVel[i3 + 2] = (rand() - 0.5) * 8.0;

    bodies.settled[i] = 0;
  }
}

export function stepDropPhysics(
  bodies: DropBodyState,
  activeCount: number,
  dt: number,
  cupPos: THREE.Vector3,
  cupScale: number,
  pileGrid: Float32Array,
  resetGrid: boolean,
) {
  const stepDt = Math.min(dt, 0.033);
  if (resetGrid) {
    pileGrid.fill(0);
  }

  const cupRadius = 0.92 * cupScale;
  const cupTop = cupPos.y + 1.1 * cupScale;
  const cupBottom = cupPos.y - 1.15 * cupScale;

  for (let i = 0; i < activeCount; i += 1) {
    const i3 = i * 3;
    let px = bodies.pos[i3];
    let py = bodies.pos[i3 + 1];
    let pz = bodies.pos[i3 + 2];

    let vx = bodies.vel[i3];
    let vy = bodies.vel[i3 + 1];
    let vz = bodies.vel[i3 + 2];

    // Gravity
    vy -= GRAVITY * stepDt;

    // Air drag
    const airDrag = 1 - 0.18 * stepDt;
    vx *= airDrag;
    vz *= airDrag;

    px += vx * stepDt;
    py += vy * stepDt;
    pz += vz * stepDt;

    // Cup cylinder collision (deflect falling beans/blossoms off the cup)
    if (py < cupTop && py > cupBottom) {
      const dx = px - cupPos.x;
      const dz = pz - cupPos.z;
      const distSq = dx * dx + dz * dz;
      const minDist = cupRadius + bodies.radius[i];
      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        px = cupPos.x + nx * minDist;
        pz = cupPos.z + nz * minDist;

        const vn = vx * nx + vz * nz;
        if (vn < 0) {
          vx -= 1.4 * vn * nx;
          vz -= 1.4 * vn * nz;
        }
      }
    }

    // Lookup floor pile height cell for natural 3D stacking
    const gx = Math.max(
      0,
      Math.min(
        GRID_RES - 1,
        Math.floor(((px - GRID_MIN_X) / (GRID_MAX_X - GRID_MIN_X)) * GRID_RES),
      ),
    );
    const gz = Math.max(
      0,
      Math.min(
        GRID_RES - 1,
        Math.floor(((pz - GRID_MIN_Z) / (GRID_MAX_Z - GRID_MIN_Z)) * GRID_RES),
      ),
    );
    const cellIdx = gz * GRID_RES + gx;
    const localFloor = FLOOR_Y + bodies.radius[i] + Math.min(0.42, pileGrid[cellIdx]);

    if (py <= localFloor) {
      py = localFloor;
      if (Math.abs(vy) > 0.45) {
        vy = -vy * bodies.restitution[i];
        vx *= 0.82;
        vz *= 0.82;
        bodies.angVel[i3] *= 0.72;
        bodies.angVel[i3 + 1] *= 0.72;
        bodies.angVel[i3 + 2] *= 0.72;
      } else {
        vy = 0;
        vx *= 0.84;
        vz *= 0.84;
        bodies.angVel[i3] *= 0.82;
        bodies.angVel[i3 + 1] *= 0.82;
        bodies.angVel[i3 + 2] *= 0.82;
        if (Math.abs(vx) < 0.015 && Math.abs(vz) < 0.015) {
          vx = 0;
          vz = 0;
          bodies.settled[i] = 1;
        }
      }
      // Contribute to pile height in this cell
      pileGrid[cellIdx] += bodies.radius[i] * 0.28;
    }

    bodies.pos[i3] = px;
    bodies.pos[i3 + 1] = py;
    bodies.pos[i3 + 2] = pz;

    bodies.vel[i3] = vx;
    bodies.vel[i3 + 1] = vy;
    bodies.vel[i3 + 2] = vz;

    bodies.rot[i3] += bodies.angVel[i3] * stepDt;
    bodies.rot[i3 + 1] += bodies.angVel[i3 + 1] * stepDt;
    bodies.rot[i3 + 2] += bodies.angVel[i3 + 2] * stepDt;
  }
}
