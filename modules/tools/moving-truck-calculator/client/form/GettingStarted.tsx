import { LayoutGrid, Search, Truck } from 'lucide-react';
import { Button } from '@/shared/ui/button';

const steps = [
  '소파나 냉장고처럼 큰 짐부터 골라 보세요.',
  '잔짐은 박스로 담아요. 수량을 모르면 건너뛰세요.',
  '트럭 후보와 더 확인할 조건을 살펴보세요.',
];

export function GettingStarted({
  onSearch,
  onOpenAssets,
}: {
  onSearch: () => void;
  onOpenAssets: () => void;
}) {
  return (
    <section
      aria-labelledby="truck-start-title"
      className="hidden min-h-96 items-center justify-center rounded-xl border border-hairline bg-cream-soft p-6 lg:flex xl:col-span-2"
    >
      <div className="flex flex-col items-start gap-6">
        <div className="flex items-center gap-3">
          <Truck
            aria-hidden="true"
            className="size-8 shrink-0 text-primary-deep dark:text-primary"
          />
          <h2
            id="truck-start-title"
            className="text-heading-4 font-semibold text-balance break-keep"
          >
            몇 톤 트럭을 알아보면 될까요?
          </h2>
        </div>
        <ol className="flex flex-col gap-4">
          {steps.map((step, index) => (
            <li
              key={step}
              className="flex items-center gap-3 text-body-md break-keep"
            >
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-beige-deep bg-canvas text-sm font-semibold tabular-nums"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="lg"
            aria-haspopup="dialog"
            className="bg-primary-deep text-on-primary"
            onClick={onOpenAssets}
          >
            <LayoutGrid aria-hidden="true" />
            그림 보고 고르기
          </Button>
          <Button type="button" size="lg" variant="onCream" onClick={onSearch}>
            <Search aria-hidden="true" />짐 검색하기
          </Button>
        </div>
      </div>
    </section>
  );
}
