import { useState } from 'react';
import { resolveLandPermit } from '@/modules/housing-region/public';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  evaluateLandPermitSchedule,
  type LandPermitCheckInput,
} from '../domain/land-permit-schedule.ts';

interface LandPermitCheckProps {
  regionCode: string;
  contractDate: string;
  today: string;
  balanceDate: string;
  moveInDate: string;
  onEditSchedule: () => void;
}

const INITIAL_CHECK: LandPermitCheckInput = {
  permitStatus: 'unchecked',
  permitDate: '',
  hasTenant: 'unchecked',
  leaseEndDate: '',
  deferralStatus: 'unchecked',
};

const PERMIT_STATUS_LABELS = {
  unchecked: '대상 여부 확인 전',
  pending: '허가 준비·신청 중',
  granted: '허가받음',
  'not-required': '관할청에서 허가 대상 아님을 확인함',
} satisfies Record<LandPermitCheckInput['permitStatus'], string>;

const TENANT_STATUS_LABELS = {
  unchecked: '확인 전',
  yes: '있음',
  no: '없음',
} satisfies Record<LandPermitCheckInput['hasTenant'], string>;

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-input bg-canvas px-2 text-xs';

export function LandPermitCheck({
  regionCode,
  contractDate,
  today,
  balanceDate,
  moveInDate,
  onEditSchedule,
}: LandPermitCheckProps) {
  const [check, setCheck] = useState(INITIAL_CHECK);
  const [expanded, setExpanded] = useState(false);
  const date = contractDate || today;
  const permit = date ? resolveLandPermit(regionCode, date) : null;
  const showPermitInputs =
    permit?.status === 'designated' || permit?.status === 'review';
  const hasTenant = check.hasTenant === 'yes';
  const isPermitGranted = check.permitStatus === 'granted';
  const permitNotRequired = check.permitStatus === 'not-required';
  const {
    referenceDate,
    balanceBeforePermit,
    balanceAfterReference,
    leaseEndsAfterMoveIn,
    moveInAfterBalance,
  } = evaluateLandPermitSchedule({ ...check, balanceDate, moveInDate });

  return (
    <li
      role="group"
      aria-labelledby="report-land-permit-heading"
      className="space-y-2 rounded-lg border border-hairline-soft bg-canvas p-3 text-muted-foreground"
    >
      <h3
        id="report-land-permit-heading"
        className="font-semibold text-foreground"
      >
        토지거래허가와 입주 일정
      </h3>
      {date && (
        <p>
          {contractDate ? '계약일' : '오늘(한국 기준)'} {date}
        </p>
      )}
      {permit && <p>{permit.message}</p>}
      <p>
        <a
          href="https://www.eum.go.kr/"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-primary-deep underline underline-offset-2"
        >
          토지이음
        </a>
        과 관할 시·군·구에서 최신 공고, 주택 유형, 용도지역과 대지지분을
        확인하세요.
      </p>

      {showPermitInputs && (
        <>
          <p>
            직접 거주할 목적으로 허가받았다면 허가 후 4개월 이내에 취득하고,
            취득 즉시 입주해 2년간 실거주하는 것이 원칙이에요. 자금 조건을
            충족해도 허가 여부는 별도로 확인해야 해요.{' '}
            <a
              href="/blog/investment/land-transaction-permit-guide"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-2 print:hidden"
            >
              실거주 유예 요건 보기
            </a>
          </p>
          {!expanded && (
            <p className="print:hidden">
              허가 진행 상태 · {PERMIT_STATUS_LABELS[check.permitStatus]}
            </p>
          )}
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="xs"
              aria-expanded={expanded}
              aria-controls="report-land-permit-details"
              onClick={() => setExpanded(previous => !previous)}
            >
              허가·임차인 확인 입력
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onEditSchedule}
            >
              계약·잔금·입주 일정 입력
            </Button>
          </div>
          <div
            id="report-land-permit-details"
            hidden={!expanded}
            className="space-y-3 print:hidden"
          >
            <div className="space-y-1">
              <Label htmlFor="report-permit-status">허가 진행 상태</Label>
              <select
                id="report-permit-status"
                className={SELECT_CLASS}
                value={check.permitStatus}
                onChange={event =>
                  setCheck(previous => ({
                    ...previous,
                    permitStatus: event.target
                      .value as LandPermitCheckInput['permitStatus'],
                    permitDate: '',
                    deferralStatus: 'unchecked',
                  }))
                }
              >
                {Object.entries(PERMIT_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            {isPermitGranted && (
              <div className="space-y-1">
                <Label htmlFor="report-permit-date">허가일</Label>
                <Input
                  id="report-permit-date"
                  type="date"
                  value={check.permitDate}
                  onChange={event =>
                    setCheck({
                      ...check,
                      permitDate: event.target.value,
                      deferralStatus: 'unchecked',
                    })
                  }
                />
              </div>
            )}
            {!permitNotRequired && (
              <div className="space-y-1">
                <Label htmlFor="report-permit-tenant">기존 임차인</Label>
                <select
                  id="report-permit-tenant"
                  className={SELECT_CLASS}
                  value={check.hasTenant}
                  onChange={event =>
                    setCheck(previous => ({
                      ...previous,
                      hasTenant: event.target
                        .value as LandPermitCheckInput['hasTenant'],
                      leaseEndDate: '',
                      deferralStatus: 'unchecked',
                    }))
                  }
                >
                  {Object.entries(TENANT_STATUS_LABELS).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}
            {!permitNotRequired && hasTenant && (
              <>
                <div className="space-y-1">
                  <Label htmlFor="report-permit-lease-end">임대차 만료일</Label>
                  <Input
                    id="report-permit-lease-end"
                    type="date"
                    value={check.leaseEndDate}
                    onChange={event =>
                      setCheck({
                        ...check,
                        leaseEndDate: event.target.value,
                        deferralStatus: 'unchecked',
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="report-permit-deferral">
                    실거주 유예 확인
                  </Label>
                  <select
                    id="report-permit-deferral"
                    className={SELECT_CLASS}
                    value={check.deferralStatus}
                    onChange={event =>
                      setCheck({
                        ...check,
                        deferralStatus: event.target
                          .value as LandPermitCheckInput['deferralStatus'],
                      })
                    }
                  >
                    <option value="unchecked">미확인</option>
                    <option value="confirmed">관할청에 확인함</option>
                  </select>
                </div>
              </>
            )}
          </div>
          <ul className="hidden space-y-1 print:block">
            <li>허가 진행 상태 · {PERMIT_STATUS_LABELS[check.permitStatus]}</li>
            {isPermitGranted && check.permitDate && (
              <li>허가일 {check.permitDate}</li>
            )}
            {balanceDate && <li>잔금일 {balanceDate}</li>}
            {moveInDate && <li>입주 예정일 {moveInDate}</li>}
            {!permitNotRequired && (
              <li>기존 임차인 {TENANT_STATUS_LABELS[check.hasTenant]}</li>
            )}
            {!permitNotRequired && hasTenant && check.leaseEndDate && (
              <li>임대차 만료일 {check.leaseEndDate}</li>
            )}
          </ul>
          {!permitNotRequired && (
            <ul className="space-y-1">
              {referenceDate && (
                <li>
                  취득 참고 기한 {referenceDate} · 실제 기한은 허가 조건과
                  관할청 안내를 확인하세요.
                </li>
              )}
              {balanceAfterReference && (
                <li>
                  잔금일이 취득 참고 기한보다 늦어요. 취득 일정을 확인하세요.
                </li>
              )}
              {balanceBeforePermit && (
                <li>
                  잔금일이 허가일보다 앞서요. 허가 전에 대금을 모두 냈다면
                  취득세 신고·납부 기한의 예외가 적용되는지 관할 시·군·구
                  세무부서에 확인하세요.
                </li>
              )}
              {moveInAfterBalance && (
                <li>
                  잔금일보다 늦게 입주할 예정이에요. 실제 취득일과 입주 조건을
                  확인하세요.
                </li>
              )}
              {leaseEndsAfterMoveIn && (
                <li>
                  임대차 만료일이 입주 예정일보다 늦어요. 실제 퇴거일과 입주
                  가능일을 확인하세요.
                </li>
              )}
              {hasTenant && (
                <li>
                  {check.deferralStatus === 'confirmed'
                    ? '관할청에서 유예 적용 여부 확인함. 안내받은 취득·입주 조건을 따르세요.'
                    : '관할청에 유예 요건을 확인하세요. 무주택 유지 기간, 임대차 기준일·갱신, 신청 기한과 취득 시점을 확인할 수 있어요.'}
                </li>
              )}
            </ul>
          )}
        </>
      )}
    </li>
  );
}
