'use client';

import { useState } from 'react';
import type { HomeBuyingInput } from '../../public';
import { BasicInfoCard } from '../components/BasicInfoCard';
import { TaxRuleCard } from '../components/TaxRuleCard';
import { PracticalCostCard } from '../components/PracticalCostCard';
import { AdvancedOptionsCard } from '../components/AdvancedOptionsCard';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/collapsible';
import { Button } from '@/shared/ui/button';

interface HomeBuyingInputSectionProps {
  input: HomeBuyingInput;
  onChange: (updates: Partial<HomeBuyingInput>) => void;
  onReset: () => void;
  hasMortgageLimitCalculator?: boolean;
  giftTaxHref?: string;
}

export function HomeBuyingInputSection({
  input,
  onChange,
  onReset,
  hasMortgageLimitCalculator = false,
  giftTaxHref,
}: HomeBuyingInputSectionProps) {
  const [isPracticalOpen, setIsPracticalOpen] = useState(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  return (
    <div className="space-y-5">
      {/* 입력 영역 상단 액션 */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-muted-foreground">조건 입력</p>
        <Button variant="outline" size="sm" onClick={onReset} type="button">
          초기화
        </Button>
      </div>

      {/* 기본 정보 - 항상 표시 */}
      <BasicInfoCard
        input={input}
        onChange={onChange}
        hasMortgageLimitCalculator={hasMortgageLimitCalculator}
        giftTaxHref={giftTaxHref}
      />

      {/* 모바일 빠른 결과 이동 */}
      <div className="lg:hidden">
        <Button
          asChild
          variant="secondary"
          className="w-full justify-center font-semibold"
        >
          <a href="#home-buying-result">계산 결과로 이동</a>
        </Button>
      </div>

      {/* 세금/규제 정보 - 항상 표시 */}
      <TaxRuleCard input={input} onChange={onChange} />

      {/* 실무 비용 - 접을 수 있음 */}
      <Collapsible open={isPracticalOpen} onOpenChange={setIsPracticalOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between bg-card"
            type="button"
          >
            <span className="font-semibold">실무 비용 (선택사항)</span>
            <span className="text-xs font-medium text-muted-foreground">
              {isPracticalOpen ? '접기' : '펼치기'}
            </span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <PracticalCostCard input={input} onChange={onChange} />
        </CollapsibleContent>
      </Collapsible>

      {/* 고급 옵션 - 접을 수 있음 */}
      <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between bg-card"
            type="button"
          >
            <span className="font-semibold">고급 옵션</span>
            <span className="text-xs font-medium text-muted-foreground">
              {isAdvancedOpen ? '접기' : '펼치기'}
            </span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <AdvancedOptionsCard input={input} onChange={onChange} />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
