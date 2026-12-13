import type { Metadata } from 'next';
import Link from 'next/link';
import {
  assertToolStructuredData,
  generateToolMetadata,
} from '@/modules/tools/catalog/server';
import { HoldingTaxForm } from '@/modules/tools/holding-tax-calculator/client';
import {
  HOLDING_TAX_POLICY,
  HOLDING_TAX_CALCULATOR_MANIFEST as tool,
} from '@/modules/tools/holding-tax-calculator/public';
import { HoldingTaxGuide } from '@/modules/tools/holding-tax-calculator/ui';
import { CalculatorPage } from '../_components/CalculatorPage';

assertToolStructuredData(tool.id);
export const metadata: Metadata = generateToolMetadata(tool.id);

export default function HoldingTaxPage() {
  return (
    <CalculatorPage
      tool={tool}
      dateLabel="과세 기간"
      policy={HOLDING_TAX_POLICY}
      Form={HoldingTaxForm}
      nextStep={<Link href="/tools/move-in-planner">이사 플래너 열기</Link>}
    >
      <HoldingTaxGuide />
    </CalculatorPage>
  );
}
