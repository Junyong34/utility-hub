import assert from 'node:assert/strict';
import test from 'node:test';

import { placeOf } from '../../../modules/tools/claw-machine-game/client/game/shop-layout.ts';
import { ShopTour } from '../../../modules/tools/claw-machine-game/client/game/shop-tour.ts';

const FRAME_SECONDS = 1 / 60;
const START = 'medium-forest';

function walk(startsOutside = false) {
  const seen = { stop: START, enteredCount: 0 };
  const tour = new ShopTour({
    stop: START,
    startsOutside,
    onStop: stop => {
      seen.stop = stop;
    },
    onEntered: () => {
      seen.enteredCount += 1;
    },
  });
  const wait = seconds => {
    for (let time = 0; time < seconds; time += FRAME_SECONDS)
      tour.frame(FRAME_SECONDS);
  };
  return { tour, seen, wait };
}

test('문이 다 열린 뒤에 가게 안으로 들어오고, 그 전에는 기계를 고를 수 없다', () => {
  const { tour, seen, wait } = walk(true);
  tour.goTo('large', false);
  wait(1.4);
  assert.deepEqual(
    { doorOpen: tour.doorOpen, isInside: tour.isInside, ...seen },
    { doorOpen: 1, isInside: false, stop: START, enteredCount: 0 }
  );

  wait(2);
  tour.skipEntrance();
  assert.deepEqual(
    { isInside: tour.isInside, enteredCount: seen.enteredCount },
    { isInside: true, enteredCount: 1 }
  );
});

test('조금만 끌어도 옆 기계로 넘어가고, 거의 안 끌면 제자리로 돌아온다', () => {
  const { tour, seen, wait } = walk();
  tour.drag(-0.5);
  tour.release();
  assert.equal(seen.stop, START);

  tour.drag(-2);
  tour.release();
  wait(2);
  assert.equal(seen.stop, 'large');
  assert.ok(Math.abs(tour.x - placeOf('large').x) < 0.01);
});

test('끝까지 끌어도 가게 밖으로 나가지 않는다', () => {
  const { tour, seen, wait } = walk();
  tour.drag(-500);
  tour.release();
  wait(3);

  assert.equal(seen.stop, 'coins');
  assert.ok(Math.abs(tour.x - placeOf('coins').x) < 0.01);
});

test('기계 앞으로 다가가는 동안에는 다른 기계로 옮기지 않고 한 번만 연다', () => {
  const { tour, seen, wait } = walk();
  let openedCount = 0;
  const open = () => {
    openedCount += 1;
  };
  tour.approach(false, open);
  tour.approach(false, open);
  tour.goTo('small', false);
  assert.equal(openedCount, 0);

  wait(1);
  assert.deepEqual(
    { openedCount, stop: seen.stop },
    { openedCount: 1, stop: START }
  );
});
