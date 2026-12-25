import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { selectSpecs } from '../../../scripts/e2e/select-specs.mjs';

const PROJECT = {
  'package.json': '{}',
  'next.config.ts': "import { redirects } from './config/redirects';",
  'config/redirects.ts':
    '// `data/map`은 여기서 읽지 않는다.\nexport const redirects = [];',
  'app/(site)/layout.tsx': "import '@/shared/ui/shell';",
  'app/(site)/page.tsx': 'export default 1;',
  'app/(site)/tools/loan/page.tsx': "import { Loan } from '@/modules/loan/ui';",
  'app/(site)/tools/truck/page.tsx':
    "import { Truck } from '@/modules/truck/ui';",
  'app/(map)/map/page.tsx': "import { search } from '@/modules/map/client';",
  'app/api/search/route.ts': "import { find } from '@/modules/map/server';",
  'modules/loan/ui.ts': "export { Loan } from './ui/Loan';",
  'modules/loan/ui/Loan.tsx': "import { Field } from '@/shared/ui/field';",
  'modules/truck/ui.ts': "export { Truck } from './ui/Truck';",
  'modules/truck/ui/Truck.tsx':
    "import type { Loan } from '@/modules/loan/ui/Loan';\nnew Worker(new URL('./worker.ts', import.meta.url));",
  'modules/truck/ui/worker.ts': 'export {};',
  'modules/map/client.ts': "fetch('/api/search');",
  'modules/map/server.ts': "readFileSync('data/map');",
  'modules/draft/new.ts': 'export {};',
  'shared/ui/field.tsx': 'export const Field = 1;',
  'shared/ui/shell.tsx': 'export const Shell = 1;',
  'data/map/seoul.json': '{}',
  'tests/support/select.ts': 'export {};',
  'tests/e2e/home.spec.ts': "page.goto('/');",
  'tests/e2e/loan.spec.ts':
    "import '../support/select';\npage.goto('/tools/loan?amount=1');",
  'tests/e2e/truck.spec.ts': 'page.waitForURL(/\\/tools\\/truck$/);',
  'tests/e2e/map.spec.ts': "page.waitForURL('**/map');",
};

function selectIn(t, changedFiles, overrides = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'e2e-select-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [file, source] of Object.entries({ ...PROJECT, ...overrides })) {
    if (source === null) continue;
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), source);
  }
  return selectSpecs({ root, changedFiles });
}

const ALL = ['home', 'loan', 'map', 'truck'].map(
  name => 'tests/e2e/' + name + '.spec.ts'
);

for (const [name, changed, expected] of [
  ['a_module_file_changes', 'modules/loan/ui/Loan.tsx', ['loan']],
  ['a_shared_part_changes', 'shared/ui/field.tsx', ['loan']],
  ['a_worker_changes', 'modules/truck/ui/worker.ts', ['truck']],
  ['an_api_behind_the_screen_changes', 'modules/map/server.ts', ['map']],
  ['data_read_from_disk_changes', 'data/map/seoul.json', ['map']],
  ['a_test_helper_changes', 'tests/support/select.ts', ['loan']],
  ['the_spec_itself_changes', 'tests/e2e/truck.spec.ts', ['truck']],
  [
    'a_group_layout_part_changes',
    'shared/ui/shell.tsx',
    ['home', 'loan', 'truck'],
  ],
]) {
  test('selects_only_related_specs_when_' + name, t => {
    const result = selectIn(t, [changed]);
    assert.equal(result.runAll, false);
    assert.deepEqual(
      result.specs,
      expected.map(item => 'tests/e2e/' + item + '.spec.ts')
    );
  });
}

for (const changed of ['package.json', 'config/redirects.ts']) {
  test('selects_every_spec_when_' + changed + '_changes', t => {
    const result = selectIn(t, [changed]);
    assert.equal(result.runAll, true);
    assert.deepEqual(result.specs, ALL);
  });
}

test('selects_every_spec_when_a_page_is_deleted', t => {
  const page = 'app/(site)/tools/loan/page.tsx';
  const result = selectIn(t, [page], { [page]: null });
  assert.equal(result.runAll, true);
});

test('selects_nothing_when_only_docs_and_unit_tests_change', t => {
  const result = selectIn(t, [
    'docs/README.md',
    'AGENTS.md',
    'modules/loan/loan.test.mjs',
  ]);
  assert.deepEqual(result.specs, []);
});

test('selects_only_blog_and_home_specs_when_a_post_changes', t => {
  const post = 'content/posts/parking/museum.md';
  const spec = 'tests/e2e/blog.spec.ts';
  const result = selectIn(t, [post], {
    [post]: '# 주차',
    [spec]: "page.goto('/blog/parking/museum');",
  });
  assert.deepEqual(result.specs, [spec, 'tests/e2e/home.spec.ts']);
});

test('reports_code_that_no_screen_uses', t => {
  const result = selectIn(t, ['modules/draft/new.ts']);
  assert.deepEqual(result.specs, []);
  assert.deepEqual(result.unconnected, ['modules/draft/new.ts']);
});

test('selects_specs_that_check_missing_pages_when_the_not_found_screen_changes', t => {
  const spec = 'tests/e2e/missing.spec.ts';
  const page = 'app/global-not-found.tsx';
  const result = selectIn(t, [page], {
    [page]: 'export default 1;',
    [spec]: 'expect(response.status()).toBe(404);',
  });
  assert.deepEqual(result.specs, [spec]);
});

test('reports_a_changed_screen_that_has_no_spec', t => {
  const page = 'app/(site)/faq/page.tsx';
  const result = selectIn(t, [page], { [page]: 'export default 1;' });
  assert.deepEqual(result.uncoveredRoutes, ['/faq']);
});

test('selects_specs_that_build_the_address_from_a_prefix', t => {
  const spec = 'tests/e2e/every-tool.spec.ts';
  const result = selectIn(t, ['modules/loan/ui/Loan.tsx'], {
    [spec]: 'page.goto(`/tools/${id}`);',
  });
  assert.deepEqual(result.specs, [spec, 'tests/e2e/loan.spec.ts']);
});
