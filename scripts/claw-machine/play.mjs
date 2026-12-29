import { ClawSimulation } from '../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';

const SETTLE_STEPS = 150;
const MAX_STEPS = 2400;

/** 같은 seed면 같은 순서를 내는 난수. 시험을 되풀이할 수 있게 한다. */
export function createRandom(seed) {
  let state = (seed * 7919 + 1) % 2147483647;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function randomRotation(random) {
  const parts = [random(), random(), random(), random()].map(v => v - 0.5);
  const length = Math.hypot(...parts);
  const [x, y, z, w] = parts.map(v => v / length);
  return { x, y, z, w };
}

/** 막대를 움직이는 사람처럼 조작 입력만으로 목표 위에 집게를 놓는다. */
export function aimAt(simulation, target) {
  for (let step = 0; step < 400; step += 1) {
    const { hub } = simulation.snapshot();
    const deltaX = target.x - hub.position.x;
    const deltaZ = target.z - hub.position.z;
    if (step > 40 && Math.hypot(deltaX, deltaZ) < 0.02) break;
    simulation.step({ moveX: deltaX * 4, moveZ: deltaZ * 4 });
  }
  for (let step = 0; step < 15; step += 1) simulation.step();
}

/**
 * 인형 하나를 아무 방향으로 떨어뜨리고 중심에서 offset만큼 벗어나 한 판 한다.
 */
export function playOnce(rapier, { machine, dollId, offset, gripPower, seed }) {
  const random = createRandom(seed);
  const simulation = new ClawSimulation(rapier, {
    machine,
    gripPower,
    dolls: [
      {
        id: dollId,
        position: { x: -0.8, y: 1.6, z: -0.2 },
        rotation: randomRotation(random),
      },
    ],
  });
  simulation.insertCoin();
  try {
    for (let step = 0; step < SETTLE_STEPS; step += 1) simulation.step();
    const center = simulation.dollCenter(0);
    const direction = random() * Math.PI * 2;
    simulation.step({ turnSteps: Math.floor(random() * 8) });
    aimAt(simulation, {
      x: center.x + Math.cos(direction) * offset,
      z: center.z + Math.sin(direction) * offset,
    });

    let deepest = 0;
    let lifted = false;
    const deepestByPhase = {};
    const dropHeights = [];
    let phase = simulation.step({ drop: true });
    for (let step = 0; step < MAX_STEPS && phase !== 'RESULT'; step += 1) {
      phase = simulation.step();
      const depth = simulation.fingerDepth();
      deepest = Math.max(deepest, depth);
      deepestByPhase[phase] = Math.max(deepestByPhase[phase] ?? 0, depth);
      if (phase === 'DROPPING')
        dropHeights.push(simulation.snapshot().hub.position.y);
      if (phase === 'RETURNING') {
        lifted ||= simulation.dollCenter(0).y > 1.8;
      }
    }
    const { dolls, caughtThisPlay } = simulation.snapshot();
    const { x, y, z } = dolls[0].position;
    const caught = caughtThisPlay.length > 0;
    const escaped =
      ![x, y, z].every(Number.isFinite) ||
      Math.abs(x) > machine.halfWidth + 0.5 ||
      Math.abs(z) > machine.halfDepth + 0.5 ||
      y < -machine.chute.depth - 1;
    const hubDropRange =
      dropHeights.length > 1
        ? Math.max(...dropHeights.slice(1)) - Math.min(...dropHeights.slice(1))
        : 0;
    for (let step = 0; step < 120; step += 1) simulation.step();
    const restingHeight = simulation.dollCenter(0).y;
    return {
      hubDropRange,
      restingHeight,
      caught,
      lifted,
      deepest,
      deepestByPhase,
      escaped,
      phase,
    };
  } finally {
    simulation.dispose();
  }
}
