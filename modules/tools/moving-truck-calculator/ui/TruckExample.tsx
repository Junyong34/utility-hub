import type { ReactNode } from 'react';
import { MOVING_DATA } from '../domain/data.ts';
import {
  BOX_EXAMPLE,
  EXAMPLE_REFRIGERATOR,
  TRUCK_EXAMPLE,
} from '../domain/truck-example.ts';
import type { SourceRef, VehicleSpec } from '../domain/types.ts';
import { TRUCK_1T, TRUCK_2_5T } from '../domain/vehicles.ts';
import {
  formatDimension,
  formatDimensions,
  formatSize,
  formatVolume,
} from './calculator/format.ts';
import { getCombinationLabel } from './calculator/result-view.ts';

const { vehicles, combinations } = MOVING_DATA;
const { withRefrigerator, withoutRefrigerator } = TRUCK_EXAMPLE;
const ONE_TON = findVehicle(TRUCK_1T);
const TWO_AND_HALF_TON = findVehicle(TRUCK_2_5T);
const REFRIGERATOR_HEIGHT = formatDimension(
  EXAMPLE_REFRIGERATOR.variant.size.heightMm
);
/** 데이터 버전은 `날짜.순번`이다. */
const CALCULATED_ON = MOVING_DATA.version.split('.')[0];

function findVehicle(vehicleId: string): VehicleSpec {
  const vehicle = vehicles.find(({ id }) => id === vehicleId);
  if (!vehicle) throw new Error(`비교 예시의 차량이 없습니다: ${vehicleId}`);
  return vehicle;
}

const HEADER_CELL = 'py-2 pr-3 align-bottom font-semibold last:pr-0';
const BODY_CELL = 'py-3 pr-3 tabular-nums last:pr-0';

function listSources(specs: VehicleSpec[]): SourceRef[] {
  const byUrl = new Map<string, SourceRef>();
  for (const source of specs.flatMap(({ sources }) => sources))
    if (source.url) byUrl.set(source.url, source);
  return [...byUrl.values()];
}

/** 같은 목록에서 냉장고 한 대만 뺐을 때 달라지는 결과. */
export function TruckExample({
  calculatorLink,
}: {
  calculatorLink: ReactNode;
}) {
  return (
    <section
      aria-labelledby="truck-example"
      className="flex flex-col gap-4 leading-relaxed"
    >
      <h2
        id="truck-example"
        tabIndex={-1}
        className="scroll-mt-24 text-xl font-semibold text-pretty outline-none"
      >
        1톤 트럭에 다 실릴까요? 냉장고 한 대로 달라지는 이삿짐 양
      </h2>
      <p>
        3인용 소파와 거실장만 넣었을 때는{' '}
        {getCombinationLabel(withoutRefrigerator.combinationId, combinations)}이
        후보였어요. 여기에 높이 {REFRIGERATOR_HEIGHT} 냉장고를 세워 실으려니 1톤
        탑차의 문이 낮았어요. 짐 부피는{' '}
        {formatVolume(withRefrigerator.volumeMm3)}였지만 계산기는{' '}
        {getCombinationLabel(withRefrigerator.combinationId, combinations)}을
        제안했어요.
      </p>
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">냉장고를 뺐을 때 달라지는 차량</caption>
        <thead>
          <tr className="border-b border-hairline-strong">
            <th scope="col" className={`w-1/2 ${HEADER_CELL}`}>
              담은 짐
            </th>
            <th scope="col" className={HEADER_CELL}>
              짐 부피
            </th>
            <th scope="col" className={HEADER_CELL}>
              트럭 후보
            </th>
          </tr>
        </thead>
        <tbody>
          {[withRefrigerator, withoutRefrigerator].map(example => (
            <tr
              key={example.label}
              className="border-b border-hairline-soft align-top"
            >
              <th scope="row" className="py-3 pr-3 font-normal">
                <span className="font-semibold">{example.label}</span>
                <ul className="mt-1 flex flex-col gap-1 text-muted-foreground">
                  {example.entries.map(({ name, variant }) => (
                    <li key={variant.id}>
                      {name}{' '}
                      <span className="tabular-nums">
                        {formatSize(variant.size)}
                      </span>
                    </li>
                  ))}
                </ul>
              </th>
              <td className={BODY_CELL}>{formatVolume(example.volumeMm3)}</td>
              <td className={`${BODY_CELL} font-semibold`}>
                {getCombinationLabel(example.combinationId, combinations)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-muted-foreground">
        {CALCULATED_ON} 자료로 계산했어요. 잔짐은 ‘아직 모름’, 무게와 쌓기는
        미확인이고 포장 여유는 넣지 않았어요. 문 높이는 1톤{' '}
        {formatDimension(ONE_TON.doorMm.height)}, 2.5톤{' '}
        {formatDimension(TWO_AND_HALF_TON.doorMm.height)}로 가정했어요. 원룸
        이삿짐 전체나 확정된 배차를 뜻하지 않으니 실제 차량과 포장한 크기를
        확인하세요.
      </p>
      {calculatorLink}
    </section>
  );
}

/** 계산에 쓰는 규격을 그대로 읽어 비교한다. */
export function TruckSizeComparison() {
  return (
    <section
      aria-labelledby="truck-sizes"
      className="flex flex-col gap-4 leading-relaxed"
    >
      <h2 id="truck-sizes" className="text-xl font-semibold text-pretty">
        1톤·2.5톤·5톤 이사 트럭 크기는 얼마나 다를까요?
      </h2>
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">계산에 쓰는 트럭 크기</caption>
        <thead>
          <tr className="border-b border-hairline-strong">
            <th scope="col" className={`w-1/4 ${HEADER_CELL}`}>
              트럭
            </th>
            <th scope="col" className={HEADER_CELL}>
              적재함 안쪽
              <span className="block font-normal text-muted-foreground">
                길이 × 폭 × 높이, 평균
              </span>
            </th>
            <th scope="col" className={HEADER_CELL}>
              뒷문
              <span className="block font-normal text-muted-foreground">
                폭 × 높이, 가정
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map(({ id, label, innerMm, doorMm }) => (
            <tr key={id} className="border-b border-hairline-soft align-top">
              <th scope="row" className="py-3 pr-3 font-semibold">
                {label}
              </th>
              <td className={BODY_CELL}>
                {formatDimensions(
                  innerMm.length,
                  innerMm.width,
                  innerMm.height
                )}
              </td>
              <td className={BODY_CELL}>
                {formatDimensions(doorMm.width, doorMm.height)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        <li>
          톤수는 차량 등급이고 짐의 부피는 ㎥로 따로 재요. 부피가 작아도 문을
          지나지 못하는 짐이 있으면 더 큰 차가 필요할 수 있어요.
        </li>
        <li>
          1톤 두 대를 부르면 짐을 나눠 실을 수 있어요. 그래도 두 차의 문 높이가
          모두 {formatDimension(ONE_TON.doorMm.height)}라면 높이{' '}
          {REFRIGERATOR_HEIGHT} 냉장고를 세운 채로 넣을 수 없어요. 계산기가 싣지
          못한 짐은 운송할 수 있는지 업체에 확인하세요.
        </li>
        <li>
          차량 전체 높이는 표에 없어요. 지하 주차장에 들어갈 수 있는지는 업체와
          건물 관리사무소에 물어보세요.
        </li>
      </ul>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-medium">
          트럭 크기 출처와 확인일
        </summary>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
          {listSources(vehicles).map(({ url, title, checkedOn, note }) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                {title}
              </a>{' '}
              · {checkedOn} 확인{note ? ` · ${note}` : ''}
            </li>
          ))}
        </ul>
      </details>
      <h3 className="text-base font-semibold">박스 부피는 얼마나 될까요?</h3>
      <p>
        {formatSize(BOX_EXAMPLE.size)} 박스 {BOX_EXAMPLE.count}개의 부피는{' '}
        {formatVolume(BOX_EXAMPLE.volumeMm3)}예요. 빈틈이 생기고 쌓을 수 있는
        높이도 달라서, 적재함 부피를 박스 부피로 나눈 만큼 실을 수는 없어요.
        박스 수를 ‘아직 모름’으로 두면 계산기가 대신 추정하지 않고 큰 짐만
        계산해요.
      </p>
    </section>
  );
}
