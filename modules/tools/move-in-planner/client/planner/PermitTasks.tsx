'use client';

import Link from 'next/link';
import { useState } from 'react';
import { getPermitReferenceDate } from '@/shared/domain/land-permit-date';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { addPermitTodos, applyPlannerHandoff } from '../../public';
import { createItemId } from './ids';
import { usePlanner } from './PlannerProvider';

const TITLE = '토지거래허가 후 취득 일정 확인';
const MEMO =
  '허가 후 4개월이 되는 참고일입니다. 허가증에 적힌 취득·입주 조건과 실제 기한을 관할청에 확인하세요.';

export function PermitTasks() {
  const { state, update } = usePlanner();
  const [permitDate, setPermitDate] = useState('');
  const dueDate = getPermitReferenceDate(permitDate);
  const added = state.events.some(
    event => event.startDate === dueDate && event.title === TITLE
  );
  const missing =
    addPermitTodos(state.checklist).customItems.length -
    state.checklist.customItems.length;
  return (
    <details className="mt-3 rounded-lg bg-surface px-3 text-sm">
      <summary className="cursor-pointer py-3 font-medium">
        토지거래허가 확인하기
      </summary>
      <div className="space-y-3 pb-3">
        <p className="text-muted-foreground">
          매수할 집의 허가 대상 여부, 허가 신청, 임차인 퇴거일과 실거주 기한을
          확인하세요.{' '}
          <Link
            className="underline underline-offset-4"
            href="/blog/investment/land-transaction-permit-guide"
          >
            지역별 지정 기간과 유예 요건
          </Link>
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!missing}
          onClick={() =>
            update(current => ({
              ...current,
              checklist: addPermitTodos(current.checklist),
            }))
          }
        >
          {missing ? `할 일 ${missing}개 추가` : '할 일 추가됨'}
        </Button>
        <div className="space-y-2 border-t border-hairline-soft pt-3">
          <Label htmlFor="planner-permit-date">토지거래허가일</Label>
          <Input
            id="planner-permit-date"
            type="date"
            value={permitDate}
            onChange={event => setPermitDate(event.target.value)}
            className="min-w-0 bg-canvas"
          />
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {dueDate
              ? `허가 후 4개월이 되는 날은 ${dueDate}입니다. 실제 취득·입주 기한은 관할청에 확인하세요.`
              : '허가일을 입력하면 4개월이 되는 날을 참고 일정으로 추가할 수 있어요.'}
          </p>
          {dueDate && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={added}
              onClick={() =>
                update(
                  current =>
                    applyPlannerHandoff(
                      current,
                      {
                        costs: [],
                        schedule: { title: TITLE, dueDate, memo: MEMO },
                      },
                      createItemId
                    ).state
                )
              }
            >
              {added ? '일정에 추가됨' : '참고 일정 추가'}
            </Button>
          )}
        </div>
      </div>
    </details>
  );
}
