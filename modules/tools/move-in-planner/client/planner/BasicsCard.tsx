'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import type { PlannerState } from '../../public';
import { usePlanner } from './PlannerProvider';

type BasicsField = keyof PlannerState['basics'];

/** 동·호, 잔금 납부일(대출 실행일), 이사 예정일 */
export function BasicsCard({
  fields = ['unitLabel', 'balanceDate', 'moveInDate'],
  title = '기본 일정',
}: {
  fields?: BasicsField[];
  title?: string;
}) {
  const { state, update } = usePlanner();
  const setField = (field: BasicsField, value: string) =>
    update(current => ({
      ...current,
      basics: { ...current.basics, [field]: value },
    }));

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>
          날짜를 넣으면 D-day와 캘린더에 자동으로 표시돼요.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        {fields.includes('unitLabel') ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="planner-unit-label">동·호 (선택)</Label>
            <Input
              id="planner-unit-label"
              placeholder="예: 101동 1001호"
              autoComplete="off"
              maxLength={60}
              value={state.basics.unitLabel}
              onChange={event => setField('unitLabel', event.target.value)}
            />
          </div>
        ) : null}
        {fields.includes('balanceDate') ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="planner-balance-date">
              잔금 납부일 (대출 실행일)
            </Label>
            <Input
              id="planner-balance-date"
              type="date"
              value={state.basics.balanceDate}
              onChange={event => setField('balanceDate', event.target.value)}
            />
          </div>
        ) : null}
        {fields.includes('moveInDate') ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="planner-move-in-date">이사 예정일</Label>
            <Input
              id="planner-move-in-date"
              type="date"
              value={state.basics.moveInDate}
              onChange={event => setField('moveInDate', event.target.value)}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
