import assert from 'node:assert/strict';
import test from 'node:test';

import { ClawSession } from '../../../modules/tools/claw-machine-game/client/game/claw-session.ts';
import { loadRapier } from '../../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import { withMachine } from '../../../modules/tools/claw-machine-game/public.ts';

const rapier = await loadRapier();
const FRAME_SECONDS = 1 / 60;

function createSession(t) {
  const session = new ClawSession(rapier, () => {});
  t.after(() => session.dispose());
  return session;
}

function watch(session, seconds) {
  for (let time = 0; time < seconds; time += FRAME_SECONDS)
    session.frame(FRAME_SECONDS);
}

test('동전을 여러 개 넣으면 다 들어간 뒤에 기계가 켜진다', t => {
  const session = createSession(t);

  session.insertCoins(3, false);
  watch(session, 1.2);
  assert.equal(session.current.phase, 'READY');

  watch(session, 0.8);
  assert.equal(session.current.phase, 'STARTING');
});

test('기계를 바꾸면 그 기계의 인형 크기와 수로 다시 놓인다', t => {
  const session = createSession(t);

  session.restock(withMachine(session.settings, 'large'));

  const { dolls } = session.current;
  assert.deepEqual(
    { name: session.machine.name, count: dolls.length, scale: dolls[0].scale },
    { name: '대왕뽑기', count: 6, scale: 1.4 }
  );
});

/**
 * 화면만 보는 사람처럼 막대로 인형 위에 집게를 옮기고 내린다.
 * 놓치면 다음 판에 다른 인형과 다른 각도를 고른다. 결과가 나오거나 stopWhen이 참이면 멈춘다.
 */
function playOnDoll(session, attempt = 0, stopWhen = () => false) {
  session.insertCoins(1, true);
  let hasTurned = false;
  while (session.current.phase !== 'RESULT' && !stopWhen()) {
    const { phase, hub, dolls } = session.current;
    if (phase === 'AIMING') {
      if (!hasTurned) session.turn(attempt % 8);
      hasTurned = true;
      const left = dolls.filter(({ caught }) => !caught);
      const { x, z } = left[attempt % left.length].position;
      const push = { x: x - hub.position.x, y: hub.position.z - z };
      session.setStick(push);
      if (Math.hypot(push.x, push.y) < 0.15) session.drop();
    }
    session.frame(FRAME_SECONDS);
  }
}

test('마지막 인형까지 뽑으면 빈 기계로 기다리고, 다른 기계를 놓으면 바로 이어진다', t => {
  const updates = [];
  const session = new ClawSession(rapier, update => updates.push(update));
  t.after(() => session.dispose());
  session.restock({ ...withMachine(session.settings, 'large'), dollCount: 4 });

  for (let play = 0; play < 40; play += 1) {
    playOnDoll(session, play);
    session.nextPlay();
    if (updates.at(-1).remaining === 0) break;
  }
  const { phase, remaining } = updates.at(-1);
  assert.deepEqual({ phase, remaining }, { phase: 'READY', remaining: 0 });

  session.restock(withMachine(session.settings, 'medium'));
  session.insertCoins(1, true);
  watch(session, 0.2);
  assert.deepEqual(
    { phase: updates.at(-1).phase, remaining: updates.at(-1).remaining },
    { phase: 'STARTING', remaining: 18 }
  );
});

test('문에서 인형을 다 꺼낸 뒤에 한 번만 알리고 앞모습으로 돌아간다', t => {
  const session = createSession(t);
  let takenCount = 0;
  session.showView('door', false);
  watch(session, 2);
  assert.ok(session.doorFocus > 0.95, `문에 다가감 ${session.doorFocus}`);

  const countTaken = () => {
    takenCount += 1;
  };
  session.takeOut(false, countTaken);
  session.takeOut(false, countTaken);
  watch(session, 0.5);
  assert.equal(takenCount, 0);

  watch(session, 3);
  assert.equal(takenCount, 1);
  assert.ok(session.doorFocus < 0.05, `기계로 돌아옴 ${session.doorFocus}`);
});

test('움직임을 줄인 사람은 기다리지 않고 바로 꺼낸다', t => {
  const session = createSession(t);
  let isTaken = false;

  session.takeOut(true, () => {
    isTaken = true;
  });
  watch(session, 0.1);

  assert.ok(isTaken);
});

test('가게에 다녀오면 뽑은 인형은 빠지고 남은 인형은 두고 간 자리에 있다', t => {
  const session = createSession(t);
  session.restock({ ...withMachine(session.settings, 'large'), dollCount: 4 });
  for (let play = 0; play < 10; play += 1) {
    playOnDoll(session, play);
    session.nextPlay();
    if (session.remainingDolls < 4) break;
  }
  const left = session.leaveDolls();
  assert.ok(left.length < 4);

  const returned = new ClawSession(
    rapier,
    () => {},
    undefined,
    session.settings,
    left
  );
  t.after(() => returned.dispose());

  assert.deepEqual(
    returned.current.dolls.map(({ id, position }) => [
      id,
      position.x.toFixed(2),
      position.z.toFixed(2),
    ]),
    left.map(({ id, position }) => [
      id,
      position.x.toFixed(2),
      position.z.toFixed(2),
    ])
  );
});

test('집게가 움직일 때 떠나면 인형은 그 판을 시작하기 전 자리로 돌아간다', t => {
  const session = createSession(t);
  session.restock({ ...withMachine(session.settings, 'large'), dollCount: 4 });
  let before = session.leaveDolls();
  const isLifted = () =>
    session.current.phase !== 'RESULT' &&
    session.current.dolls.some(
      ({ position }, index) => position.y > before[index].position.y + 1
    );

  for (let play = 0; play < 20; play += 1) {
    before = session.leaveDolls();
    playOnDoll(session, play, isLifted);
    if (isLifted()) break;
    session.nextPlay();
  }
  assert.ok(isLifted());

  assert.deepEqual(session.leaveDolls(), before);
});
