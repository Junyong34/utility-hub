import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  readPublicDataEnv,
  redactPublicDataSecrets,
} from './public-data.server.ts';

test('readPublicDataEnv trims keys and omits blank values', () => {
  assert.deepEqual(readPublicDataEnv({}), {});
  assert.deepEqual(
    readPublicDataEnv({
      DATA_GO_KR_SERVICE_KEY: '  key-123%2Babc  ',
      JUSO_SEARCH_KEY: '  juso-1  ',
      JUSO_COORD_KEY: '   ',
    }),
    {
      dataGoKrServiceKey: 'key-123%2Babc',
      jusoSearchKey: 'juso-1',
    }
  );
});

test('redactPublicDataSecrets masks raw and URL-encoded keys from diagnostic text', () => {
  const env = {
    dataGoKrServiceKey: 'secret+key/==',
    jusoSearchKey: 'juso-secret-key',
  };
  const encoded = encodeURIComponent('secret+key/==');
  const rawMessage = `Request failed for https://apis.data.go.kr/test?serviceKey=${encoded}&k=secret+key/==&j=${env.jusoSearchKey}`;

  const redacted = redactPublicDataSecrets(rawMessage, env);
  assert.equal(redacted.includes('secret+key/=='), false);
  assert.equal(redacted.includes(encoded), false);
  assert.equal(redacted.includes('juso-secret-key'), false);
  assert.match(redacted, /\[REDACTED\]/);
});

test('public-data.server.ts is not imported in client-safe config', async () => {
  const source = await readFile(
    new URL('./public-data.server.ts', import.meta.url),
    'utf8'
  );
  assert.doesNotMatch(source, /NEXT_PUBLIC_/);
});
