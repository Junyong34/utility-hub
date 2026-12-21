import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isBundleAnalysisEnabled,
  isDevelopmentRuntime,
  isExternalScriptsDisabled,
  isNetlifyRuntime,
} from './server.ts';

test('runtime flags preserve development, bundle-analysis, and Netlify detection', () => {
  assert.deepEqual(
    {
      development: isDevelopmentRuntime({ NODE_ENV: 'development' }),
      production: isDevelopmentRuntime({ NODE_ENV: 'production' }),
      analyze: isBundleAnalysisEnabled({ ANALYZE: 'true' }),
      analyzeDisabled: isBundleAnalysisEnabled({ ANALYZE: '1' }),
      externalDisabledLocal: isExternalScriptsDisabled({
        E2E_DISABLE_EXTERNAL_SCRIPTS: 'true',
      }),
      externalDisabledNetlify: isExternalScriptsDisabled({
        E2E_DISABLE_EXTERNAL_SCRIPTS: 'true',
        NETLIFY: 'true',
      }),
      netlifyTrue: isNetlifyRuntime({ NETLIFY: 'true' }),
      netlifyOne: isNetlifyRuntime({ NETLIFY: '1' }),
      aws: isNetlifyRuntime({ AWS_LAMBDA_FUNCTION_NAME: 'function-name' }),
    },
    {
      development: true,
      production: false,
      analyze: true,
      analyzeDisabled: false,
      externalDisabledLocal: true,
      externalDisabledNetlify: false,
      netlifyTrue: true,
      netlifyOne: true,
      aws: true,
    }
  );
});
