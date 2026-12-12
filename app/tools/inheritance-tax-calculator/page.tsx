import type { Metadata } from 'next';
import {
  assertToolStructuredData,
  generateToolMetadata,
} from '@/modules/tools/catalog/server';
import { InheritanceTaxForm } from '@/modules/tools/inheritance-tax-calculator/client';
import {
  INHERITANCE_TAX_POLICY,
  INHERITANCE_TAX_CALCULATOR_MANIFEST as tool,
} from '@/modules/tools/inheritance-tax-calculator/public';
import { InheritanceTaxGuide } from '@/modules/tools/inheritance-tax-calculator/ui';
import { CalculatorPage } from '../_components/CalculatorPage';

assertToolStructuredData(tool.id);
export const metadata: Metadata = generateToolMetadata(tool.id);
export default function InheritanceTaxPage() {
  return (
    <CalculatorPage
      tool={tool}
      dateLabel="상속개시일"
      policy={INHERITANCE_TAX_POLICY}
      Form={InheritanceTaxForm}
    >
      <InheritanceTaxGuide />
    </CalculatorPage>
  );
}
