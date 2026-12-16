import assert from 'node:assert/strict';
import test from 'node:test';

import {
  readExploreHistoryState,
  sanitizeExploreHistoryState,
  writeExploreHistoryState,
} from './explore-history.ts';

function installHistoryWindow(t, initialState = null) {
  let state = initialState;
  const calls = [];
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    if (originalWindow) {
      Object.defineProperty(globalThis, 'window', originalWindow);
    } else {
      delete globalThis.window;
    }
  });

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      history: {
        get state() {
          return state;
        },
        replaceState(nextState) {
          state = nextState;
          calls.push({ mode: 'replace', state: nextState });
        },
        pushState(nextState) {
          state = nextState;
          calls.push({ mode: 'push', state: nextState });
        },
      },
    },
  });

  return {
    getState: () => state,
    calls,
  };
}

test('writeExploreHistoryState persists only non-financial allowlisted fields and strips custom prices or source labels', t => {
  const mock = installHistoryWindow(t, { existingKey: 'keep' });

  writeExploreHistoryState(
    {
      query: '마곡엠밸리',
      selectedComplexId: 'kapt-A15721006',
      selectedAreaGroupKey: 'gt60-le85:84.95',
      selectedAreaM2: 84.95,
      dong: '마곡동',
      areaFilter: 'band-84',
      minHouseholds: 500,
      maxAgeYears: 20,
      sortBy: 'price-asc',
      mobileView: 'detail',
      listScrollTop: 420,
      focusComplexId: 'kapt-A15721006',
      // 금지된 금융·개인 입력 필드
      customPriceWon: 950_000_000,
      purchasePriceWon: 950_000_000,
      priceSourceLabel: '직접 수정함',
      priceModified: true,
      desiredLoanWon: 400_000_000,
      selectedSaleId: '11500|마곡동|950000000',
    },
    'push'
  );

  const stored = mock.getState().zentoApartmentExplore;
  assert.deepEqual(stored, {
    query: '마곡엠밸리',
    selectedComplexId: 'kapt-A15721006',
    selectedAreaGroupKey: 'gt60-le85:84.95',
    selectedAreaM2: 84.95,
    dong: '마곡동',
    areaFilter: 'band-84',
    minHouseholds: 500,
    maxAgeYears: 20,
    sortBy: 'price-asc',
    mobileView: 'detail',
    listScrollTop: 420,
    focusComplexId: 'kapt-A15721006',
  });
  assert.equal('customPriceWon' in stored, false);
  assert.equal('priceSourceLabel' in stored, false);
  assert.equal('priceModified' in stored, false);
  assert.equal('desiredLoanWon' in stored, false);
  assert.equal('selectedSaleId' in stored, false);
  assert.equal(mock.getState().existingKey, 'keep');

  const restored = readExploreHistoryState();
  assert.deepEqual(restored, stored);
});

test('sanitizeExploreHistoryState migrates legacy history objects by dropping financial fields and filling missing filter defaults', t => {
  const mock = installHistoryWindow(t, {
    zentoApartmentExplore: {
      query: '센트럴 파크',
      selectedComplexId: 'apt-songdo-central-1',
      selectedAreaM2: 84,
      customPriceWon: 610_000_000,
      priceSourceLabel: '직접 수정함',
      priceModified: true,
      mobileView: 'detail',
    },
  });

  const restored = readExploreHistoryState();
  assert.deepEqual(restored, {
    query: '센트럴 파크',
    selectedComplexId: 'apt-songdo-central-1',
    selectedAreaGroupKey: null,
    selectedAreaM2: 84,
    dong: 'all',
    areaFilter: 'all',
    minHouseholds: null,
    maxAgeYears: null,
    sortBy: 'recent',
    mobileView: 'detail',
  });
  assert.equal('customPriceWon' in restored, false);
  assert.equal('priceSourceLabel' in restored, false);
  assert.equal(mock.calls.length, 0);
});

test('sanitizeExploreHistoryState rejects malformed payloads or invalid filter enums safely', () => {
  assert.equal(sanitizeExploreHistoryState(null), null);
  assert.equal(sanitizeExploreHistoryState({ query: 123 }), null);
  assert.deepEqual(
    sanitizeExploreHistoryState({
      query: '마곡',
      selectedComplexId: null,
      selectedAreaM2: -10,
      areaFilter: 'unknown-filter',
      sortBy: 'unknown-sort',
      mobileView: 'invalid',
      minHouseholds: -5,
    }),
    {
      query: '마곡',
      selectedComplexId: null,
      selectedAreaGroupKey: null,
      selectedAreaM2: null,
      dong: 'all',
      areaFilter: 'all',
      minHouseholds: null,
      maxAgeYears: null,
      sortBy: 'recent',
      mobileView: 'list',
    }
  );
});

test('sanitizeExploreHistoryState_preserves_valid_mapView_and_drops_invalid_mapView', () => {
  const valid = sanitizeExploreHistoryState({
    query: '',
    selectedComplexId: null,
    mapView: { lat: 37.56731234, lng: 126.82765432, zoom: 16.4 },
  });
  assert.deepEqual(valid?.mapView, {
    lat: 37.567312,
    lng: 126.827654,
    zoom: 16,
  });

  const outOfRange = sanitizeExploreHistoryState({
    query: '',
    selectedComplexId: null,
    mapView: { lat: 95, lng: 126.8, zoom: 30 },
  });
  assert.equal(outOfRange?.mapView, undefined);

  const malformed = sanitizeExploreHistoryState({
    query: '',
    selectedComplexId: null,
    mapView: { lat: '37.56', lng: 126.8, zoom: 16 },
  });
  assert.equal(malformed?.mapView, undefined);
});

test('지역과 실거래 조회 여부를 복원하고 형식이 다른 지역 코드는 버린다', () => {
  const restored = sanitizeExploreHistoryState({
    query: '',
    districtCode: '11470',
    districtSalesLoaded: true,
  });
  assert.equal(restored?.districtCode, '11470');
  assert.equal(restored?.districtSalesLoaded, true);

  const malformed = sanitizeExploreHistoryState({
    query: '',
    districtCode: '../11470',
    districtSalesLoaded: 'yes',
  });
  assert.equal('districtCode' in malformed, false);
  assert.equal('districtSalesLoaded' in malformed, false);
});
