import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateLandPermitSchedule } from './land-permit-schedule.ts';

const schedule = {
  permitStatus: 'granted',
  permitDate: '2027-01-31',
  hasTenant: 'yes',
  leaseEndDate: '2027-06-03',
  deferralStatus: 'unchecked',
  balanceDate: '2027-05-31',
  moveInDate: '',
};

test('uses the balance date as the planned move-in when the move-in date is blank', () => {
  assert.deepEqual(evaluateLandPermitSchedule(schedule), {
    referenceDate: '2027-05-31',
    balanceBeforePermit: false,
    balanceAfterReference: false,
    leaseEndsAfterMoveIn: true,
    moveInAfterBalance: false,
  });
});

test('reports move-in and balance conflicts even after a deferral check', () => {
  assert.deepEqual(
    evaluateLandPermitSchedule({
      ...schedule,
      balanceDate: '2027-06-01',
      moveInDate: '2027-06-03',
      deferralStatus: 'confirmed',
    }),
    {
      referenceDate: '2027-05-31',
      balanceBeforePermit: false,
      balanceAfterReference: true,
      leaseEndsAfterMoveIn: false,
      moveInAfterBalance: true,
    }
  );
});

test('omits dormant approval and lease dates when those questions no longer apply', () => {
  assert.deepEqual(
    evaluateLandPermitSchedule({
      ...schedule,
      permitStatus: 'pending',
      hasTenant: 'no',
    }),
    {
      referenceDate: null,
      balanceBeforePermit: false,
      balanceAfterReference: false,
      leaseEndsAfterMoveIn: false,
      moveInAfterBalance: false,
    }
  );
});

test('flags the tax exception for review only when the entered balance date precedes the actual permit date', () => {
  assert.equal(
    evaluateLandPermitSchedule({ ...schedule, balanceDate: '2027-01-30' })
      .balanceBeforePermit,
    true
  );
  for (const fields of [
    { balanceDate: '2027-01-31' },
    { balanceDate: '' },
    { balanceDate: '2027-01-30', permitDate: '' },
    { balanceDate: '2027-01-30', permitStatus: 'not-required' },
  ]) {
    assert.equal(
      evaluateLandPermitSchedule({ ...schedule, ...fields })
        .balanceBeforePermit,
      false
    );
  }
});

test('omits the immediate occupancy conflict until the transaction is awaiting or has received a permit', () => {
  assert.equal(
    evaluateLandPermitSchedule({
      ...schedule,
      permitStatus: 'unchecked',
      moveInDate: '2027-06-03',
    }).moveInAfterBalance,
    false
  );
});
