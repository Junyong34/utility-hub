export interface StickDirection {
  /** 오른쪽이 양수 */
  x: number;
  /** 위쪽이 양수. 화면 안쪽으로 미는 방향이다. */
  y: number;
}

/**
 * 막대를 민 방향을 기계 기준 방향으로 바꾼다. 기계를 어느 쪽에서 보든
 * 집게는 막대를 민 방향으로 화면에서 움직인다.
 * @param viewAngle 카메라가 정면에서 오른쪽으로 돌아간 각도(라디안)
 */
export function toMachineDirection(
  { x, y }: StickDirection,
  viewAngle: number
): { moveX: number; moveZ: number } {
  const cos = Math.cos(viewAngle);
  const sin = Math.sin(viewAngle);
  return { moveX: x * cos - y * sin, moveZ: -x * sin - y * cos };
}
