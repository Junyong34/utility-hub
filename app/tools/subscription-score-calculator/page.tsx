import type { Metadata } from 'next';
import {
  assertToolStructuredData,
  generateToolMetadata,
} from '@/modules/tools/catalog/server';
import { ScoreForm } from '@/modules/tools/subscription-score-calculator/client';
import {
  SCORE_POLICY,
  SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST as tool,
} from '@/modules/tools/subscription-score-calculator/public';
import { ScoreGuide } from '@/modules/tools/subscription-score-calculator/ui';
import { CalculatorPage } from '../_components/CalculatorPage';

assertToolStructuredData(tool.id);
export const metadata: Metadata = generateToolMetadata(tool.id);
export default function ScorePage() {
  return (
    <CalculatorPage tool={tool} policy={SCORE_POLICY} Form={ScoreForm}>
      <ScoreGuide />
    </CalculatorPage>
  );
}
