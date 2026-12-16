'use client';

import * as React from 'react';
import {
  getMapConsentClientSnapshot,
  getMapConsentServerSnapshot,
  grantMapConsent,
  revokeMapConsent,
  subscribeMapConsent,
  type MapConsentStatus,
} from './map-consent.ts';

export interface UseMapConsentResult {
  status: MapConsentStatus;
  consented: boolean;
  grant: () => { persisted: boolean };
  revoke: () => void;
}

export function useMapConsent(): UseMapConsentResult {
  const status = React.useSyncExternalStore(
    subscribeMapConsent,
    getMapConsentClientSnapshot,
    getMapConsentServerSnapshot
  );

  const grant = React.useCallback(() => grantMapConsent(), []);
  const revoke = React.useCallback(() => revokeMapConsent(), []);

  return {
    status,
    consented: status === 'granted',
    grant,
    revoke,
  };
}
