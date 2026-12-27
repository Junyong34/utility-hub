import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * 바뀐 파일과 관련된 e2e spec을 고른다.
 *
 * 바뀐 파일 → (import 역추적) → 화면 주소 → 그 주소를 쓰는 spec
 *
 * 정적 분석이라 문자열로 드러나지 않는 연결은 찾지 못한다.
 * 그래서 전체 e2e를 대신하지 않고, 작업 중 빠른 확인에만 쓴다.
 */

const SOURCE_DIRS = [
  'app',
  'components',
  'config',
  'content',
  'hooks',
  'lib',
  'modules',
  'shared',
  'types',
  'tests/e2e',
  'tests/support',
];
const ASSET_DIRS = ['content', 'data', 'public'];
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|css|json)$/;
const CODE_FILE = /\.(?:[cm]?[jt]sx?|css)$/;
const UNIT_TEST = /\.test\.[cm]?[jt]sx?$/;
const SPEC_FILE = /^tests\/e2e\/.+\.spec\.ts$/;
const RESOLVE_SUFFIXES = [
  '',
  '.ts',
  '.tsx',
  '.mjs',
  '.js',
  '.jsx',
  '.json',
  '/index.ts',
  '/index.tsx',
];

/** 모든 화면에 영향을 주는 파일. next.config.ts와 proxy.ts가 import하는 파일도 포함된다. */
const GLOBAL_CODE = ['next.config.ts', 'proxy.ts', 'playwright.config.ts'];
const GLOBAL_FILES = new Set([
  ...GLOBAL_CODE,
  '.npmrc',
  '.nvmrc',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'postcss.config.mjs',
  'tsconfig.json',
]);

/** 없는 주소에서 나오는 화면. 주소가 없어 404 응답을 확인하는 spec과 연결한다. */
const NOT_FOUND = '(404)';

/**
 * 글은 파일 시스템에서 읽고 이미지는 Markdown에만 나와 import로 추적할 수 없다.
 * 글이 실제로 보이는 화면을 직접 적는다.
 */
const POST_DIRS = ['content/posts/', 'public/images/blog/'];
const POST_ROUTES = [
  '/',
  '/api/posts',
  '/blog',
  '/blog/[category]',
  '/blog/[category]/[slug]',
  '/rss.xml',
  '/sitemap.xml',
];

const METADATA_ROUTES = {
  manifest: '/manifest.webmanifest',
  robots: '/robots.txt',
  sitemap: '/sitemap.xml',
};

function listFiles(root, directory) {
  const absolute = path.join(root, directory);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry =>
      path
        .relative(root, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join('/')
    );
}

function isFile(absolute) {
  return existsSync(absolute) && statSync(absolute).isFile();
}

function resolveImport(root, importer, specifier) {
  const target = specifier.startsWith('@/')
    ? specifier.slice(2)
    : path.posix.join(path.posix.dirname(importer), specifier);
  const suffix = RESOLVE_SUFFIXES.find(item =>
    isFile(path.join(root, target + item))
  );
  return suffix === undefined ? null : target + suffix;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');
}

/** app 경로를 주소로 바꾼다. (group) 폴더는 주소에 나타나지 않는다. */
function toRoute(directory) {
  const segments = directory
    .split('/')
    .slice(1)
    .filter(segment => !/^\(.+\)$/.test(segment));
  return '/' + segments.join('/');
}

/** app 진입 파일이 담당하는 주소. 진입 파일이 아니면 null. */
function routesOfEntry(file, pageFiles) {
  if (!file.startsWith('app/')) return null;
  const directory = path.posix.dirname(file);
  const name = path.posix.basename(file).replace(/\.[^.]+$/, '');

  if (name === 'page' || name === 'route') return [toRoute(directory)];
  if (METADATA_ROUTES[name]) return [METADATA_ROUTES[name]];
  if (name === 'global-not-found') return [NOT_FOUND];
  if (
    ['default', 'error', 'layout', 'loading', 'not-found', 'template'].includes(
      name
    )
  ) {
    return pageFiles
      .filter(page => page.startsWith(directory + '/'))
      .map(page => toRoute(path.posix.dirname(page)));
  }
  return null;
}

/** spec 본문에 주소가 문자열, 정규식, 템플릿 중 하나로 나오는지 본다. */
function mentionsRoute(specSource, route) {
  if (route === NOT_FOUND) return /\b404\b/.test(specSource);
  const text = specSource.replaceAll('\\/', '/');
  if (route === '/') return /['"`]\/(?:[?#][^'"`]*)?['"`]/.test(text);

  const pattern = route
    .split('/')
    .slice(1)
    .map(segment =>
      segment.startsWith('[') ? '[^/\\s\'"`]+' : escapeRegExp(segment)
    )
    .join('/');
  if (new RegExp('(?<![\\w-])/' + pattern + '(?![\\w/-])').test(text)) {
    return true;
  }

  // '/tools/' + id 또는 /tools/${id} 처럼 뒤를 조립하는 주소
  const parent = route.slice(0, route.lastIndexOf('/') + 1);
  return (
    parent !== '/' &&
    new RegExp('[\'"`]' + escapeRegExp(parent) + '(?:[\'"`]|\\$\\{)').test(text)
  );
}

function buildGraph(root) {
  const files = [
    ...SOURCE_DIRS.flatMap(directory => listFiles(root, directory)),
    ...GLOBAL_CODE.filter(file => isFile(path.join(root, file))),
  ].filter(file => SOURCE_FILE.test(file) && !UNIT_TEST.test(file));
  const apiFiles = files.filter(file => /^app\/api\/.+\/route\.ts$/.test(file));
  const importers = new Map();
  const assetReaders = [];
  const sources = new Map();

  const connect = (target, importer) => {
    if (!importers.has(target)) importers.set(target, new Set());
    importers.get(target).add(importer);
  };

  for (const file of files) {
    if (!CODE_FILE.test(file)) continue;
    const source = readFileSync(path.join(root, file), 'utf8');
    sources.set(file, source);

    // 주석과 타입만 가져오는 import는 화면 동작에 영향을 주지 않는다.
    const runtime = source
      .replace(/^\s*(?:\/\/|\/?\*).*$/gm, '')
      .replace(
        /\b(?:import|export)\s+type\s[^;'"]*?from\s*['"][^'"]+['"]/g,
        ''
      );
    const literals = runtime.matchAll(
      /['"`]((?:\.\.?\/|@\/|\/|content\/|data\/|public\/)[^'"`\s]*)/g
    );
    for (const [, literal] of literals) {
      const value = literal.split(/\$\{|[?#]/)[0];
      if (/^(?:\.\.?\/|@\/)/.test(value)) {
        const target = resolveImport(root, file, value);
        if (target) connect(target, file);
      } else if (file.startsWith('tests/') || GLOBAL_FILES.has(file)) {
        continue;
      } else if (value.startsWith('/api/')) {
        // OG 이미지는 모든 화면의 메타데이터에 있으므로 주소를 직접 쓰는 spec에만 맡긴다.
        if (value.startsWith('/api/og')) continue;
        for (const api of apiFiles) {
          if (toRoute(path.posix.dirname(api)) === value) connect(api, file);
        }
      } else if (value.startsWith('/')) {
        if (value.length > 1) assetReaders.push(['public' + value, file]);
      } else {
        assetReaders.push([value, file]);
      }
    }
  }
  return { files, importers, assetReaders, sources };
}

export function selectSpecs({ root, changedFiles }) {
  const { files, importers, assetReaders, sources } = buildGraph(root);
  const pageFiles = files.filter(file =>
    /^app\/(?:.+\/)?page\.tsx$/.test(file)
  );
  const allSpecs = files.filter(file => SPEC_FILE.test(file)).sort();
  const selected = new Set();
  const affectedRoutes = new Set();
  const fullRunReasons = [];
  const unconnected = [];

  for (const changed of changedFiles) {
    if (GLOBAL_FILES.has(changed)) {
      fullRunReasons.push(changed);
      continue;
    }
    const isSource = SOURCE_DIRS.some(item => changed.startsWith(item + '/'));
    const isAsset = ASSET_DIRS.some(item => changed.startsWith(item + '/'));
    if (
      (!isSource && !isAsset) ||
      UNIT_TEST.test(changed) ||
      changed.startsWith('data/private/') ||
      path.posix.basename(changed) === '.DS_Store'
    ) {
      continue;
    }

    const exists = existsSync(path.join(root, changed));
    if (!exists && routesOfEntry(changed, pageFiles)) {
      fullRunReasons.push(changed);
      continue;
    }

    const queue = exists ? [changed] : [];
    const isPost = POST_DIRS.some(item => changed.startsWith(item));
    if (isAsset && !isPost) {
      for (const [asset, reader] of assetReaders) {
        const directory = asset.endsWith('/') ? asset : asset + '/';
        if (changed === asset || changed.startsWith(directory)) {
          queue.push(reader);
        }
      }
    }
    const visited = new Set(queue);
    let connected = isPost;
    if (isPost) POST_ROUTES.forEach(route => affectedRoutes.add(route));

    while (queue.length > 0) {
      const file = queue.pop();
      if (GLOBAL_FILES.has(file)) {
        fullRunReasons.push(changed);
        connected = true;
        break;
      }
      if (SPEC_FILE.test(file)) {
        selected.add(file);
        connected = true;
      }
      const routes = routesOfEntry(file, pageFiles);
      if (routes) {
        routes.forEach(route => affectedRoutes.add(route));
        connected = true;
      }
      for (const importer of importers.get(file) ?? []) {
        if (visited.has(importer)) continue;
        visited.add(importer);
        queue.push(importer);
      }
    }

    if (!connected && exists) unconnected.push(changed);
  }

  const uncoveredRoutes = [];
  for (const route of affectedRoutes) {
    const matches = allSpecs.filter(spec =>
      mentionsRoute(sources.get(spec), route)
    );
    if (matches.length === 0) uncoveredRoutes.push(route);
    matches.forEach(spec => selected.add(spec));
  }

  return {
    runAll: fullRunReasons.length > 0,
    fullRunReasons,
    specs: fullRunReasons.length > 0 ? allSpecs : [...selected].sort(),
    totalSpecs: allSpecs.length,
    affectedRoutes: [...affectedRoutes].sort(),
    uncoveredRoutes: uncoveredRoutes.sort(),
    unconnected,
  };
}
