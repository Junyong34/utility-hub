'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { LoanCalculatorSection } from './LoanCalculatorSection.tsx';
import { PrepaymentFeeSection } from './PrepaymentFeeSection.tsx';

type LoanTabValue = 'loan-calculator' | 'prepayment-fee';

export function LoanCalculatorPageClient() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<LoanTabValue>('loan-calculator');

  useEffect(() => {
    if (searchParams.get('tab') !== 'prepayment-fee') return;
    const frame = window.requestAnimationFrame(() => {
      setActiveTab('prepayment-fee');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [searchParams]);

  return (
    <Tabs
      value={activeTab}
      onValueChange={value =>
        setActiveTab(
          value === 'prepayment-fee' ? 'prepayment-fee' : 'loan-calculator'
        )
      }
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="loan-calculator">대출 계산기</TabsTrigger>
        <TabsTrigger value="prepayment-fee">중도상환 수수료</TabsTrigger>
      </TabsList>

      <TabsContent value="loan-calculator" className="space-y-6">
        <LoanCalculatorSection />
      </TabsContent>

      <TabsContent value="prepayment-fee" className="space-y-6">
        <PrepaymentFeeSection />
      </TabsContent>
    </Tabs>
  );
}
