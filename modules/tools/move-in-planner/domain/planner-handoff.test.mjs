import test from 'node:test';
import assert from 'node:assert/strict';

import { applyPlannerHandoff, createEmptyPlannerState } from '../public.ts';

function seqId() {
  let index = 0;
  return prefix => {
    index += 1;
    return `${prefix}-${index}`;
  };
}

test('전세보증 신청 기한만 넘어오면 잔금일을 채우지 않고 일정 한 건을 추가한다', () => {
  const handoff = {
    schedule: {
      title: 'HUG 전세보증 신청 기한',
      dueDate: '2027-01-31',
      memo: 'HUG 확인',
    },
    costs: [],
  };
  const base = createEmptyPlannerState();
  const result = applyPlannerHandoff(base, handoff, seqId());
  assert.equal(result.addedSchedule, true);
  assert.equal(result.state.basics.balanceDate, base.basics.balanceDate);
  assert.equal(result.state.events[0].title, 'HUG 전세보증 신청 기한');
  assert.equal(result.state.events[0].startDate, '2027-01-31');
  assert.equal(
    applyPlannerHandoff(result.state, handoff, seqId()).addedSchedule,
    false
  );
});

test('비용계산기 handoff는 취득세 기한 일정과 부대비용을 추가하고 잔금일이 비어 있으면 채운다', () => {
  const base = createEmptyPlannerState();
  const result = applyPlannerHandoff(
    base,
    {
      acquisitionDate: '2026-12-20',
      registrationDate: '2027-01-10',
      acquisitionTaxSchedule: {
        title: '취득세 신고·납부 기한',
        dueDate: '2027-01-10',
        memo: '등기를 미루면 잔금일로부터 60일까지',
      },
      costs: [
        { label: '취득세', amount: 5_000_000, memo: '1주택 기준' },
        { label: '중개보수(복비)', amount: 2_000_000 },
        { label: '등록면허세', amount: 0 },
      ],
    },
    seqId()
  );

  assert.equal(result.addedSchedule, true);
  assert.equal(result.addedCostCount, 2);
  assert.equal(result.updatedCostCount, 0);
  assert.equal(result.state.basics.balanceDate, '2026-12-20');
  assert.deepEqual(result.state.events, [
    {
      id: 'event-1',
      title: '취득세 신고·납부 기한',
      category: 'finance',
      startDate: '2027-01-10',
      endDate: '2027-01-10',
      allDay: true,
      startTime: '',
      vendor: '',
      memo: '등기를 미루면 잔금일로부터 60일까지',
      done: false,
    },
  ]);
  assert.deepEqual(result.state.costs, [
    {
      id: 'cost-2',
      label: '취득세',
      estimated: 5_000_000,
      actual: 0,
      done: false,
      memo: '1주택 기준',
    },
    {
      id: 'cost-3',
      label: '중개보수(복비)',
      estimated: 2_000_000,
      actual: 0,
      done: false,
      memo: '',
    },
  ]);
});

test('동일한 취득세 일정과 비용이 이미 있으면 중복 생성하지 않고 금액 변경 시에만 기존 항목을 갱신한다', () => {
  const base = createEmptyPlannerState();
  const handoff = {
    acquisitionDate: '2026-12-20',
    costs: [{ label: '취득세', amount: 5_000_000, memo: '자동 계산' }],
  };

  const first = applyPlannerHandoff(base, handoff, seqId());
  assert.equal(first.addedSchedule, true);
  assert.equal(first.state.events[0].startDate, '2026-12-20');
  assert.equal(
    first.state.events[0].memo,
    '등기를 미루면 잔금일로부터 60일까지'
  );

  const second = applyPlannerHandoff(first.state, handoff, seqId());
  assert.equal(second.addedSchedule, false);
  assert.equal(second.addedCostCount, 0);
  assert.equal(second.updatedCostCount, 0);
  assert.equal(second.state.events.length, 1);
  assert.equal(second.state.costs.length, 1);

  const updated = applyPlannerHandoff(
    {
      ...first.state,
      costs: first.state.costs.map(cost => ({
        ...cost,
        actual: 4_800_000,
        done: true,
      })),
    },
    {
      acquisitionDate: '2026-12-20',
      costs: [{ label: '취득세', amount: 5_500_000, memo: '세율 수정' }],
    },
    seqId()
  );

  assert.equal(updated.addedSchedule, false);
  assert.equal(updated.updatedCostCount, 1);
  assert.equal(updated.state.costs.length, 1);
  assert.equal(updated.state.costs[0].estimated, 5_500_000);
  assert.equal(updated.state.costs[0].actual, 4_800_000);
  assert.equal(updated.state.costs[0].done, true);
  assert.equal(updated.state.costs[0].memo, '세율 수정');
});

test('acquisitionTaxSchedule 없이 registrationDate 또는 acquisitionDate만 있어도 기본 일정을 만든다', () => {
  const base = createEmptyPlannerState();
  base.basics.balanceDate = '2026-12-01';

  const result = applyPlannerHandoff(
    base,
    {
      acquisitionDate: '2026-12-20',
      registrationDate: '2027-01-05',
      costs: [],
    },
    seqId()
  );

  assert.equal(result.state.basics.balanceDate, '2026-12-01');
  assert.equal(result.addedSchedule, true);
  assert.equal(result.state.events[0].startDate, '2027-01-05');
  assert.equal(
    result.state.events[0].memo,
    '등기를 미루면 잔금일로부터 60일까지'
  );
});
