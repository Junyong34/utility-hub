import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createEmptyPlannerState,
  createPlannerExport,
  isPlannerStateEmpty,
  parsePlannerJson,
  parsePlannerState,
  PLANNER_SCHEMA_VERSION,
} from '../public.ts';

function filledState() {
  const state = createEmptyPlannerState();
  state.basics = {
    unitLabel: '101동 1001호',
    moveInDate: '2027-01-23',
    balanceDate: '2027-01-22',
  };
  state.balance.groups.total[0].amount = 600_000_000;
  state.balance.groups.upcoming[0].bank = '신한';
  state.balance.groups.upcoming[0].accountNumber = '110-222-333444';
  state.balance.groups.upcoming[0].accountHolder = '한빛건설';
  state.balance.groups.upcoming[0].depositorName = '101동홍길동';
  state.payments = [
    {
      id: 'p1',
      label: '분양원금',
      bank: '국민',
      accountNumber: '123-45-678901',
      amount: 186_000_000,
      payer: 'loan',
      confirmed: true,
      memo: '',
    },
  ];
  state.events = [
    {
      id: 'e1',
      title: '줄눈 시공',
      category: 'grout',
      startDate: '2027-01-08',
      endDate: '2027-01-08',
      allDay: true,
      startTime: '',
      vendor: '',
      memo: '',
      done: false,
    },
  ];
  state.costs = [
    {
      id: 'c1',
      label: '취득세',
      estimated: 6_600_000,
      actual: 0,
      done: false,
      memo: '',
    },
  ];
  state.checklist = {
    memo: '관리사무소에 연락\n엘리베이터 예약 확인',
    completedIds: ['registry-check'],
    customItems: [],
    hiddenIds: ['mover-quote'],
  };
  return state;
}

test('빈 플래너는 현재 버전과 분양 기본 항목으로 시작한다', () => {
  const state = createEmptyPlannerState();

  assert.equal(state.version, PLANNER_SCHEMA_VERSION);
  assert.equal(state.balance.purchaseType, 'presale');
  assert.deepEqual(
    state.balance.groups.total.map(item => item.label),
    ['분양가', '옵션']
  );
  assert.equal(isPlannerStateEmpty(state), true);
});

test('할 일 메모만 입력해도 기존 데이터가 있는 플래너로 판단한다', () => {
  const state = createEmptyPlannerState();
  state.checklist.memo = '이삿짐 차량 진입로 확인';
  assert.equal(isPlannerStateEmpty(state), false);
});

test('JSON 내보내기 파일을 다시 불러오면 같은 상태로 복원된다', () => {
  const state = filledState();
  const file = createPlannerExport(state, '2026-12-10T00:00:00.000Z');
  const result = parsePlannerJson(JSON.stringify(file));

  assert.deepEqual(result, { ok: true, state });
  assert.equal(isPlannerStateEmpty(state), false);
});

test('저장소에 보관한 상태 객체도 그대로 읽는다', () => {
  const state = filledState();
  assert.deepEqual(parsePlannerState(JSON.parse(JSON.stringify(state))), {
    ok: true,
    state,
  });
});

test('형식이 맞지 않는 파일은 불러오지 않는다', () => {
  assert.deepEqual(parsePlannerJson('not json'), {
    ok: false,
    reason: 'invalid',
  });
  assert.deepEqual(parsePlannerJson('[]'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parsePlannerJson('{"hello":1}'), {
    ok: false,
    reason: 'invalid',
  });
});

test('더 새로운 버전의 파일은 지원하지 않는다고 알린다', () => {
  assert.deepEqual(parsePlannerState({ version: PLANNER_SCHEMA_VERSION + 1 }), {
    ok: false,
    reason: 'unsupported-version',
  });
});

test('잘못된 값은 버리거나 안전한 기본값으로 바꿔 읽는다', () => {
  const result = parsePlannerState({
    version: 1,
    basics: { moveInDate: '2027-13-40', balanceDate: 20270122 },
    payments: [{ amount: -100, payer: 'someone' }],
    events: [
      { title: '날짜 없음' },
      {
        title: '역순',
        startDate: '2027-01-10',
        endDate: '2027-01-01',
        category: 'unknown',
        allDay: false,
        startTime: '25',
      },
    ],
    costs: [{ label: '취득세', estimated: '6600000', actual: Number.NaN }],
    checklist: {
      memo: 123,
      completedIds: ['a', 'a', 3],
      customItems: [{ stageId: 'nope', label: 'x' }],
    },
  });

  assert.equal(result.ok, true);
  const { state } = result;
  assert.deepEqual(state.basics, {
    unitLabel: '',
    moveInDate: '',
    balanceDate: '',
  });
  assert.deepEqual(
    state.payments.map(payment => [payment.amount, payment.payer]),
    [[0, 'loan']]
  );
  assert.deepEqual(
    state.events.map(event => [
      event.title,
      event.startDate,
      event.endDate,
      event.category,
      event.startTime,
    ]),
    [['역순', '2027-01-10', '2027-01-10', 'moving', '']]
  );
  assert.deepEqual(
    state.costs.map(cost => [cost.estimated, cost.actual]),
    [[6_600_000, 0]]
  );
  assert.deepEqual(state.checklist, {
    memo: '',
    completedIds: ['a'],
    customItems: [],
    hiddenIds: [],
  });
});

test('기존 저장 데이터에 없는 계좌 정보와 삭제 항목, 메모는 빈 값으로 채워 읽는다', () => {
  const result = parsePlannerState({
    version: 1,
    balance: {
      purchaseType: 'resale',
      groups: { upcoming: [{ id: 'u1', label: '잔금', amount: 1_000 }] },
    },
    checklist: { completedIds: ['registry-check'], customItems: [] },
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.state.balance.groups.upcoming, [
    {
      id: 'u1',
      label: '잔금',
      amount: 1_000,
      bank: '',
      accountNumber: '',
      accountHolder: '',
      depositorName: '',
    },
  ]);
  assert.deepEqual(result.state.checklist, {
    completedIds: ['registry-check'],
    customItems: [],
    hiddenIds: [],
    memo: '',
  });
});

test('예금주나 입금자명만 입력해도 빈 플래너로 보지 않는다', () => {
  for (const field of ['accountHolder', 'depositorName']) {
    const state = createEmptyPlannerState();
    state.balance.groups.upcoming[0][field] = '홍길동';
    assert.equal(isPlannerStateEmpty(state), false, field);
  }
});

test('계좌번호만 입력하거나 기본 할 일만 삭제해도 빈 플래너로 보지 않는다', () => {
  const withAccount = createEmptyPlannerState();
  withAccount.balance.groups.upcoming[0].accountNumber = '110-222-333444';
  const withHidden = createEmptyPlannerState();
  withHidden.checklist.hiddenIds = ['registry-check'];

  assert.equal(isPlannerStateEmpty(withAccount), false);
  assert.equal(isPlannerStateEmpty(withHidden), false);
});
