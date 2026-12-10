import assert from 'node:assert/strict';
import test from 'node:test';

import { allowsFixtureScenarioOverride } from './verification.server.ts';

test('fixture_scenario_override_is_allowed_when_running_development_or_test', () => {
  assert.deepEqual(
    {
      development: allowsFixtureScenarioOverride({ NODE_ENV: 'development' }),
      test: allowsFixtureScenarioOverride({ NODE_ENV: 'test' }),
    },
    { development: true, test: true }
  );
});

test('fixture_scenario_override_is_refused_when_production_or_unknown', () => {
  assert.deepEqual(
    {
      production: allowsFixtureScenarioOverride({ NODE_ENV: 'production' }),
      missing: allowsFixtureScenarioOverride({}),
      unknown: allowsFixtureScenarioOverride({ NODE_ENV: 'staging' }),
    },
    { production: false, missing: false, unknown: false }
  );
});
