import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMonthGrid,
  buildTimeline,
  buildWeekDays,
  findOverlapDays,
  findOverlappingEvents,
  summarizeDayCell,
} from '../public.ts';

const event = (id, startDate, endDate = startDate, extra = {}) => ({
  id,
  title: id,
  category: 'construction',
  startDate,
  endDate,
  allDay: true,
  startTime: '',
  vendor: '',
  memo: '',
  done: false,
  ...extra,
});

test('겹침 판정은 여러 날 일정이 걸친 날까지 같은 날로 본다', () => {
  const existing = [
    event('탄성코트', '2027-01-09', '2027-01-10'),
    event('조명', '2027-01-14'),
  ];

  assert.deepEqual(
    findOverlappingEvents(
      { startDate: '2027-01-10', endDate: '2027-01-10' },
      existing
    ).map(item => item.id),
    ['탄성코트']
  );
  assert.deepEqual(
    findOverlappingEvents(
      { startDate: '2027-01-11', endDate: '2027-01-13' },
      existing
    ),
    []
  );
});

test('겹침 판정은 수정 중인 일정 자신은 빼고 본다', () => {
  const existing = [event('조명', '2027-01-14')];
  assert.deepEqual(
    findOverlappingEvents(
      { id: '조명', startDate: '2027-01-14', endDate: '2027-01-14' },
      existing
    ),
    []
  );
});

test('겹치는 날 목록은 두 건 이상 있는 날만 날짜순으로 돌려준다', () => {
  const days = findOverlapDays([
    event('실링팬', '2027-01-14'),
    event('줄눈', '2027-01-08'),
    event('조명', '2027-01-14'),
  ]);

  assert.deepEqual(
    days.map(day => ({ date: day.date, ids: day.events.map(item => item.id) })),
    [{ date: '2027-01-14', ids: ['실링팬', '조명'] }]
  );
});

test('타임라인은 잔금일·이사일을 자동 일정으로 넣고 날짜·시간 순으로 정렬한다', () => {
  const timeline = buildTimeline({
    basics: {
      unitLabel: '',
      moveInDate: '2027-01-23',
      balanceDate: '2027-01-22',
    },
    events: [
      event('입주청소', '2027-01-18', '2027-01-18', {
        allDay: false,
        startTime: '10:00',
      }),
      event('줄눈', '2027-01-08'),
    ],
  });

  assert.deepEqual(
    timeline.map(entry => [entry.startDate, entry.title, entry.source]),
    [
      ['2027-01-08', '줄눈', 'user'],
      ['2027-01-18', '입주청소', 'user'],
      ['2027-01-22', '잔금일 · 대출 실행', 'balance-date'],
      ['2027-01-23', '이사', 'move-in-date'],
    ]
  );
});

test('달력 칸은 일정이 3건 이상이면 2건만 보이고 나머지를 +n으로 줄인다', () => {
  assert.deepEqual(summarizeDayCell(['a', 'b']), {
    visible: ['a', 'b'],
    hiddenCount: 0,
  });
  assert.deepEqual(summarizeDayCell(['a', 'b', 'c', 'd']), {
    visible: ['a', 'b'],
    hiddenCount: 2,
  });
});

test('월간 달력은 일요일에 시작하는 온전한 주로 채운다', () => {
  const weeks = buildMonthGrid('2027-01');

  assert.equal(weeks.length, 6);
  assert.deepEqual(weeks[5][0], {
    date: '2027-01-31',
    dayOfMonth: 31,
    inMonth: true,
  });
  assert.deepEqual(weeks[0][0], {
    date: '2026-12-27',
    dayOfMonth: 27,
    inMonth: false,
  });
  assert.deepEqual(weeks[0][5], {
    date: '2027-01-01',
    dayOfMonth: 1,
    inMonth: true,
  });
  assert.ok(weeks.every(week => week.length === 7));
});

test('주간 보기는 기준일이 속한 일요일~토요일을 돌려준다', () => {
  assert.deepEqual(buildWeekDays('2027-01-14'), [
    '2027-01-10',
    '2027-01-11',
    '2027-01-12',
    '2027-01-13',
    '2027-01-14',
    '2027-01-15',
    '2027-01-16',
  ]);
});

test('입주까지 흐름은 분류를 처음 나온 날짜 순으로 놓고 완료·진행·예정을 구분한다', async () => {
  const { buildCategoryFlow } = await import('../public.ts');
  const flow = buildCategoryFlow(
    [
      event('입주청소', '2027-01-18', '2027-01-18', { category: 'cleaning' }),
      event('줄눈', '2027-01-08', '2027-01-08', {
        category: 'grout',
        done: true,
      }),
      event('붙박이장', '2027-01-13', '2027-01-15', {
        category: 'construction',
      }),
    ],
    '2027-01-14'
  );

  assert.deepEqual(
    flow.map(step => [step.label, step.status]),
    [
      ['줄눈·탄성', 'done'],
      ['시공', 'in-progress'],
      ['청소', 'upcoming'],
    ]
  );
});
