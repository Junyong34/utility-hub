'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { DepositCalculatorSection } from './DepositCalculatorSection.tsx';
import { InstallmentCalculatorSection } from './InstallmentCalculatorSection.tsx';

type SavingsTabValue = 'deposit' | 'installment';

export function SavingsCalculatorPageClient() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<SavingsTabValue>('deposit');

  useEffect(() => {
    const isInstallmentParam =
      searchParams.get('tab') === 'installment' ||
      (searchParams.has('monthly') && !searchParams.has('amount'));
    if (!isInstallmentParam) return;
    const frame = window.requestAnimationFrame(() => {
      setActiveTab('installment');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [searchParams]);

  return (
    <Tabs
      value={activeTab}
      onValueChange={value =>
        setActiveTab(value === 'installment' ? 'installment' : 'deposit')
      }
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="deposit">예금 계산기</TabsTrigger>
        <TabsTrigger value="installment">적금 계산기</TabsTrigger>
      </TabsList>

      <TabsContent value="deposit" className="space-y-6">
        <DepositCalculatorSection />
      </TabsContent>

      <TabsContent value="installment" className="space-y-6">
        <InstallmentCalculatorSection />
      </TabsContent>
    </Tabs>
  );
}
