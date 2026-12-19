import { getPermitReferenceDate } from '../../../shared/domain/land-permit-date.ts';

export interface LandPermitCheckInput {
  permitStatus: 'unchecked' | 'pending' | 'granted' | 'not-required';
  permitDate: string;
  hasTenant: 'unchecked' | 'yes' | 'no';
  leaseEndDate: string;
  deferralStatus: 'unchecked' | 'confirmed';
}

export function evaluateLandPermitSchedule({
  permitStatus,
  permitDate,
  hasTenant,
  leaseEndDate,
  balanceDate,
  moveInDate,
}: LandPermitCheckInput & { balanceDate: string; moveInDate: string }) {
  const referenceDate =
    permitStatus === 'granted' ? getPermitReferenceDate(permitDate) : null;
  const plannedMoveInDate = moveInDate || balanceDate;
  const permitInProgress =
    permitStatus === 'pending' || permitStatus === 'granted';

  return {
    referenceDate,
    balanceBeforePermit:
      !!referenceDate && !!balanceDate && balanceDate < permitDate,
    balanceAfterReference:
      !!referenceDate && !!balanceDate && balanceDate > referenceDate,
    leaseEndsAfterMoveIn:
      permitStatus !== 'not-required' &&
      hasTenant === 'yes' &&
      !!leaseEndDate &&
      !!plannedMoveInDate &&
      leaseEndDate > plannedMoveInDate,
    moveInAfterBalance:
      permitInProgress &&
      !!moveInDate &&
      !!balanceDate &&
      moveInDate > balanceDate,
  };
}
