import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { refreshApartmentData } from '../../../modules/apartments/server.ts';

const runLive = process.env.LIVE_TEST === 'true';

test(
  'live D1+D2 collection fetches Gangseo Magok-area complexes with DATA_GO_KR_SERVICE_KEY',
  { skip: !runLive },
  async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'zento-live-apt-'));
    try {
      const outputPath = path.join(dir, 'magok-live.json');
      const result = await refreshApartmentData({
        districtCode: '11500',
        regionLabel: '서울 강서구 마곡나루역 주변',
        legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
        outputPath,
      });

      assert.equal(result.ok, true);
      assert.ok(result.complexCount >= 50);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
);
