import type { Metadata } from 'next';
import Link from 'next/link';
import {
  assertToolStructuredData,
  generateToolMetadata,
} from '@/modules/tools/catalog/server';
import { CapitalGainsTaxForm } from '@/modules/tools/capital-gains-tax-calculator/client';
import {
  CAPITAL_GAINS_TAX_POLICY,
  CAPITAL_GAINS_TAX_CALCULATOR_MANIFEST as tool,
} from '@/modules/tools/capital-gains-tax-calculator/public';
import { CapitalGainsTaxGuide } from '@/modules/tools/capital-gains-tax-calculator/ui';
import { CalculatorPage } from '../_components/CalculatorPage';

assertToolStructuredData(tool.id);
export const metadata: Metadata = generateToolMetadata(tool.id);

export default function CapitalGainsTaxPage() {
  return (
    <CalculatorPage
      tool={tool}
      dateLabel="양도일"
      policy={CAPITAL_GAINS_TAX_POLICY}
      Form={CapitalGainsTaxForm}
      nextStep={
        <Link href="/tools/move-in-planner/costs#necessary-expenses">
          필요경비 증빙 확인
        </Link>
      }
    >
      <CapitalGainsTaxGuide />
    </CalculatorPage>
  );
}
