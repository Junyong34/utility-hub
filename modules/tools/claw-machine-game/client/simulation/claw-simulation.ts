import type RAPIER from '@dimforge/rapier3d-compat';

import { DOLLS, type ColliderShape, type DollId } from '../../domain/dolls.ts';
import {
  toMotorStiffness,
  type ChuteSpec,
  type MachineSpec,
} from '../../domain/machines.ts';
import {
  explainMiss,
  type GrabRecord,
  type MissReason,
} from '../../domain/miss-reason.ts';
import { advancePhase, type PlayPhase } from '../../domain/play-state.ts';
import { Swing, type SwingMode } from './swing.ts';

export type RapierModule = typeof RAPIER;

export interface Vector {
  x: number;
  y: number;
  z: number;
}

export interface Rotation extends Vector {
  w: number;
}

export interface Pose {
  position: Vector;
  rotation: Rotation;
}

export interface DollPlacement extends Pose {
  id: DollId;
  scale?: number;
}

export interface ClawInput {
  /** 화면이 아니라 기계 기준 방향. -1~1 */
  moveX?: number;
  moveZ?: number;
  /** 이번 단계에 집게를 돌릴 칸 수. 한 칸은 15도다. */
  turnSteps?: number;
  /** 내리기 버튼을 이번 단계에 눌렀는지 */
  drop?: boolean;
}

export interface ClawSnapshot {
  phase: PlayPhase;
  hub: Pose;
  /** 집게가 매달린 레일의 위치 */
  rail: { x: number; z: number };
  /** 집게가 열릴 때 쓰는 목표 방향(라디안) */
  yaw: number;
  fingers: Pose[];
  dolls: (Pose & { id: DollId; scale: number; caught: boolean })[];
  /** 이번 판에 출구로 들어온 인형의 번호. 없으면 빈 배열 */
  caughtThisPlay: number[];
  /** 출구 위에서 누르는 동안 턱이 내려가 있는지 */
  isRimDown: boolean;
  /** 결과가 나왔는데 못 뽑았으면 그 이유 */
  missReason: MissReason | null;
  /** 조준할 수 있는 남은 시간(초, 올림). 조준 중이 아니거나 제한이 없으면 null */
  secondsLeft: number | null;
}

export interface ClawSimulationOptions {
  machine: MachineSpec;
  dolls: readonly DollPlacement[];
  gripPower: number;
  /** 케이블이 흔들리는 정도(0~1). 0이면 집게가 레일에 고정된 것처럼 움직인다. */
  sway?: number;
  /** 조준할 수 있는 시간. 없으면 연습처럼 끝없이 조준한다. */
  aimSeconds?: number;
}

export const STEP_SECONDS = 1 / 60;
export const FINGER_HALF_THICKNESS = 0.075;
export const FINGER_HALF_WIDTH = 0.13;
/** 발의 옆모습. 관절에서 끝까지 [바깥쪽, 위쪽] 좌표이며 이 점들을 상자로 잇는다. */
export const FINGER_PROFILE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.42, -0.22],
  [0.68, -0.75],
  [0.56, -1.25],
  [0.2, -1.55],
];

const GRAVITY = -30;
const DOLL_FRICTION = 0.9;
const TURN_STEP = Math.PI / 12;
const TURN_SPEED = Math.PI / 60;
const AIM_SPEED = 0.05;
/** 손을 떼면 0.15초 안에 멈추도록 하는 속도 변화 비율 */
const AIM_RESPONSE = 0.25;
const LIFT_SPEED = 0.03;
const CARRY_SPEED = 0.03;
const OPEN_ANGLE = 0.42;
/** 놓을 때는 더 크게 벌려 목이나 뿔이 발에 걸려 남지 않게 한다. */
const RELEASE_ANGLE = 0.9;
const CLOSED_ANGLE = -0.6;
const OPEN_STIFFNESS = 300;
const MOTOR_DAMPING = 0.12;
const CLOSE_STEPS = 50;
const MIN_HUB_HEIGHT = 1.72;
/** 발이 이보다 깊게 눌리면 하강을 멈추고 인형이나 발이 비켜나기를 기다린다. */
const PRESS_DEPTH = 0.04;
/** 발이 인형에 얹힌 채 비켜나기를 기다리는 시간 */
const MAX_SLIDE_WAIT_STEPS = 100;
/** 한 단계에 옆으로 밀려나는 거리와 내리기 시작한 자리에서 가장 멀리 밀려나는 거리 */
const SLIDE_ASIDE_SPEED = 0.01;
const MAX_SLIDE = 0.8;
/** 출구 위에서는 인형에 닿아도 멈추지 않고 이 높이까지 누르며 내려간다. */
const MIN_PRESS_HEIGHT = 0.9;
const PRESS_SPEED = 0.02;
/** 기다려도 인형이 비켜나지 않으면 그만 누르고 오므린다. */
const MAX_PRESS_WAIT_STEPS = 40;
/** 오므린 발을 막대 하나로 본 크기 */
const FIST_RADIUS = 0.24;
const FIST_LENGTH = 1.6;
/** 막대가 이보다 깊게 눌리면 인형이 비켜날 때까지 기다린다. */
const FIST_DEPTH = 0.1;
/** 발이 다 벌어진 뒤에는 인형을 막지 않는다. 걸린 인형도 한 번에 떨어진다. */
const RELEASE_AFTER_STEPS = 15;
/** 내리기를 누른 뒤 이 시간 안에 또 누른 것은 두 번 눌린 것으로 본다. */
const DOUBLE_PRESS_STEPS = 24;
/** 벌린 뒤 이만큼 지나 움직이는 인형이 없으면 판을 끝낸다. */
const MIN_DROP_STEPS = 45;
const STILL_SPEED = 0.3;
/** 동전을 넣은 뒤 집게가 한 번 오므렸다 펴며 켜지는 시간 */
const START_STEPS = 60;
/** 줄이 매달린 곳은 천장보다 이만큼 아래다. */
export const ROPE_TOP_GAP = 0.5;
/** 흔들리는 집게의 중심은 유리에서 이만큼 안쪽까지만 간다. */
const SWING_MARGIN = 0.6;
/** 무게중심이 이만큼 올라가면 들어 올린 것으로 본다. */
const LIFTED_HEIGHT = 0.6;
const START_ANGLE = -0.1;
const CAUGHT_STEPS = 30;
/** 긴 인형이 출구 위에 가로로 놓여도 무게중심이 안쪽이면 뽑은 것으로 본다. */
const RIM_TOLERANCE = 0.2;
const MAX_DROP_STEPS = 240;

// 유리는 인형만 막는다. 발이 벽에 걸려 관절이 벌어지는 일을 없앤다.
const GROUP = { solid: 1, finger: 2, glass: 4 } as const;
const groups = (member: number, filter: number) => (member << 16) | filter;
const DOLL_GROUPS = groups(GROUP.solid, 0xffff);
const FLOOR_GROUPS = groups(GROUP.solid, 0xffff);
const GLASS_GROUPS = groups(GROUP.glass, GROUP.solid);
const FINGER_GROUPS = groups(GROUP.finger, GROUP.solid);
const RELEASED_GROUPS = groups(GROUP.finger, 0);
const FIST_GROUPS = groups(GROUP.finger, GROUP.solid);

interface Doll {
  id: DollId;
  scale: number;
  body: RAPIER.RigidBody;
  insideSteps: number;
  caught: boolean;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function yawRotation(yaw: number): Rotation {
  return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}

function tiltRotation(tilt: number): Rotation {
  return { x: 0, y: 0, z: Math.sin(tilt / 2), w: Math.cos(tilt / 2) };
}

function readPose(body: RAPIER.RigidBody): Pose {
  const { x, y, z } = body.translation();
  const rotation = body.rotation();
  return {
    position: { x, y, z },
    rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
  };
}

function createDollCollider(
  R: RapierModule,
  shape: ColliderShape,
  scale: number
) {
  const [x, y, z] = shape.at;
  let desc: RAPIER.ColliderDesc;
  if (shape.kind === 'ball') {
    desc = R.ColliderDesc.ball(shape.radius * scale);
  } else if (shape.kind === 'capsule') {
    desc = R.ColliderDesc.capsule(
      (shape.length / 2) * scale,
      shape.radius * scale
    ).setRotation(tiltRotation(shape.tilt));
  } else {
    const [halfX, halfY, halfZ] = shape.half;
    desc = R.ColliderDesc.cuboid(halfX * scale, halfY * scale, halfZ * scale);
  }
  return desc
    .setTranslation(x * scale, y * scale, z * scale)
    .setFriction(DOLL_FRICTION)
    .setRestitution(0)
    .setCollisionGroups(DOLL_GROUPS);
}

/**
 * 뽑기 기계 한 대의 물리. 한 번의 step이 1/60초다.
 * 확률을 쓰지 않으며 인형을 집게에 붙이지도 않는다. 발의 모터 힘과 마찰로만 든다.
 */
export class ClawSimulation {
  private readonly world: RAPIER.World;
  private readonly machine: MachineSpec;
  private readonly R: RapierModule;
  private readonly hub: RAPIER.RigidBody;
  private readonly fingers: RAPIER.RigidBody[] = [];
  private readonly joints: RAPIER.RevoluteImpulseJoint[] = [];
  private readonly dolls: Doll[];
  private readonly chuteSensor: RAPIER.Collider;
  private fist!: RAPIER.Collider;
  private readonly rims: RAPIER.Collider[] = [];
  private isRimDown = false;
  private pressWaitSteps = 0;
  /** 내리기 시작한 자리. 여기서 멀리 밀려나지 않게 한다. */
  private dropPoint = { x: 0, z: 0 };
  private readonly fingerHandles = new Set<number>();
  private phase: PlayPhase = 'READY';
  private phaseSteps = 0;
  private position: Vector;
  private velocity = { x: 0, z: 0 };
  private readonly swing: Swing;
  private grab: GrabRecord = { touches: [], lifted: false };
  private heightsAtGrab: number[] = [];
  private yaw = 0;
  private targetYaw = 0;
  private gripPower: number;
  private readonly aimSteps: number | null;
  private caughtThisPlay: number[] = [];

  constructor(R: RapierModule, options: ClawSimulationOptions) {
    this.R = R;
    this.machine = options.machine;
    this.gripPower = options.gripPower;
    this.aimSteps =
      options.aimSeconds === undefined
        ? null
        : Math.round(options.aimSeconds / STEP_SECONDS);
    this.world = new R.World({ x: 0, y: GRAVITY, z: 0 });
    this.world.timestep = STEP_SECONDS;
    this.world.integrationParameters.numSolverIterations = 8;
    // 발이 인형 속으로 파고드는 판을 줄인다.
    this.world.integrationParameters.numInternalPgsIterations = 4;
    this.position = { x: 0, y: options.machine.claw.travelHeight, z: 0 };
    const { halfWidth, halfDepth, dollScale } = options.machine;
    this.swing = new Swing(
      options.sway ?? 0,
      {
        x: halfWidth - SWING_MARGIN * dollScale,
        z: halfDepth - SWING_MARGIN * dollScale,
      },
      this.position
    );
    this.chuteSensor = this.addCabinet();
    this.dolls = options.dolls.map(placement => this.addDoll(placement));
    this.hub = this.addClaw();
    this.setFingers(OPEN_ANGLE, OPEN_STIFFNESS);
  }

  setGripPower(gripPower: number) {
    this.gripPower = gripPower;
  }

  step(input: ClawInput = {}): PlayPhase {
    if (this.phase === 'AIMING') this.aim(input);
    if (input.drop) this.press();
    if (
      this.phase === 'AIMING' &&
      this.aimSteps !== null &&
      this.phaseSteps >= this.aimSteps
    )
      this.enter(advancePhase(this.phase, 'TIME_OVER'));
    this.phaseSteps += 1;

    if (this.phase === 'STARTING') {
      if (this.phaseSteps === START_STEPS / 2)
        this.setFingers(OPEN_ANGLE, OPEN_STIFFNESS);
      if (this.phaseSteps > START_STEPS)
        this.enter(advancePhase(this.phase, 'STARTED'));
    } else if (this.phase === 'DESCENDING') {
      if (this.isOverChute()) this.pressDown();
      else this.moveDown();
    } else if (this.phase === 'GRABBING') {
      if (this.phaseSteps > CLOSE_STEPS)
        this.enter(advancePhase(this.phase, 'CLOSED'));
    } else if (this.phase === 'ASCENDING') {
      this.position.y = Math.min(
        this.machine.claw.travelHeight,
        this.position.y + LIFT_SPEED
      );
      if (this.position.y >= this.machine.claw.travelHeight)
        this.enter(advancePhase(this.phase, 'REACHED_TOP'));
    } else if (this.phase === 'RETURNING') {
      if (this.moveToChute())
        this.enter(advancePhase(this.phase, 'REACHED_CHUTE'));
    } else if (this.phase === 'DROPPING') {
      if (this.phaseSteps === RELEASE_AFTER_STEPS)
        this.setFingerGroups(RELEASED_GROUPS);
    }

    if (this.isRimDown && this.phase !== 'DESCENDING' && this.isRimClear())
      this.setRimDown(false);

    this.swing.step(
      this.position,
      this.ropeLength(this.machine.claw.travelHeight) / this.ropeLength(),
      this.swingMode()
    );
    this.hub.setNextKinematicTranslation(this.clawPosition());
    this.hub.setNextKinematicRotation(this.clawRotation());
    this.world.step();
    this.checkChute();
    this.recordGrab();

    if (this.phase === 'DROPPING' && this.hasSettled()) {
      this.enter(advancePhase(this.phase, 'SETTLED'));
    }
    return this.phase;
  }

  insertCoin() {
    this.enter(advancePhase(this.phase, 'COIN_INSERTED'));
  }

  /** 결과를 본 뒤 다시 동전을 기다린다. 인형은 그 자리에 남는다. */
  nextPlay() {
    if (this.phase !== 'RESULT') return;
    this.enter(advancePhase(this.phase, 'NEXT_PLAY'));
    this.caughtThisPlay = [];
  }

  snapshot(): ClawSnapshot {
    return {
      phase: this.phase,
      hub: readPose(this.hub),
      rail: { x: this.position.x, z: this.position.z },
      yaw: this.targetYaw,
      fingers: this.fingers.map(readPose),
      dolls: this.dolls.map(({ id, scale, caught, body }) => ({
        id,
        scale,
        caught,
        ...readPose(body),
      })),
      caughtThisPlay: [...this.caughtThisPlay],
      isRimDown: this.isRimDown,
      missReason:
        this.phase === 'RESULT' && this.caughtThisPlay.length === 0
          ? explainMiss(this.grab)
          : null,
      secondsLeft:
        this.phase === 'AIMING' && this.aimSteps !== null
          ? Math.ceil((this.aimSteps - this.phaseSteps) * STEP_SECONDS)
          : null,
    };
  }

  /** 인형의 무게중심. 자동 시험에서 조준점을 정할 때 쓴다. */
  dollCenter(index: number): Vector {
    const { x, y, z } = this.dolls[index].body.worldCom();
    return { x, y, z };
  }

  /** 집게 바로 아래에서 처음 닿는 곳의 높이. 내려갈 자리를 표시할 때 쓴다. */
  landingHeight(): number {
    const { x, y, z } = this.clawPosition();
    const ray = new this.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 });
    const { depth } = this.machine.chute;
    const hit = this.world.castRay(
      ray,
      y + depth,
      true,
      this.R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      this.hub,
      collider => !this.fingerHandles.has(collider.handle)
    );
    return y - (hit?.timeOfImpact ?? y + depth);
  }

  /** 지금 발이 인형 속으로 가장 깊게 들어간 거리 */
  fingerDepth(): number {
    let deepest = 0;
    for (const finger of this.fingers)
      for (let i = 0; i < finger.numColliders(); i += 1)
        deepest = Math.max(deepest, this.depthOf(finger.collider(i)));
    return deepest;
  }

  dispose() {
    this.world.free();
  }

  private enter(phase: PlayPhase) {
    if (phase === this.phase) return;
    this.phase = phase;
    this.phaseSteps = 0;
    this.pressWaitSteps = 0;
    if (phase === 'DESCENDING')
      this.dropPoint = { x: this.position.x, z: this.position.z };
    if (phase === 'STARTING') {
      this.setFingers(START_ANGLE, OPEN_STIFFNESS);
    } else if (phase === 'DESCENDING' && this.isOverChute()) {
      // 오므린 발로 눌러야 턱 바깥쪽을 함께 누르지 않는다.
      this.setFingers(CLOSED_ANGLE, OPEN_STIFFNESS);
      this.setFingerGroups(RELEASED_GROUPS);
      this.fist.setCollisionGroups(FIST_GROUPS);
    } else if (phase === 'GRABBING') {
      this.fist.setCollisionGroups(RELEASED_GROUPS);
      this.setFingerGroups(FINGER_GROUPS);
      this.setFingers(
        CLOSED_ANGLE,
        toMotorStiffness(this.gripPower, this.machine)
      );
    } else if (phase === 'DROPPING') {
      this.setFingers(RELEASE_ANGLE, OPEN_STIFFNESS);
    } else if (phase === 'READY') {
      this.setFingerGroups(FINGER_GROUPS);
      this.setFingers(OPEN_ANGLE, OPEN_STIFFNESS);
    }
  }

  private press() {
    // 버튼을 빠르게 두 번 눌러 집게가 내려가자마자 닫히는 일을 막는다.
    if (this.phase === 'DESCENDING' && this.phaseSteps < DOUBLE_PRESS_STEPS)
      return;
    this.enter(advancePhase(this.phase, 'DROP_PRESSED'));
  }

  private aim({ moveX = 0, moveZ = 0, turnSteps = 0 }: ClawInput) {
    const { halfWidth, halfDepth, claw } = this.machine;
    const length = Math.max(1, Math.hypot(moveX, moveZ));
    const targetX = (moveX / length) * AIM_SPEED;
    const targetZ = (moveZ / length) * AIM_SPEED;
    this.velocity.x += (targetX - this.velocity.x) * AIM_RESPONSE;
    this.velocity.z += (targetZ - this.velocity.z) * AIM_RESPONSE;
    const limitX = halfWidth - claw.aimMargin;
    const limitZ = halfDepth - claw.aimMargin;
    this.position.x = clamp(this.position.x + this.velocity.x, -limitX, limitX);
    this.position.z = clamp(this.position.z + this.velocity.z, -limitZ, limitZ);
    this.targetYaw += turnSteps * TURN_STEP;
    this.yaw += clamp(this.targetYaw - this.yaw, -TURN_SPEED, TURN_SPEED);
  }

  private moveToChute(): boolean {
    const { x, z } = this.machine.chute;
    const deltaX = x - this.position.x;
    const deltaZ = z - this.position.z;
    const distance = Math.hypot(deltaX, deltaZ);
    if (distance <= CARRY_SPEED) {
      this.position.x = x;
      this.position.z = z;
      return true;
    }
    this.position.x += (deltaX / distance) * CARRY_SPEED;
    this.position.z += (deltaZ / distance) * CARRY_SPEED;
    return false;
  }

  /** 줄에 매달린 집게의 위치. 흔들림을 더한다. */
  private clawPosition(): Vector {
    const { x, y, z } = this.position;
    const { offset } = this.swing;
    return { x: x + offset.x, y, z: z + offset.z };
  }

  /** 집게는 줄과 같은 방향으로 기운다. */
  private clawRotation(): Rotation {
    const { offset } = this.swing;
    const rope = Math.hypot(offset.x, this.ropeLength(), offset.z);
    const up = {
      x: -offset.x / rope,
      y: this.ropeLength() / rope,
      z: -offset.z / rope,
    };
    const length = Math.hypot(up.z, up.x, 1 + up.y);
    const tilt = {
      x: up.z / length,
      z: -up.x / length,
      w: (1 + up.y) / length,
    };
    const yaw = yawRotation(this.yaw);
    return {
      x: tilt.x * yaw.w - tilt.z * yaw.y,
      y: tilt.w * yaw.y,
      z: tilt.z * yaw.w + tilt.x * yaw.y,
      w: tilt.w * yaw.w,
    };
  }

  private ropeLength(y = this.position.y): number {
    return this.machine.height - ROPE_TOP_GAP - y;
  }

  private swingMode(): SwingMode {
    if (this.phase === 'DESCENDING')
      return this.isOverChute() ? 'lifting' : 'dropping';
    if (this.phase === 'GRABBING') return 'gripping';
    return this.phase === 'ASCENDING' ? 'lifting' : 'free';
  }

  /** 실패 이유를 말할 수 있게 다 오므렸을 때 닿은 발과 들어 올렸는지를 적어 둔다. */
  private recordGrab() {
    if (this.phase === 'GRABBING') {
      if (this.phaseSteps === 1) {
        this.grab = { touches: [], lifted: false };
        this.heightsAtGrab = this.dolls.map(({ body }) => body.worldCom().y);
      }
      if (this.phaseSteps === CLOSE_STEPS) this.grab.touches = this.touches();
    } else if (this.phase === 'ASCENDING' || this.phase === 'RETURNING') {
      this.grab.lifted ||= this.dolls.some(
        ({ body, caught }, index) =>
          !caught &&
          body.worldCom().y - this.heightsAtGrab[index] >
            LIFTED_HEIGHT * this.machine.dollScale
      );
    }
  }

  /** 인형마다 닿아 있는 발의 수. 닿지 않은 인형은 뺀다. */
  private touches(): number[] {
    return this.dolls
      .map(({ body, caught }) =>
        caught
          ? 0
          : this.fingers.filter(finger => this.isTouching(finger, body)).length
      )
      .filter(count => count > 0);
  }

  private isTouching(finger: RAPIER.RigidBody, doll: RAPIER.RigidBody) {
    let touching = false;
    for (let i = 0; i < finger.numColliders(); i += 1) {
      const collider = finger.collider(i);
      this.world.contactPairsWith(collider, other => {
        if (other.parent()?.handle !== doll.handle) return;
        this.world.contactPair(collider, other, manifold => {
          touching ||= manifold.numContacts() > 0;
        });
      });
    }
    return touching;
  }

  private hasSettled(): boolean {
    if (this.phaseSteps <= MIN_DROP_STEPS) return false;
    if (this.phaseSteps > MAX_DROP_STEPS) return true;
    const hasCaught = this.caughtThisPlay.length > 0;
    return this.dolls.every(({ body, caught, insideSteps }) => {
      if (caught) return true;
      if (insideSteps > 0) return false;
      // 하나를 뽑았으면 출구 위에서 떨어지는 중인 인형만 더 기다린다.
      if (hasCaught && !this.isOverChute(body.worldCom())) return true;
      const { x, y, z } = body.linvel();
      return Math.hypot(x, y, z) < STILL_SPEED;
    });
  }

  /**
   * 발이 인형에 얹히면 바로 멈추지 않는다. 줄에 매달린 집게처럼 옆으로 밀려나며
   * 틈으로 미끄러져 내려간다. 비켜날 곳이 없으면 그 높이에서 오므린다.
   */
  private moveDown() {
    const { dollScale } = this.machine;
    if (this.fingerDepth() > PRESS_DEPTH * dollScale) {
      this.pressWaitSteps += 1;
      this.slideAside();
    } else this.position.y -= LIFT_SPEED;
    if (this.hasTouched() || this.pressWaitSteps > MAX_SLIDE_WAIT_STEPS)
      this.enter(advancePhase(this.phase, 'TOUCHED'));
  }

  /** 발을 떠받치는 인형의 비탈을 따라 집게 전체를 옆으로 조금 옮긴다. */
  private slideAside() {
    let x = 0;
    let z = 0;
    for (const finger of this.fingers)
      for (let i = 0; i < finger.numColliders(); i += 1) {
        const collider = finger.collider(i);
        this.world.contactPairsWith(collider, other => {
          this.world.contactPair(collider, other, (manifold, flipped) => {
            if (manifold.numContacts() === 0) return;
            const side = flipped ? 1 : -1;
            const normal = manifold.normal();
            x += side * normal.x;
            z += side * normal.z;
          });
        });
      }
    const length = Math.hypot(x, z);
    if (length < 0.05) return;
    const { halfWidth, halfDepth, claw, dollScale } = this.machine;
    const step = SLIDE_ASIDE_SPEED * dollScale;
    const limitX = halfWidth - claw.aimMargin;
    const limitZ = halfDepth - claw.aimMargin;
    const reach = MAX_SLIDE * dollScale;
    const next = {
      x: clamp(this.position.x + (x / length) * step, -limitX, limitX),
      z: clamp(this.position.z + (z / length) * step, -limitZ, limitZ),
    };
    if (
      Math.hypot(next.x - this.dropPoint.x, next.z - this.dropPoint.z) > reach
    )
      return;
    this.position.x = next.x;
    this.position.z = next.z;
  }

  /** 몸통 바로 아래에 인형이 닿거나 바닥 높이면 멈춘다. */
  private hasTouched(): boolean {
    const { scale } = this.machine.claw;
    if (this.position.y <= MIN_HUB_HEIGHT * scale) return true;
    const { x, y, z } = this.clawPosition();
    const ray = new this.R.Ray(
      { x, y: y - 0.3 * scale, z },
      { x: 0, y: -1, z: 0 }
    );
    const hit = this.world.castRay(
      ray,
      0.12 * scale,
      true,
      undefined,
      undefined,
      undefined,
      this.hub,
      collider => !this.fingerHandles.has(collider.handle)
    );
    return hit !== null;
  }

  private isOverChute(at: { x: number; z: number } = this.position): boolean {
    const { x, z, size } = this.machine.chute;
    return Math.abs(at.x - x) <= size / 2 && Math.abs(at.z - z) <= size / 2;
  }

  /** 출구 턱에 걸린 인형을 오므린 발로 눌러 떨어뜨린다. */
  private pressDown() {
    const { scale } = this.machine.claw;
    // 턱을 사이에 끼고 걸린 인형은 눌러도 빠지지 않아서, 발이 닿으면 턱을 내린다.
    if (
      !this.isRimDown &&
      this.dolls.some(({ body }) => this.isTouching(this.hub, body))
    )
      this.setRimDown(true);
    const isBlocked =
      this.depthOf(this.fist) > FIST_DEPTH ||
      this.position.y <= MIN_PRESS_HEIGHT * scale;
    if (isBlocked) this.pressWaitSteps += 1;
    else this.position.y -= PRESS_SPEED;
    if (
      this.caughtThisPlay.length > 0 ||
      this.pressWaitSteps > MAX_PRESS_WAIT_STEPS
    )
      this.enter(advancePhase(this.phase, 'TOUCHED'));
  }

  private setRimDown(isDown: boolean) {
    this.isRimDown = isDown;
    for (const rim of this.rims)
      rim.setCollisionGroups(isDown ? RELEASED_GROUPS : GLASS_GROUPS);
  }

  /** 턱 자리에 인형이 없을 때만 다시 올린다. */
  private isRimClear(): boolean {
    return this.rims.every(rim => {
      let isClear = true;
      this.world.intersectionsWithShape(
        rim.translation(),
        rim.rotation(),
        rim.shape,
        () => (isClear = false),
        this.R.QueryFilterFlags.ONLY_DYNAMIC,
        GLASS_GROUPS
      );
      return isClear;
    });
  }

  private depthOf(collider: RAPIER.Collider): number {
    let deepest = 0;
    this.world.contactPairsWith(collider, other => {
      deepest = Math.max(deepest, this.depthBetween(collider, other));
    });
    return deepest;
  }

  private depthBetween(a: RAPIER.Collider, b: RAPIER.Collider): number {
    let deepest = 0;
    this.world.contactPair(a, b, manifold => {
      for (let k = 0; k < manifold.numContacts(); k += 1)
        deepest = Math.max(deepest, -manifold.contactDist(k));
    });
    return deepest;
  }

  private checkChute() {
    const { chute } = this.machine;
    this.dolls.forEach((doll, index) => {
      if (doll.caught) return;
      doll.insideSteps = this.isInChute(doll, chute) ? doll.insideSteps + 1 : 0;
      if (doll.insideSteps < CAUGHT_STEPS) return;
      doll.caught = true;
      this.caughtThisPlay.push(index);
      // 뽑은 인형이 출구에 쌓여 다음 인형을 막지 않게 치운다.
      doll.body.setEnabled(false);
    });
  }

  /** 센서는 살짝 닿아도 반응하므로 무게중심이 출구 안에 있는지도 본다. */
  private isInChute(doll: Doll, chute: ChuteSpec): boolean {
    const center = doll.body.worldCom();
    if (
      center.y > chute.rimHeight + RIM_TOLERANCE * this.machine.dollScale ||
      Math.abs(center.x - chute.x) > chute.size / 2 ||
      Math.abs(center.z - chute.z) > chute.size / 2
    ) {
      return false;
    }
    for (let i = 0; i < doll.body.numColliders(); i += 1) {
      if (
        this.world.intersectionPair(this.chuteSensor, doll.body.collider(i))
      ) {
        return true;
      }
    }
    return false;
  }

  private setFingerGroups(collisionGroups: number) {
    for (const finger of this.fingers) {
      for (let i = 0; i < finger.numColliders(); i += 1)
        finger.collider(i).setCollisionGroups(collisionGroups);
    }
  }

  private setFingers(angle: number, stiffness: number) {
    for (const joint of this.joints) {
      joint.configureMotorPosition(angle, stiffness, stiffness * MOTOR_DAMPING);
    }
  }

  private addFixedBox(
    half: [number, number, number],
    at: [number, number, number],
    collisionGroups: number
  ) {
    return this.world.createCollider(
      this.R.ColliderDesc.cuboid(...half)
        .setTranslation(...at)
        // 유리는 미끄러워서 기댄 인형이 벽에 붙어 있지 않다.
        .setFriction(collisionGroups === GLASS_GROUPS ? 0 : 0.8)
        .setFrictionCombineRule(
          collisionGroups === GLASS_GROUPS
            ? this.R.CoefficientCombineRule.Min
            : this.R.CoefficientCombineRule.Average
        )
        .setRestitution(0)
        .setCollisionGroups(collisionGroups)
    );
  }

  /** 바닥, 유리, 출구를 만들고 출구 센서를 돌려준다. */
  private addCabinet(): RAPIER.Collider {
    const { halfWidth, halfDepth, height, chute } = this.machine;
    const half = chute.size / 2;
    const left = chute.x - half;
    const back = chute.z - half;
    for (const slab of floorSlabs(this.machine)) {
      this.addFixedBox(slab.half, slab.at, FLOOR_GROUPS);
    }

    const wall = 0.5;
    const wallHeight = height / 2 + chute.depth;
    const wallY = height / 2 - chute.depth;
    for (const side of [-1, 1]) {
      this.addFixedBox(
        [wall, wallHeight, halfDepth + wall],
        [side * (halfWidth + wall), wallY, 0],
        GLASS_GROUPS
      );
      this.addFixedBox(
        [halfWidth + wall, wallHeight, wall],
        [0, wallY, side * (halfDepth + wall)],
        GLASS_GROUPS
      );
    }

    const rim = 0.04;
    const rimHalf = chute.rimHeight / 2;
    this.rims.push(
      this.addFixedBox(
        [rim, rimHalf, half],
        [left - rim, rimHalf, chute.z],
        GLASS_GROUPS
      ),
      this.addFixedBox(
        [half, rimHalf, rim],
        [chute.x, rimHalf, back - rim],
        GLASS_GROUPS
      )
    );
    this.addFixedBox(
      [half + wall, 0.5, half + wall],
      [chute.x, -chute.depth - 0.5, chute.z],
      FLOOR_GROUPS
    );

    const sensorHalf = (chute.depth + chute.rimHeight) / 2;
    return this.world.createCollider(
      this.R.ColliderDesc.cuboid(half, sensorHalf, half)
        .setTranslation(chute.x, sensorHalf - chute.depth, chute.z)
        .setSensor(true)
        .setCollisionGroups(GLASS_GROUPS)
    );
  }

  private addDoll({ id, position, rotation }: DollPlacement): Doll {
    const scale = this.machine.dollScale;
    const body = this.world.createRigidBody(
      this.R.RigidBodyDesc.dynamic()
        .setTranslation(position.x, position.y, position.z)
        .setRotation(rotation)
        .setAngularDamping(1.5)
        .setLinearDamping(0.2)
    );
    const colliders = DOLLS[id].colliders.map(shape =>
      this.world.createCollider(
        createDollCollider(this.R, shape, scale).setDensity(1),
        body
      )
    );
    body.recomputeMassPropertiesFromColliders();
    const density = (DOLLS[id].mass * scale ** 3) / body.mass();
    for (const collider of colliders) collider.setDensity(density);
    body.recomputeMassPropertiesFromColliders();
    return { id, scale, body, insideSteps: 0, caught: false };
  }

  private addClaw(): RAPIER.RigidBody {
    const { fingerCount, scale } = this.machine.claw;
    const hub = this.world.createRigidBody(
      this.R.RigidBodyDesc.kinematicPositionBased().setTranslation(
        this.position.x,
        this.position.y,
        this.position.z
      )
    );
    this.fist = this.world.createCollider(
      this.R.ColliderDesc.capsule(
        (FIST_LENGTH / 2 - FIST_RADIUS) * scale,
        FIST_RADIUS * scale
      )
        .setTranslation(0, (-FIST_LENGTH / 2) * scale, 0)
        .setFriction(0.2)
        .setCollisionGroups(RELEASED_GROUPS),
      hub
    );
    for (let index = 0; index < fingerCount; index += 1) {
      const angle = (index * 2 * Math.PI) / fingerCount;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const anchor = {
        x: cos * 0.3 * scale,
        y: -0.05 * scale,
        z: sin * 0.3 * scale,
      };
      const finger = this.world.createRigidBody(
        this.R.RigidBodyDesc.dynamic()
          .setTranslation(
            this.position.x + anchor.x,
            this.position.y + anchor.y,
            this.position.z + anchor.z
          )
          // 몸통과 같은 방향에서 시작하고, 발마다의 방향은 충돌 모양에 넣는다.
          .setCanSleep(false)
      );
      this.addFingerColliders(finger, angle, scale);
      const joint = this.world.createImpulseJoint(
        this.R.JointData.revolute(
          anchor,
          { x: 0, y: 0, z: 0 },
          { x: -sin, y: 0, z: cos }
        ),
        hub,
        finger,
        true
      );
      this.fingers.push(finger);
      this.joints.push(joint as RAPIER.RevoluteImpulseJoint);
    }
    return hub;
  }

  private addFingerColliders(
    finger: RAPIER.RigidBody,
    angle: number,
    scale: number
  ) {
    for (const segment of fingerSegments(angle, scale)) {
      const collider = this.world.createCollider(
        this.R.ColliderDesc.cuboid(...segment.half)
          .setTranslation(
            segment.position.x,
            segment.position.y,
            segment.position.z
          )
          .setRotation(segment.rotation)
          .setMass(0.08 * scale ** 2)
          .setFriction(DOLL_FRICTION)
          .setRestitution(0)
          .setCollisionGroups(FINGER_GROUPS),
        finger
      );
      this.fingerHandles.add(collider.handle);
    }
  }
}

export interface BoxSpec {
  half: [number, number, number];
  at: [number, number, number];
}

/**
 * 출구를 뺀 나머지 바닥. 출구 깊이만큼 두꺼워서 출구의 옆면이 된다.
 * 화면과 물리가 같은 모양을 쓴다.
 */
export function floorSlabs({
  halfWidth,
  halfDepth,
  chute,
}: Pick<MachineSpec, 'halfWidth' | 'halfDepth' | 'chute'>): BoxSpec[] {
  const half = chute.size / 2;
  const left = chute.x - half;
  const right = chute.x + half;
  const back = chute.z - half;
  const front = chute.z + half;
  const areas = [
    [-halfWidth, left, -halfDepth, halfDepth],
    [right, halfWidth, -halfDepth, halfDepth],
    [left, right, -halfDepth, back],
    [left, right, front, halfDepth],
  ];
  return areas
    .filter(([x0, x1, z0, z1]) => x1 - x0 >= 0.01 && z1 - z0 >= 0.01)
    .map(([x0, x1, z0, z1]) => ({
      half: [(x1 - x0) / 2, chute.depth / 2, (z1 - z0) / 2],
      at: [(x0 + x1) / 2, -chute.depth / 2, (z0 + z1) / 2],
    }));
}

/** 발 하나를 이루는 상자들. 화면과 물리가 같은 모양을 쓴다. */
export function fingerSegments(angle: number, scale: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const yaw = yawRotation(-angle);
  return FINGER_PROFILE.slice(1).map(([endOut, endUp], index) => {
    const [startOut, startUp] = FINGER_PROFILE[index];
    const length = Math.hypot(endOut - startOut, endUp - startUp);
    const lean = Math.atan2(endOut - startOut, startUp - endUp) / 2;
    const out = ((startOut + endOut) / 2) * scale;
    return {
      half: [
        FINGER_HALF_THICKNESS * scale,
        (length / 2 + 0.03) * scale,
        FINGER_HALF_WIDTH * scale,
      ] as [number, number, number],
      position: {
        x: out * cos,
        y: ((startUp + endUp) / 2) * scale,
        z: out * sin,
      },
      rotation: {
        x: yaw.y * Math.sin(lean),
        y: yaw.y * Math.cos(lean),
        z: yaw.w * Math.sin(lean),
        w: yaw.w * Math.cos(lean),
      },
    };
  });
}
