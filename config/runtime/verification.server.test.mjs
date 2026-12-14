import assert from 'node:assert/strict';
import test from 'node:test';

import { allowsFixtureScenarioOverride } from './verification.server.ts';

test('fixture_scenario_override_is_allowed_when_running_development_or_test', () => {
  assert.deepEqual(
    {
      development: allowsFixtureScenarioOverride({ NODE_ENV: 'development' }),
      test: allowsFixtureScenarioOverride({ NODE_ENV: 'test' }),
      localE2eProduction: allowsFixtureScenarioOverride({
        NODE_ENV: 'production',
        E2E_FIXTURE_SCENARIO_OVERRIDE: 'true',
      }),
    },
    { development: true, test: true, localE2eProduction: true }
  );
});

test('fixture_scenario_override_is_refused_when_production_or_unknown', () => {
  assert.deepEqual(
    {
      production: allowsFixtureScenarioOverride({ NODE_ENV: 'production' }),
      netlifyOverride: allowsFixtureScenarioOverride({
        NODE_ENV: 'production',
        E2E_FIXTURE_SCENARIO_OVERRIDE: 'true',
        NETLIFY: 'true',
      }),
      missing: allowsFixtureScenarioOverride({}),
      unknown: allowsFixtureScenarioOverride({ NODE_ENV: 'staging' }),
    },
    {
      production: false,
      netlifyOverride: false,
      missing: false,
      unknown: false,
    }
  );
});
