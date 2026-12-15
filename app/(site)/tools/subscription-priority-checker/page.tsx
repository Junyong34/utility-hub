import type { Metadata } from 'next';
import {
  assertToolStructuredData,
  generateToolMetadata,
} from '@/modules/tools/catalog/server';
import { PriorityForm } from '@/modules/tools/subscription-priority-checker/client';
import {
  PRIORITY_POLICY,
  SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST as tool,
} from '@/modules/tools/subscription-priority-checker/public';
import { PriorityGuide } from '@/modules/tools/subscription-priority-checker/ui';
import { CalculatorPage } from '../_components/CalculatorPage';

assertToolStructuredData(tool.id);
export const metadata: Metadata = generateToolMetadata(tool.id);
export default function PriorityPage() {
  return (
    <CalculatorPage tool={tool} policy={PRIORITY_POLICY} Form={PriorityForm}>
      <PriorityGuide />
    </CalculatorPage>
  );
}
