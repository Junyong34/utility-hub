import {
  Color,
  DataTexture,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  type BufferGeometry,
} from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { DOLL_IDS, type DollId } from '../../domain/dolls.ts';

/** scripts/claw-machine/bake-dolls.mjs가 만든 파일 */
const MODEL_URL = '/models/claw-machine-game/dolls.glb';

export interface DollModels {
  geometries: Readonly<Record<DollId, BufferGeometry>>;
  /** 꼭짓점을 정수로 담아 두어서 그릴 때 이만큼 줄인다. */
  unit: number;
}

let loading: Promise<DollModels> | null = null;

export function loadDollModels(): Promise<DollModels> {
  loading ??= new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(MODEL_URL)
    .then(({ scene }) => {
      const meshes = DOLL_IDS.map(id => {
        const mesh = scene.getObjectByName(id);
        if (!(mesh instanceof Mesh)) throw new Error(`인형 모델 없음: ${id}`);
        return mesh;
      });
      return {
        geometries: Object.fromEntries(
          meshes.map(mesh => [mesh.name, mesh.geometry])
        ) as Record<DollId, BufferGeometry>,
        unit: meshes[0].scale.x,
      };
    })
    .catch(error => {
      loading = null;
      throw error;
    });
  return loading;
}

const NOISE_SIZE = 64;

function createNoise(): DataTexture {
  const data = Uint8Array.from({ length: NOISE_SIZE ** 2 * 4 }, () =>
    Math.floor(Math.random() * 256)
  );
  const texture = new DataTexture(data, NOISE_SIZE, NOISE_SIZE);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * 봉제 천 재질. 가장자리를 밝혀 보송한 털을 흉내 내고, 결은 작은 무늬 한 장으로 낸다.
 * 색의 네 번째 값이 0인 눈과 코는 반짝인다.
 */
export function createPlushMaterial(unit: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
  });
  const noise = createNoise();
  material.onBeforeCompile = shader => {
    shader.uniforms.noiseMap = { value: noise };
    shader.uniforms.fuzzColor = { value: new Color('#fff1dc') };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvRest = position * ${unit.toFixed(8)};`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRest;
uniform sampler2D noiseMap;
uniform vec3 fuzzColor;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = mix(0.18, roughness, vColor.a);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
vec3 grain = texture2D(noiseMap, vRest.xy * 0.9 + vRest.zz * vec2(0.53, 0.71)).rgb - 0.5;
normal = normalize(normal + grain * 0.22 * vColor.a);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);
diffuseColor.rgb = mix(diffuseColor.rgb, fuzzColor, rim * 0.38 * vColor.a);`
      );
  };
  return material;
}
