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
