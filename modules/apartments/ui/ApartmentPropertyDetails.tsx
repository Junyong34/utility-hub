import { Bus, GraduationCap, Receipt, Store, Train } from 'lucide-react';
import { Card } from '@/shared/ui/card';
import { StatusBadge } from '@/shared/ui/status-badge';
import type {
  ApartmentDetail,
  ApartmentFacilityItem,
  ApartmentSectionKey,
} from '../domain/contract.ts';
import { splitFacilityChips } from '../domain/price-summary.ts';
import { ApartmentInfoPopover } from './ApartmentInfoPopover.tsx';
import { DeferredSectionCard } from './DeferredSectionCard.tsx';

interface PropertyDetailsProps {
  complex: ApartmentDetail;
  renderAddress: (label: string, address: string) => React.ReactNode;
  sectionLoads?: Partial<
    Record<ApartmentSectionKey, { loading: boolean; error: string | null }>
  >;
  onLoadSection?: (section: ApartmentSectionKey) => void;
}

const row =
  'grid min-w-0 gap-x-3 gap-y-1 @min-[14rem]/facts:grid-cols-[5rem_minmax(0,1fr)]';
const card =
  '@container/facts gap-3 p-4 text-body-sm break-keep [overflow-wrap:anywhere]';
const disclosure =
  'w-fit cursor-pointer py-1 text-caption font-medium text-foreground underline underline-offset-4 focus-visible:outline-2';

const categories = {
  subway: { label: '지하철', Icon: Train },
  bus: { label: '버스', Icon: Bus },
  school: { label: '학교', Icon: GraduationCap },
  convenience: { label: '생활·편의', Icon: Store },
};

function FacilityRow({ item }: { item: ApartmentFacilityItem }) {
  const { label, Icon } = categories[item.category];
  const names = splitFacilityChips(item.name);
  // 괄호 밖에 노선명 등 추가 정보가 있으면 원문을 보존한다.
  const canSplit =
    names.length > 1 &&
    names.join('') === item.name.replace(/\)\s+(?=[^()]+\()/g, ')').trim();
  const distance = item.distanceLabel;
  const showDistance = ![
    '단지 인근 교육시설 등록',
    '단지 인근 편의시설 등록',
  ].includes(distance);
  const prefix = { registered: '등록', straight: '직선', walk: '도보' }[
    item.distanceType
  ];
  return (
    <div className={row}>
      <dt className="flex items-start gap-1.5 font-medium text-muted-foreground">
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {label}
      </dt>
      <dd className="space-y-0.5">
        <p className="font-medium">
          {(canSplit ? names[0] : item.name).replaceAll('()', '')}
        </p>
        {showDistance && (
          <p className="text-caption text-muted-foreground">
            {!distance.includes(prefix) && prefix + ' · '}
            {distance}
          </p>
        )}
        {canSplit && (
          <details>
            <summary className={disclosure}>
              {label} 전체 보기 ({names.length})
            </summary>
            <ul className="space-y-1 pt-1">
              {names.slice(1).map((name, index) => (
                <li key={index}>{name}</li>
              ))}
            </ul>
          </details>
        )}
        {item.note && (
          <p className="text-caption text-muted-foreground">{item.note}</p>
        )}
      </dd>
    </div>
  );
}

function ManagementFee({ fee }: { fee: ApartmentDetail['managementFee'] }) {
  const units = new Set(
    fee.items.filter(item => item.amountWon !== null).map(item => item.unit)
  );
  return (
    <Card data-testid="detail-management-fee-card" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">관리비 참고</h3>
        <ApartmentInfoPopover triggerLabel="산정 기준" title="관리비 산정 기준">
          <p>{fee.unitLabel}</p>
          {fee.items.map(
            item =>
              item.note && (
                <p key={item.label}>
                  <strong className="block text-foreground">
                    {item.label}
                  </strong>
                  {item.note}
                </p>
              )
          )}
          <p>{fee.note}</p>
        </ApartmentInfoPopover>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground">
        <span className="tabular-nums">
          {fee.referenceMonth
            ? '기준월 ' + fee.referenceMonth
            : '기준월 미확인'}
        </span>
        {fee.status !== 'fresh' && (
          <StatusBadge tone="warning">
            {fee.status === 'partial' ? '일부 항목 누락' : '이전 자료 표시 중'}
          </StatusBadge>
        )}
        <span>{fee.unitLabel.replace(' 참고치 (단지 총액 ÷ 세대수)', '')}</span>
      </div>
      <dl className="space-y-2 rounded-lg bg-surface p-3">
        {fee.items.map(item => (
          <div
            key={item.label}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
          >
            <dt>
              {item.label.replace(/\s*\((?:D[456].*|난방·전기·수도 등)\)$/, '')}
            </dt>
            <dd className="ms-auto text-end font-semibold tabular-nums">
              {item.amountWon === null
                ? '미확인'
                : item.amountWon.toLocaleString('ko-KR') + '원'}
              {units.size > 1 && item.amountWon !== null && ' / ' + item.unit}
            </dd>
          </div>
        ))}
      </dl>
      {!fee.canAutoConvert && (
        <p className="text-caption text-muted-foreground">
          실제 고지액과 달라 자동 환산하지 않아요. 리포트에서 고지서 총액을
          입력하세요.
        </p>
      )}
      {(fee.includedItems.length > 0 || fee.excludedItems.length > 0) && (
        <details>
          <summary className={disclosure}>포함·제외 항목 보기</summary>
          <dl className="mt-2 space-y-3 text-caption">
            {fee.includedItems.length > 0 && (
              <div>
                <dt className="font-semibold">포함</dt>
                <dd className="mt-1 text-muted-foreground">
                  {fee.includedItems.join(', ')}
                </dd>
              </div>
            )}
            {fee.excludedItems.length > 0 && (
              <div>
                <dt className="font-semibold">제외·주의</dt>
                <dd>
                  <ul className="mt-1 list-disc space-y-1 ps-4 text-muted-foreground">
                    {fee.excludedItems.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </details>
      )}
    </Card>
  );
}

export function ApartmentPropertyDetails({
  complex,
  renderAddress,
  sectionLoads,
  onLoadSection,
}: PropertyDetailsProps) {
  const { managementFee: fee, facilities } = complex;
  const noFee = fee.status !== 'deferred' && fee.items.length === 0;
  const facts = [
    ['준공', complex.approvalYear ? `${complex.approvalYear}년` : '미확인'],
    [
      '세대수',
      [
        complex.buildingsCount ? `${complex.buildingsCount}개 동` : null,
        complex.households
          ? complex.households.toLocaleString('ko-KR') + '세대'
          : '미확인',
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    ['난방', complex.heatingType ?? '미확인'],
    [
      '주차',
      complex.parkingInfo ??
        (facilities.status === 'deferred'
          ? '아래 주변시설과 함께 조회'
          : '미확인'),
    ],
  ];
  const addresses = [
    ['도로명', complex.roadAddress],
    ['지번', complex.jibunAddress],
  ];
  return (
    <>
      <Card data-testid="detail-complex-info-card" className={card}>
        <h3 className="text-base font-semibold">단지 정보</h3>
        <dl className="space-y-2 tabular-nums">
          {facts.map(([label, value]) => (
            <div className={row} key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value || '미확인'}</dd>
            </div>
          ))}
          {addresses.map(([label, address]) => (
            <div className={`${row} pt-1.5`} key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">
                {address?.trim() ? renderAddress(label, address) : '미확인'}
              </dd>
            </div>
          ))}
        </dl>
        {noFee && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-surface p-3 text-caption">
            <Receipt aria-hidden="true" className="size-4" />
            <span className="font-semibold">관리비 참고</span>
            <span className="text-muted-foreground">
              관리비 자료 없음 · 리포트에서 고지서 금액 입력
            </span>
          </div>
        )}
      </Card>
      {fee.status === 'deferred' ? (
        <DeferredSectionCard
          testId="detail-management-fee-deferred"
          title="관리비 참고"
          description="최근 공개된 K-apt 관리비"
          actionLabel="관리비 보기"
          loading={sectionLoads?.managementFee?.loading ?? false}
          error={sectionLoads?.managementFee?.error ?? null}
          onLoad={() => onLoadSection?.('managementFee')}
        />
      ) : (
        !noFee && <ManagementFee fee={fee} />
      )}
      {facilities.status === 'deferred' ? (
        <DeferredSectionCard
          testId="detail-facilities-deferred"
          title="주변 교통·생활시설"
          description="지하철·버스·학교·편의시설과 주차 대수"
          actionLabel="주변시설·주차 보기"
          loading={sectionLoads?.facilities?.loading ?? false}
          error={sectionLoads?.facilities?.error ?? null}
          onLoad={() => onLoadSection?.('facilities')}
        />
      ) : (
        <Card data-testid="detail-facilities-card" className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold">주변 교통·생활시설</h3>
            <span className="text-caption text-muted-foreground tabular-nums">
              기준일 {facilities.asOfDate}
            </span>
          </div>
          {facilities.status === 'delayed' && <p>이전 자료 표시 중</p>}
          {facilities.status === 'partial' && <p>일부 항목 누락</p>}
          {facilities.items.length === 0 ? (
            <p className="text-muted-foreground">
              등록된 주변시설 정보가 없습니다.
            </p>
          ) : (
            <dl className="space-y-4">
              {facilities.items.map(item => (
                <FacilityRow key={item.category + item.name} item={item} />
              ))}
            </dl>
          )}
        </Card>
      )}
    </>
  );
}
