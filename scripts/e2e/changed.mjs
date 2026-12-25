import { execFileSync, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { parseArgs } from 'node:util';

import { selectSpecs } from './select-specs.mjs';

const USAGE = [
  '사용법: pnpm test:e2e:changed [--base=<ref>] [--dry-run] [Playwright 옵션]',
  '',
  '  (옵션 없음)     아직 커밋하지 않은 변경만 본다',
  '  --base=main     main에서 갈라진 뒤의 커밋도 함께 본다',
  '  --dry-run       고른 테스트만 보여 주고 실행하지 않는다',
].join('\n');

// pnpm이 그대로 넘기는 맨 앞의 '--'는 버린다.
const argv = process.argv.slice(process.argv[2] === '--' ? 3 : 2);

const { values, tokens } = parseArgs({
  args: argv,
  options: {
    base: { type: 'string' },
    'dry-run': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  },
  strict: false,
  allowPositionals: true,
  tokens: true,
});

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}
if (values.base === true || values.base === '') {
  console.error('--base에는 비교할 브랜치가 필요합니다. 예: --base=main');
  process.exit(1);
}

const ownOptions = new Set(['base', 'dry-run', 'help']);
const ownIndexes = new Set();
for (const token of tokens) {
  if (token.kind === 'option-terminator') ownIndexes.add(token.index);
  if (token.kind !== 'option' || !ownOptions.has(token.name)) continue;
  ownIndexes.add(token.index);
  if (token.name === 'base' && !token.inlineValue) {
    ownIndexes.add(token.index + 1);
  }
}
const playwrightArgs = argv.filter((_, index) => !ownIndexes.has(index));

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const splitPaths = output => output.split('\0').filter(Boolean);

const root = git('rev-parse', '--show-toplevel').trim();
process.chdir(root);

const base = values.base
  ? git('merge-base', values.base, 'HEAD').trim()
  : 'HEAD';
const changedFiles = [
  ...new Set([
    ...splitPaths(git('diff', '--name-only', '--no-renames', '-z', base)),
    ...splitPaths(git('ls-files', '--others', '--exclude-standard', '-z')),
  ]),
];

const selection = selectSpecs({ root, changedFiles });
const MAX_ITEMS = 15;
const printList = (title, items) => {
  if (items.length === 0) return;
  console.log('\n' + title);
  items.slice(0, MAX_ITEMS).forEach(item => console.log('  - ' + item));
  if (items.length > MAX_ITEMS) {
    console.log('  … 외 ' + (items.length - MAX_ITEMS) + '개');
  }
};

console.log('바뀐 파일 ' + changedFiles.length + '개를 확인했습니다.');
if (selection.runAll) {
  printList('전체 테스트가 필요한 변경', selection.fullRunReasons);
  console.log('\n전체 ' + selection.totalSpecs + '개 파일을 실행합니다.');
} else {
  printList(
    '실행할 테스트 (' +
      selection.specs.length +
      '/' +
      selection.totalSpecs +
      '개 파일)',
    selection.specs
  );
  printList('e2e 테스트가 없는 화면', selection.uncoveredRoutes);
  printList(
    '연결된 화면을 찾지 못한 파일(타입 전용이거나 아직 쓰지 않는 파일)',
    selection.unconnected
  );
}

if (selection.specs.length === 0) {
  console.log('\n실행할 e2e 테스트가 없습니다.');
  if (!values.base) {
    console.log('커밋한 변경까지 보려면 --base=main을 붙이세요.');
  }
  process.exit(0);
}
if (values['dry-run']) process.exit(0);

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(String(port)));
    });
  });
}

// 3000번에 켜 둔 개발 서버와 부딪히지 않게 빈 포트를 쓴다.
const env = {
  ...process.env,
  E2E_PORT: process.env.E2E_PORT ?? (await findFreePort()),
};
const run = args => {
  const result = spawnSync('pnpm', args, { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
};

// 예전 빌드를 검사하지 않도록 항상 새로 빌드한다.
run(['test:e2e:build']);
run([
  'exec',
  'playwright',
  'test',
  ...(selection.runAll ? [] : selection.specs),
  ...playwrightArgs,
]);
