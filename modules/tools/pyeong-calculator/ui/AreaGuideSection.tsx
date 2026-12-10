import { StepList } from '@/shared/ui/step-list';

const AREA_GUIDE_STEPS = [
  {
    id: 'exclusive',
    title: '전용면적',
    meta: '계산에 가장 먼저 쓰는 값',
    description:
      '현관 안쪽에서 우리 집만 쓰는 방·거실·주방·욕실 등의 면적입니다. 분양 공고의 주택형(예: 59, 84)은 보통 이 값을 가리킵니다.',
  },
  {
    id: 'supply',
    title: '공급면적',
    meta: "흔히 말하는 '○○평형'",
    description:
      '전용면적에 계단·복도·엘리베이터 홀처럼 같은 동 주민이 함께 쓰는 주거공용면적을 더한 값입니다. 단지마다 공용 부분 크기가 달라서 같은 전용면적이어도 평형 숫자가 다를 수 있습니다.',
  },
  {
    id: 'contract',
    title: '계약면적',
    meta: '공급면적 + 기타공용면적',
    description:
      '공급면적에 관리사무소·주차장·커뮤니티 시설 같은 기타공용면적까지 더한 값입니다. 실제 생활 공간을 가늠할 때는 쓰지 않는 편이 좋습니다.',
  },
  {
    id: 'service',
    title: '서비스면적',
    meta: '면적 합계에 들어가지 않음',
    description:
      '발코니처럼 위 면적에 포함되지 않는 공간입니다. 발코니 확장 여부에 따라 실제로 쓰는 공간은 전용면적보다 넓게 느껴질 수 있습니다.',
  },
];

/** 분양 공고·매물 정보의 면적 표기를 읽는 법 */
export function AreaGuideSection() {
  return (
    <section
      id="area-guide"
      aria-labelledby="area-guide-title"
      className="scroll-mt-24 space-y-4"
    >
      <div>
        <h2 id="area-guide-title" className="text-xl font-bold">
          전용면적·공급면적 읽는 법
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          분양 공고나 매물 정보에는 면적이 여러 가지로 적혀 있어요. 집 크기를
          비교할 때는 전용면적을 기준으로 보세요.
        </p>
      </div>
      <StepList steps={AREA_GUIDE_STEPS} />
      <p className="text-xs text-muted-foreground">
        면적 구분과 표기 방식은 단지·공고마다 다를 수 있으니, 정확한 값은 해당
        분양 공고나 건축물대장에서 확인하세요.
      </p>
    </section>
  );
}
