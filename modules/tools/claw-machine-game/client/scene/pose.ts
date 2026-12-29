import { Quaternion, type Object3D } from 'three';

import type { Pose } from '../simulation/claw-simulation.ts';

const targetRotation = new Quaternion();

/** 물리 자세 두 개 사이를 이어 화면 주사율과 상관없이 부드럽게 보인다. */
export function applyPose(
  object: Object3D | null,
  from: Pose,
  to: Pose,
  ratio: number
) {
  if (!object) return;
  object.position.set(from.position.x, from.position.y, from.position.z);
  object.position.lerp(to.position, ratio);
  object.quaternion.copy(from.rotation as Quaternion);
  object.quaternion.slerp(
    targetRotation.copy(to.rotation as Quaternion),
    ratio
  );
}
