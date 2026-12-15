import type { Metadata } from 'next';
import {
  assertToolStructuredData,
  generateToolMetadata,
} from '@/modules/tools/catalog/server';
import { GiftTaxForm } from '@/modules/tools/gift-tax-calculator/client';
import {
  GIFT_TAX_POLICY,
  GIFT_TAX_CALCULATOR_MANIFEST as tool,
} from '@/modules/tools/gift-tax-calculator/public';
import { GiftTaxGuide } from '@/modules/tools/gift-tax-calculator/ui';
import { CalculatorPage } from '../_components/CalculatorPage';

assertToolStructuredData(tool.id);
export const metadata: Metadata = generateToolMetadata(tool.id);
export default function GiftTaxPage() {
  return (
    <CalculatorPage
      tool={tool}
      dateLabel="증여일"
      policy={GIFT_TAX_POLICY}
      Form={GiftTaxForm}
    >
      <GiftTaxGuide />
    </CalculatorPage>
  );
}
