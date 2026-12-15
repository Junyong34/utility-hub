import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getApartmentDetail,
  searchApartments,
} from '../../../modules/apartments/server.ts';

test('sample mode returns disambiguated same-name complexes, newbuild without sales, missing fee, missing coordinates, and filters cancelled sales', async () => {
  const all = await searchApartments({
    query: '',
    allowSampleData: true,
    preferSampleData: true,
  });
  assert.equal(all.mode, 'sample');
  assert.equal(all.complexes.length, 7);

  const sameName = await searchApartments({
    query: '센트럴 파크',
    allowSampleData: true,
    preferSampleData: true,
  });
  assert.equal(sameName.mode, 'sample');
  assert.equal(sameName.complexes.length, 3);
  const addresses = new Set(sameName.complexes.map(item => item.roadAddress));
  assert.equal(addresses.size, 3);

  const newbuild = await getApartmentDetail('apt-songdo-newbuild', {
    allowSampleData: true,
    preferSampleData: true,
  });
  assert.ok(newbuild !== null);
  assert.equal(newbuild.complex.sales.status, 'empty');
  assert.deepEqual(newbuild.complex.sales.records, []);

  const missingFee = await getApartmentDetail('apt-yeonsu-hillstate', {
    allowSampleData: true,
    preferSampleData: true,
  });
  assert.ok(missingFee !== null);
  assert.equal(missingFee.complex.managementFee.status, 'missing');
  assert.equal(missingFee.complex.managementFee.canAutoConvert, false);

  const missingCoords = await getApartmentDetail('apt-songdo-riverview', {
    allowSampleData: true,
    preferSampleData: true,
  });
  assert.ok(missingCoords !== null);
  assert.equal(missingCoords.complex.coordinates, null);
  assert.equal(missingCoords.complex.coordinateStatus, 'missing');

  const cheongna = await getApartmentDetail('apt-cheongna-lake', {
    allowSampleData: true,
    preferSampleData: true,
  });
  assert.ok(cheongna !== null);
  assert.equal(cheongna.complex.sales.excludedCancelledCount, 1);
  assert.ok(
    cheongna.complex.sales.records.every(record => record.status === 'active')
  );
  assert.equal(cheongna.complex.managementFee.status, 'partial');
  assert.equal(cheongna.complex.managementFee.canAutoConvert, false);
});

test('production mode (allowSampleData: false) never leaks sample apartments when collected JSON is absent', async () => {
  const response = await searchApartments({
    query: '센트럴',
    allowSampleData: false,
    datasetPath: '/tmp/nonexistent-zento-apartments.json',
  });
  assert.equal(response.mode, 'unavailable');
  assert.deepEqual(response.complexes, []);

  const detail = await getApartmentDetail('apt-songdo-central-1', {
    allowSampleData: false,
    datasetPath: '/tmp/nonexistent-zento-apartments.json',
  });
  assert.equal(detail, null);
});
