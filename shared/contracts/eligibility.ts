export type EligibilityStatus = 'met' | 'unmet' | 'needs-review';

export interface EligibilityCheck {
  status: EligibilityStatus;
  reason: string;
}
