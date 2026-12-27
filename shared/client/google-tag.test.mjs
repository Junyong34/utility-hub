import assert from 'node:assert/strict';
import test from 'node:test';

import { createGoogleTagScript } from './google-tag.ts';

const SCRIPT = createGoogleTagScript({
  googleTagId: 'G-TEST',
  productionHost: 'www.zento.kr',
});

/** 스니펫을 가짜 브라우저에서 실행하고 밖에서 보이는 결과만 돌려준다. */
function runAt(href) {
  const loadedScripts = [];
  const window = { location: new URL(href) };
  const document = {
    createElement: () => ({}),
    head: { appendChild: element => loadedScripts.push(element.src) },
  };
  new Function('window', 'document', SCRIPT)(window, document);
  return {
    loadedScripts,
    hasGtag: typeof window.gtag === 'function',
    configs: Array.from(window.dataLayer ?? [], entry => Array.from(entry))
      .filter(([command]) => command === 'config')
      .map(([, id, options]) => ({ id, page_location: options.page_location })),
  };
}

test('GA runs on the production host with sensitive query values removed', () => {
  assert.deepEqual(
    runAt(
      'https://www.zento.kr/tools/dsr-calculator?income=80000000&policy=2026-h2'
    ),
    {
      loadedScripts: ['https://www.googletagmanager.com/gtag/js?id=G-TEST'],
      hasGtag: true,
      configs: [
        {
          id: 'G-TEST',
          page_location:
            'https://www.zento.kr/tools/dsr-calculator?policy=2026-h2',
        },
      ],
    }
  );
});

test('GA stays off when the page is not served from the production host', () => {
  for (const href of [
    'http://localhost:3000/tools',
    'http://127.0.0.1:3000/tools',
    'http://192.168.0.10:3000/tools',
    'https://deploy-preview-12--utility-tip-hub.netlify.app/tools',
    'https://utility-tip-hub.netlify.app/tools',
    'https://www.zento.kr.example.com/tools',
  ]) {
    assert.deepEqual(
      runAt(href),
      { loadedScripts: [], hasGtag: false, configs: [] },
      href
    );
  }
});
