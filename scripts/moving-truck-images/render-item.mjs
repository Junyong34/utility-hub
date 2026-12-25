/**
 * 브라우저 안에서 실행한다. 부품에 재질을 입혀 그린 WebP data URL을 돌려준다.
 *
 * 빛의 방향을 조금씩 바꿔 samples번 그린 뒤 평균 낸다. 넓은 조명처럼 그림자
 * 가장자리가 부드러워지고, 틈과 바닥 가까운 곳은 자연스럽게 어두워진다.
 * 난수 씨앗이 고정돼 있어 같은 입력은 같은 그림이 된다.
 */
export async function renderItemInBrowser({ parts, options }) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } =
    await import('three/addons/geometries/RoundedBoxGeometry.js');
  const { RoomEnvironment } =
    await import('three/addons/environments/RoomEnvironment.js');
  const { width, height, supersample, samples, inset, materials } = options;

  let seed = 7;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const toTexture = (size, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'), size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  };
  const woodGrain = (color, lineColor) => {
    const texture = toTexture(1024, (context, size) => {
      context.fillStyle = color;
      context.fillRect(0, 0, size, size);
      context.strokeStyle = lineColor;
      for (let line = 0; line < 260; line++) {
        const y = random() * size;
        const wave = 3 + random() * 10;
        const bend = 3 + random() * 6;
        const phase = random() * 6;
        context.globalAlpha = 0.04 + random() * 0.16;
        context.lineWidth = 0.6 + random() * 3.5;
        context.beginPath();
        for (let x = 0; x <= size; x += 16)
          context.lineTo(x, y + Math.sin((x / size) * bend + phase) * wave);
        context.stroke();
      }
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  /** 골판지와 단프라의 세로 골. u축을 따라 이어지고 v축으로 되풀이된다. */
  const flutes = ({ color, lineColor, lines, lineAlpha, specks = 0 }) => {
    const texture = toTexture(1024, (context, size) => {
      context.fillStyle = color;
      context.fillRect(0, 0, size, size);
      context.fillStyle = lineColor;
      for (let line = 0; line < lines; line++) {
        context.globalAlpha = lineAlpha * (0.7 + random() * 0.6);
        context.fillRect(0, (line / lines) * size, size, size / lines / 2);
      }
      for (let speck = 0; speck < specks; speck++) {
        context.globalAlpha = 0.05 + random() * 0.2;
        context.fillRect(
          random() * size,
          random() * size,
          2 + random() * 9,
          1 + random() * 1.5
        );
      }
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const weave = () => {
    const texture = toTexture(512, (context, size) => {
      const image = context.createImageData(size, size);
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const thread =
            Math.sin((x * Math.PI) / 4) * Math.sin((y * Math.PI) / 4);
          const value = 128 + 60 * thread + (random() - 0.5) * 90;
          image.data.set([value, value, value, 255], (y * size + x) * 4);
        }
      context.putImageData(image, 0, 0);
    });
    texture.repeat.set(3, 3);
    return texture;
  };
  const toMaterial = ({ pattern, color, ...definition }) =>
    new THREE.MeshPhysicalMaterial({
      ...(pattern === 'wood'
        ? { map: woodGrain(color, definition.lineColor) }
        : pattern === 'flute'
          ? { map: flutes({ color, ...definition }) }
          : { color }),
      ...(pattern === 'weave'
        ? { bumpMap: weave(), bumpScale: definition.bumpScale }
        : {}),
      ...(definition.opacity
        ? {
            transparent: true,
            opacity: definition.opacity,
            side: THREE.DoubleSide,
            depthWrite: false,
          }
        : {}),
      roughness: definition.roughness,
      metalness: definition.metalness ?? 0,
      clearcoat: definition.clearcoat ?? 0,
      clearcoatRoughness: 0.25,
      sheen: definition.sheen ?? 0,
      sheenRoughness: 0.6,
      sheenColor: '#fff',
    });
  const paints = Object.fromEntries(
    Object.entries(materials).map(([tone, definition]) => [
      tone,
      toMaterial(definition),
    ])
  );

  /** 무늬가 부품 크기에 따라 늘어나지 않게 m 단위로 입힌다. 나뭇결은 긴 쪽을, upright는 높이를 따른다. */
  const mapByMetres = (source, size, upright) => {
    const geometry = source.index ? source.toNonIndexed() : source;
    const { position, normal } = geometry.attributes;
    const uv = new Float32Array(position.count * 2);
    const offset = [random() * 3, random() * 3];
    for (let index = 0; index < position.count; index++) {
      const facing = [0, 1, 2].map(axis =>
        Math.abs(normal.getComponent(index, axis))
      );
      const face = facing.indexOf(Math.max(...facing));
      const [along, across] = [0, 1, 2]
        .filter(axis => axis !== face)
        .sort((a, b) =>
          upright && face !== 1
            ? Number(b === 1) - Number(a === 1)
            : size[b] - size[a]
        );
      uv[index * 2] = position.getComponent(index, along) + offset[0];
      uv[index * 2 + 1] =
        position.getComponent(index, across) * 1.6 + offset[1];
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geometry;
  };

  const shapeOf = ({ size, tone, roundAxis, hole, tilt }) => {
    if (hole) {
      // 둥근 타이어. 반지름 방향 두께와 폭이 달라 축 방향으로 늘린다.
      const outer = size[1] / 2;
      const tube = (outer - hole) / 2;
      const geometry = new THREE.TorusGeometry(outer - tube, tube, 24, 96);
      geometry.scale(1, 1, size[roundAxis] / (tube * 2));
      if (roundAxis === 0) geometry.rotateY(Math.PI / 2);
      return { geometry, dimensions: size };
    }
    const outer = tilt
      ? [0, 1, 2].map(axis =>
          axis === tilt.axis
            ? size[axis]
            : axis === 1
              ? tilt.thickness
              : tilt.length
        )
      : size;
    const dimensions = outer.map(value => Math.max(value - inset, value * 0.8));
    if (roundAxis !== undefined) {
      const geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 96);
      if (roundAxis === 0) geometry.rotateZ(Math.PI / 2);
      if (roundAxis === 2) geometry.rotateX(Math.PI / 2);
      return { geometry: geometry.scale(...dimensions), dimensions };
    }
    const corner = Math.min(
      materials[tone].corner,
      Math.min(...dimensions) * 0.42
    );
    return {
      geometry: new RoundedBoxGeometry(...dimensions, 6, corner),
      dimensions,
    };
  };

  const scene = new THREE.Scene();
  const corners = [];
  for (const { center, size, tone, roundAxis, hole, tilt } of parts) {
    const { geometry, dimensions } = shapeOf({
      size,
      tone,
      roundAxis,
      hole,
      tilt,
    });
    const mesh = new THREE.Mesh(
      mapByMetres(geometry, dimensions, materials[tone].upright),
      paints[tone]
    );
    // 옆에서 본 기울기라 축이 가로면 깊이·높이 면에서, 깊이면 가로·높이 면에서 돌린다.
    if (tilt?.axis === 0) mesh.rotation.x = -tilt.angle;
    if (tilt?.axis === 2) mesh.rotation.z = tilt.angle;
    mesh.position.set(...center);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    for (const x of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const z of [-0.5, 0.5])
          corners.push(
            new THREE.Vector3(
              center[0] + x * size[0],
              center[1] + y * size[1],
              center[2] + z * size[2]
            )
          );
  }

  const bounds = new THREE.Box3().setFromPoints(corners);
  const middle = bounds.getCenter(new THREE.Vector3());
  const extent = bounds.getSize(new THREE.Vector3());
  const radius = extent.length() / 2;

  // 바닥은 그림자만 남기고, 카드 끝에서 잘리지 않게 멀어질수록 지운다.
  const floorMaterial = new THREE.ShadowMaterial({
    color: '#2a2622',
    opacity: 0.62,
  });
  floorMaterial.onBeforeCompile = shader => {
    const fadeFrom = Math.max(extent.x, extent.z) / 2;
    shader.uniforms.fade = {
      value: new THREE.Vector4(
        middle.x,
        middle.z,
        fadeFrom * 0.75,
        fadeFrom + radius * 0.42
      ),
    };
    shader.vertexShader = shader.vertexShader.replace(
      'void main() {',
      `varying vec2 vFloor;
      void main() {
        vFloor = (modelMatrix * vec4(position, 1.0)).xz;`
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'varying vec2 vFloor; uniform vec4 fade; void main() {'
      )
      .replace(
        /}\s*$/,
        'gl_FragColor.a *= 1.0 - smoothstep(fade.z, fade.w, length(vFloor - fade.xy)); }'
      );
  };
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 12, radius * 12),
    floorMaterial
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(middle.x, bounds.min.y + 0.004, middle.z);
  floor.receiveShadow = true;
  scene.add(floor);

  const light = new THREE.DirectionalLight();
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = radius * 0.0025;
  Object.assign(light.shadow.camera, {
    left: -radius * 1.6,
    right: radius * 1.6,
    top: radius * 1.6,
    bottom: -radius * 1.6,
    near: 0.01,
    far: radius * 8,
  });
  light.target.position.copy(middle);
  scene.add(light, light.target);

  const yaw = THREE.MathUtils.degToRad(options.yawDegrees);
  const pitch = THREE.MathUtils.degToRad(options.pitchDegrees);
  const camera = new THREE.OrthographicCamera();
  camera.position
    .set(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch)
    )
    .multiplyScalar(20)
    .add(middle);
  camera.lookAt(middle);
  camera.updateMatrixWorld();
  const view = new THREE.Box3().setFromPoints(
    corners.map(corner =>
      corner.clone().applyMatrix4(camera.matrixWorldInverse)
    )
  );
  const viewSize = view.getSize(new THREE.Vector3());
  const viewCenter = view.getCenter(new THREE.Vector3());
  const usable = 1 - options.margin * 2;
  const unitsPerPixel = Math.max(
    viewSize.x / (width * usable),
    viewSize.y / (height * usable),
    options.minUnitsPerPixel ?? 0
  );
  camera.left = viewCenter.x - (width * unitsPerPixel) / 2;
  camera.right = viewCenter.x + (width * unitsPerPixel) / 2;
  camera.top = viewCenter.y + (height * unitsPerPixel) / 2;
  camera.bottom = viewCenter.y - (height * unitsPerPixel) / 2;
  camera.near = 0.1;
  camera.far = 60;
  camera.updateProjectionMatrix();

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const bufferWidth = Math.round(width * supersample);
  const bufferHeight = Math.round(height * supersample);
  renderer.setSize(bufferWidth, bufferHeight, false);
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(
    new RoomEnvironment(),
    0.03
  ).texture;
  scene.environmentIntensity = 0.32;

  const frame = new THREE.WebGLRenderTarget(bufferWidth, bufferHeight, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const total = new THREE.WebGLRenderTarget(bufferWidth, bufferHeight, {
    type: THREE.FloatType,
  });
  const toPass = (body, settings) =>
    new THREE.ShaderMaterial({
      uniforms: { image: { value: null } },
      vertexShader: `varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `uniform sampler2D image; varying vec2 vUv;
        void main() { vec4 color = texture2D(image, vUv); ${body} }`,
      depthTest: false,
      depthWrite: false,
      ...settings,
    });
  const accumulate = toPass(`gl_FragColor = color / ${samples.toFixed(1)};`, {
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  // 바닥 그림자가 그림 끝에서 잘리지 않게 여백에서 지운다. 짐은 margin 안쪽에만 있다.
  // 밝은 곳만 눌러 흰 짐의 면이 날아가지 않게 한 뒤 sRGB로 바꾼다.
  const develop = toPass(
    `float alpha = clamp(color.a, 0.0, 1.0);
    vec3 tone = alpha > 0.0 ? color.rgb / alpha : vec3(0.0);
    tone = tone / (1.0 + max(vec3(0.0), tone - 0.75) * 0.55);
    tone = mix(
      tone * 12.92,
      1.055 * pow(max(tone, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055,
      step(0.0031308, tone)
    );
    vec2 edge = min(vUv, 1.0 - vUv);
    alpha *= smoothstep(0.0, ${options.margin.toFixed(3)}, min(edge.x, edge.y));
    gl_FragColor = vec4(clamp(tone, 0.0, 1.0) * alpha, alpha);`,
    { blending: THREE.NoBlending }
  );
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), accumulate);
  const screenScene = new THREE.Scene().add(screen);
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  renderer.setRenderTarget(total);
  renderer.clear();
  const keyDirection = new THREE.Vector3(-0.55, 1.15, 0.75).normalize();
  const skyCount = samples / 2;
  for (let index = 0; index < samples; index++) {
    const direction = new THREE.Vector3();
    if (index % 2 === 0) {
      // 앞 왼쪽 위의 넓고 따뜻한 조명.
      direction
        .set(random() - 0.5, random() - 0.5, random() - 0.5)
        .multiplyScalar(0.55)
        .add(keyDirection)
        .normalize();
      light.color.set('#fff3e2');
      light.intensity = 3.3;
    } else {
      // 사방에서 오는 옅고 찬 하늘빛.
      const order = (index - 1) / 2;
      const spread = Math.sqrt((order + random()) / skyCount);
      const angle = order * 2.39996;
      direction.set(
        spread * Math.cos(angle),
        Math.sqrt(1 - spread * spread) + 0.18,
        spread * Math.sin(angle)
      );
      light.color.set('#eaf1ff');
      light.intensity = 3.1;
    }
    light.position.copy(middle).addScaledVector(direction, radius * 4);
    camera.setViewOffset(
      bufferWidth,
      bufferHeight,
      random() - 0.5,
      random() - 0.5,
      bufferWidth,
      bufferHeight
    );
    renderer.setRenderTarget(frame);
    renderer.clear();
    renderer.render(scene, camera);
    accumulate.uniforms.image.value = frame.texture;
    renderer.setRenderTarget(total);
    renderer.render(screenScene, screenCamera);
  }
  screen.material = develop;
  develop.uniforms.image.value = total.texture;
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(screenScene, screenCamera);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(renderer.domElement, 0, 0, width, height);
  renderer.dispose();
  renderer.forceContextLoss();
  return canvas.toDataURL('image/webp', options.quality);
}
