// 게임에 쓰는 인형 모델을 찍어 바구니와 결과 화면에 쓸 그림으로 저장한다.
//   node scripts/claw-machine/render-doll-pictures.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';

import { chromium } from '@playwright/test';

const OUTPUT = 'public/images/claw-machine-game/dolls';
const PAGE = `<!doctype html><script type="importmap">{"imports":{
"three":"/node_modules/three/build/three.module.js",
"three/examples/":"/node_modules/three/examples/"}}</script>`;
const TYPES = {
  js: 'text/javascript',
  ts: 'text/javascript',
  glb: 'model/gltf-binary',
};

const server = createServer(({ url }, response) => {
  if (url === '/') {
    response.setHeader('content-type', 'text/html');
    response.end(PAGE);
    return;
  }
  const path = url.startsWith('/models/') ? `public${url}` : `.${url}`;
  const extension = path.split('.').pop();
  try {
    const body = readFileSync(path);
    response.setHeader('content-type', TYPES[extension] ?? 'text/plain');
    response.end(
      extension === 'ts' ? stripTypeScriptTypes(body.toString()) : body
    );
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const pictures = await page.evaluate(async () => {
    const SIZE = 320;
    const {
      Box3,
      DirectionalLight,
      HemisphereLight,
      Mesh,
      OrthographicCamera,
      Scene,
      Sphere,
      Vector3,
      WebGLRenderer,
    } = await import('three');
    const { createPlushMaterial, loadDollModels } =
      await import('/modules/tools/claw-machine-game/client/scene/doll-models.ts');
    const { geometries, unit } = await loadDollModels();
    const renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(SIZE, SIZE);
    const scene = new Scene();
    const sun = new DirectionalLight('#fff4e0', 2.6);
    sun.position.set(-3, 5, 6);
    scene.add(new HemisphereLight('#ffffff', '#ffd9a0', 2.2), sun);

    const results = {};
    for (const [id, geometry] of Object.entries(geometries)) {
      const doll = new Mesh(geometry, createPlushMaterial(unit));
      doll.scale.setScalar(unit);
      doll.rotation.y = 0.45;
      scene.add(doll);
      const { center, radius } = new Box3()
        .setFromObject(doll, true)
        .getBoundingSphere(new Sphere());
      const half = radius * 0.86;
      const camera = new OrthographicCamera(-half, half, half, -half, 0.1, 50);
      camera.position.copy(center).add(new Vector3(0, 2.5, 10));
      camera.lookAt(center);
      renderer.render(scene, camera);
      results[id] = renderer.domElement.toDataURL('image/webp', 0.85);
      scene.remove(doll);
    }
    return results;
  });
  mkdirSync(OUTPUT, { recursive: true });
  for (const [id, url] of Object.entries(pictures))
    writeFileSync(
      `${OUTPUT}/${id}.webp`,
      Buffer.from(url.split(',')[1], 'base64')
    );
  console.log(`${Object.keys(pictures).join(', ')} 저장`);
} finally {
  await browser.close();
  server.close();
}
