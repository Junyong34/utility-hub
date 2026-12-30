import assert from 'node:assert/strict';
import test from 'node:test';

import { ClawSimulation } from '../../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';
import { loadRapier } from '../../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import {
  AIM_SECONDS,
  DEFAULT_GRIP_POWER,
  MACHINES,
  MEDIUM_MACHINE,
} from '../../../modules/tools/claw-machine-game/public.ts';
import { PILES } from '../../../modules/tools/claw-machine-game/client/simulation/piles.ts';
import { playPile } from '../../../scripts/claw-machine/play-pile.mjs';
import { aimAt, playOnce } from '../../../scripts/claw-machine/play.mjs';

const rapier = await loadRapier();
const PLAYS_PER_DOLL = 12;
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const { chute, claw } = MEDIUM_MACHINE;

function createSimulation(t, dolls, aimSeconds) {
  const simulation = new ClawSimulation(rapier, {
    machine: MEDIUM_MACHINE,
    gripPower: DEFAULT_GRIP_POWER,
    dolls,
    aimSeconds,
  });
  t.after(() => simulation.dispose());
  simulation.insertCoin();
  while (simulation.step() === 'STARTING');
  return simulation;
}

function run(simulation, steps) {
  for (let step = 0; step < steps; step += 1) simulation.step();
}

function countCaught(offset) {
  let caught = 0;
  for (const dollId of MEDIUM_MACHINE.dollIds) {
    for (let seed = 1; seed <= PLAYS_PER_DOLL; seed += 1) {
      caught += playOnce(rapier, {
        machine: MEDIUM_MACHINE,
        gripPower: DEFAULT_GRIP_POWER,
        dollId,
        offset,
        seed,
      }).caught;
    }
  }
  return caught;
}

test('중심을 잡은 판이 크게 빗나간 판보다 훨씬 자주 성공한다', () => {
  const centered = countCaught(0);
  const missed = countCaught(0.7);

  assert.ok(
    centered - missed >= MEDIUM_MACHINE.dollIds.length * PLAYS_PER_DOLL * 0.4,
    `중심 ${centered}판, 빗나감 ${missed}판`
  );
});

test('출구 안에 떨어진 인형은 뽑은 것으로 센다', t => {
  const simulation = createSimulation(t, [
    {
      id: 'hedgehog',
      position: { x: chute.x, y: 1.5, z: chute.z },
      rotation: UPRIGHT,
    },
  ]);
  run(simulation, 180);

  assert.deepEqual(simulation.snapshot().caughtThisPlay, [0]);
});

test('출구에 걸쳤어도 무게중심이 밖에 있으면 뽑은 것으로 세지 않는다', t => {
  const rimX = chute.x - chute.size / 2;
  const simulation = createSimulation(t, [
    {
      id: 'trex',
      position: { x: rimX - 1, y: 0.75, z: chute.z },
      // 머리를 출구 쪽으로 눕힌다.
      rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
  ]);
  run(simulation, 300);

  const { x } = simulation.dollCenter(0);
  assert.ok(x < rimX && x > rimX - 0.5, `출구 벽에서 ${x - rimX}`);
  assert.deepEqual(simulation.snapshot().caughtThisPlay, []);
});

test('내려가는 중에 다시 누르면 더 높은 곳에서 오므린다', t => {
  const heightWhenClosing = secondPressAfter => {
    const simulation = createSimulation(t, []);
    let phase = simulation.step({ drop: true });
    for (let step = 0; phase === 'DESCENDING'; step += 1) {
      phase = simulation.step({ drop: step === secondPressAfter });
    }
    assert.equal(phase, 'GRABBING');
    return simulation.snapshot().hub.position.y;
  };

  const stopped = heightWhenClosing(30);
  const full = heightWhenClosing(Infinity);
  assert.ok(stopped > full + 1, `멈춤 ${stopped}, 끝까지 ${full}`);
});

test('내리기를 빠르게 두 번 눌러도 집게는 끝까지 내려간다', t => {
  const heightWhenClosing = secondPressAfter => {
    const simulation = createSimulation(t, []);
    let phase = simulation.step({ drop: true });
    for (let step = 0; phase === 'DESCENDING'; step += 1)
      phase = simulation.step({ drop: step === secondPressAfter });
    return simulation.snapshot().hub.position.y;
  };

  assert.equal(heightWhenClosing(10), heightWhenClosing(Infinity));
});

test('발이 인형 어깨에 얹히면 옆으로 비켜 더 내려가서 오므린다', t => {
  const simulation = createSimulation(t, [
    { id: 'fox', position: { x: 0.9, y: 0, z: 0 }, rotation: UPRIGHT },
  ]);
  run(simulation, 60);
  const isResting = () => simulation.fingerDepth() > 0.04;

  let heightWhenResting = null;
  let phase = simulation.step({ drop: true });
  while (phase === 'DESCENDING') {
    phase = simulation.step();
    if (isResting()) heightWhenResting ??= simulation.snapshot().hub.position.y;
  }

  assert.notEqual(heightWhenResting, null);
  const { y } = simulation.snapshot().hub.position;
  assert.ok(y < heightWhenResting - 0.3, `얹힘 ${heightWhenResting}, 끝 ${y}`);
});

test('인형 위로 내려가면 발이 파고들기 전에 멈춘다', t => {
  for (const id of ['trex', 'brachio', 'tri', 'sheep']) {
    const simulation = createSimulation(t, [
      { id, position: { x: 0.7, y: 0, z: 0 }, rotation: UPRIGHT },
    ]);
    run(simulation, 60);
    let phase = simulation.step({ drop: true });
    let deepest = 0;
    while (phase === 'DESCENDING') {
      phase = simulation.step();
      deepest = Math.max(deepest, simulation.fingerDepth());
    }
    assert.ok(deepest < 0.15, `${id}: ${deepest}`);
  }
});

test('집게에 걸린 인형도 놓을 때 한 번에 떨어지고 집게는 제자리에 있다', () => {
  for (let seed = 1; seed <= 12; seed += 1) {
    const { hubDropRange, restingHeight } = playOnce(rapier, {
      machine: MEDIUM_MACHINE,
      gripPower: DEFAULT_GRIP_POWER,
      dollId: 'trex',
      offset: 0.2,
      seed,
    });
    assert.ok(hubDropRange < 0.01, `${seed}번 판 집게 흔들림 ${hubDropRange}`);
    assert.ok(restingHeight < 1.8, `${seed}번 판 인형 높이 ${restingHeight}`);
  }
});

test('동전을 넣으면 기계가 켜진 뒤부터 20초를 센다', t => {
  const simulation = new ClawSimulation(rapier, {
    machine: MEDIUM_MACHINE,
    gripPower: DEFAULT_GRIP_POWER,
    dolls: [],
    aimSeconds: AIM_SECONDS,
  });
  t.after(() => simulation.dispose());
  simulation.insertCoin();
  simulation.step({ drop: true });
  const starting = simulation.snapshot();
  run(simulation, 61);
  const aiming = simulation.snapshot();

  assert.deepEqual(
    [starting, aiming].map(({ phase, secondsLeft }) => [phase, secondsLeft]),
    [
      ['STARTING', null],
      ['AIMING', 20],
    ]
  );
});

test('한 판이 끝나면 결과에서 멈추고 다음 판을 시작할 수 있다', t => {
  const simulation = createSimulation(t, []);
  simulation.step({ drop: true });
  run(simulation, 1200);
  assert.equal(simulation.snapshot().phase, 'RESULT');

  simulation.nextPlay();
  const { phase, caughtThisPlay, hub } = simulation.snapshot();
  assert.deepEqual(
    { phase, caughtThisPlay },
    {
      phase: 'READY',
      caughtThisPlay: [],
    }
  );
  assert.ok(Math.abs(hub.position.y - claw.travelHeight) < 0.1);
});

test('20초 안에 내리지 않으면 집게가 그 자리에서 저절로 내려간다', t => {
  const simulation = createSimulation(t, [], AIM_SECONDS);
  assert.equal(simulation.snapshot().secondsLeft, 20);

  run(simulation, 60 * 19 + 1);
  const { phase, secondsLeft } = simulation.snapshot();
  assert.deepEqual({ phase, secondsLeft }, { phase: 'AIMING', secondsLeft: 1 });

  run(simulation, 60);
  assert.equal(simulation.snapshot().phase, 'DESCENDING');
});

test('시간 제한이 없는 연습에서는 오래 조준해도 내려가지 않는다', t => {
  const simulation = createSimulation(t, []);
  run(simulation, 60 * 60);

  const { phase, secondsLeft } = simulation.snapshot();
  assert.deepEqual(
    { phase, secondsLeft },
    { phase: 'AIMING', secondsLeft: null }
  );
});

test('저장해 둔 배치는 게임을 시작해도 무너지지 않는다', () => {
  const piles = Object.entries(PILES).flatMap(([id, counts]) =>
    Object.entries(counts).map(([count, layouts]) => ({ id, count, layouts }))
  );
  for (const { id, count, layouts } of piles) {
    layouts.forEach((dolls, layout) => {
      const simulation = new ClawSimulation(rapier, {
        machine: MACHINES[id],
        gripPower: DEFAULT_GRIP_POWER,
        dolls,
      });
      run(simulation, 300);
      const moved = simulation
        .snapshot()
        .dolls.map(({ position }, index) =>
          Math.hypot(
            position.x - dolls[index].position.x,
            position.y - dolls[index].position.y,
            position.z - dolls[index].position.z
          )
        );
      simulation.dispose();
      assert.ok(
        Math.max(...moved) < 0.15,
        `${id} ${count}개 ${layout}: ${moved}`
      );
    });
  }
});

test('흔들리는 집게는 멈추기를 기다렸다 내린 판이 더 자주 성공한다', () => {
  const countPlays = waitSteps => {
    let caught = 0;
    for (let target = 7; target < 12; target += 1) {
      for (let seed = 1; seed <= 8; seed += 1) {
        caught +=
          playPile(rapier, {
            dollCount: 12,
            difficulty: 'hard',
            layout: 0,
            target,
            offset: 0,
            gripPower: DEFAULT_GRIP_POWER,
            waitSteps,
            seed,
          }).caught > 0
            ? 1
            : 0;
      }
    }
    return caught;
  };
  const waited = countPlays(120);
  const rushed = countPlays(0);

  assert.ok(waited > rushed, `기다림 ${waited}판, 바로 ${rushed}판`);
});

/** 막대를 약 0.5초마다 반대로 민다. 처음 반 박자만 짧게 밀어 제자리에서 흔든다. */
function rock(simulation, steps) {
  const HALF_BEAT = 28;
  let farthest = 0;
  for (let step = 0; step < steps; step += 1) {
    const isBack = Math.floor((step + HALF_BEAT / 2) / HALF_BEAT) % 2 === 1;
    simulation.step({ moveX: isBack ? -1 : 1 });
    const { hub } = simulation.snapshot();
    farthest = Math.max(farthest, Math.abs(hub.position.x));
  }
  return farthest;
}

function leanOf(simulation) {
  const { hub, rail } = simulation.snapshot();
  return hub.position.x - rail.x;
}

test('쉬움에서 평소처럼 조준하면 집게가 흔들리지 않는다', t => {
  const simulation = createSimulation(t, []);

  const leans = [];
  for (let step = 0; step < 240; step += 1) {
    simulation.step({ moveX: step < 80 ? 1 : step < 160 ? -1 : 0 });
    leans.push(Math.abs(leanOf(simulation)));
  }

  assert.ok(Math.max(...leans) < 0.01, `가장 크게 ${Math.max(...leans)}`);
});

test('쉬움에서도 막대를 흔들다 내리면 집게가 기운 채 바닥에 닿는다', t => {
  const simulation = createSimulation(t, []);

  rock(simulation, 192);
  let phase = simulation.step({ drop: true });
  while (phase === 'DESCENDING') phase = simulation.step();

  assert.ok(Math.abs(leanOf(simulation)) > 0.7, `기움 ${leanOf(simulation)}`);
});

test('벽 옆에서 흔들어도 집게가 유리를 뚫지 않는다', t => {
  const simulation = createSimulation(t, []);
  aimAt(simulation, { x: claw.reachX, z: 0 });

  const farthest = rock(simulation, 300);

  assert.ok(farthest <= MEDIUM_MACHINE.halfWidth - 0.55, `중심 ${farthest}`);
});

test('출구 턱에 걸린 인형은 집게로 누르면 떨어져 뽑힌다', t => {
  // 떨어뜨리면 몸이 턱을 사이에 끼고 멈추는 자세들이다.
  const hung = [
    {
      doll: {
        id: 'tri',
        position: { x: 2.153, y: 0.971, z: 1.149 },
        rotation: { x: -0.448, y: 0.547, z: -0.475, w: -0.524 },
      },
      aim: { x: 2.05, z: 1.1 },
    },
    {
      doll: {
        id: 'fox',
        position: { x: 1.451, y: 1.477, z: 0.627 },
        rotation: { x: 0.703, y: -0.228, z: 0.502, w: -0.448 },
      },
      aim: { x: 2.05, z: 0.55 },
    },
  ];
  for (const { doll, aim } of hung) {
    const simulation = createSimulation(t, [doll]);
    run(simulation, 300);
    assert.equal(simulation.snapshot().dolls[0].caught, false);

    aimAt(simulation, aim);
    simulation.step({ drop: true });
    run(simulation, 1200);
    assert.deepEqual(simulation.snapshot().caughtThisPlay, [0], doll.id);
  }
});

test('빈 바닥을 잡으면 인형에 닿지 않았다고 알려 준다', t => {
  const simulation = createSimulation(t, []);
  simulation.step({ drop: true });
  run(simulation, 1200);

  assert.equal(simulation.snapshot().missReason, 'missed');
});
