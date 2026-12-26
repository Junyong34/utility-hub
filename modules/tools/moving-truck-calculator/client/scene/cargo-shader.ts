import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshDepthMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  PMREMGenerator,
  RGBADepthPacking,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
  type Texture,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { createCargoGeometry } from './cargo-geometry.ts';
import type { CargoMaterial } from './cargo-materials.ts';
import type { CargoGroup } from './cargo-parts.ts';
import {
  createRandom,
  drawFlutes,
  drawWeave,
  drawWoodGrain,
} from './material-textures.ts';

/** 무늬가 부품 크기에 따라 늘어나지 않게 m 단위로 입힌다. 나뭇결은 긴 쪽을, 골은 높이를 따른다. */
const VERTEX_UV = /* glsl */ `
  vec3 cargoSize = vec3(
    length(instanceMatrix[0].xyz),
    length(instanceMatrix[1].xyz),
    length(instanceMatrix[2].xyz)
  );
  bool isBox = face < 2.5;
  float cargoCorner = isBox
    ? min(cargoRadius, min(cargoSize.x, min(cargoSize.y, cargoSize.z)) * 0.42)
    : 0.0;
  vec3 metres = position * (cargoSize * 0.5 - cargoCorner) + normal * cargoCorner;
  #if defined( USE_MAP ) || defined( USE_BUMPMAP )
    int facing = int(mod(face + 0.5, 3.0));
    int first = facing == 0 ? 1 : 0;
    int second = facing == 2 ? 1 : 2;
    #ifdef CARGO_UPRIGHT
      bool isSwapped = facing == 2;
    #else
      bool isSwapped = cargoSize[second] > cargoSize[first];
    #endif
    float cargoId = float(gl_InstanceID);
    vec2 cargoUv = vec2(
      metres[isSwapped ? second : first],
      metres[isSwapped ? first : second] * 1.6
    ) + fract(cargoId * vec2(0.618034, 0.754878)) * 3.0;
    #ifdef USE_MAP
      vMapUv = (mapTransform * vec3(cargoUv, 1.0)).xy;
    #endif
    #ifdef USE_BUMPMAP
      vBumpMapUv = (bumpMapTransform * vec3(cargoUv, 1.0)).xy;
    #endif
  #endif
`;

function applyCargoShape(
  material: Material,
  { corner, upright }: CargoMaterial
): void {
  if (upright) material.defines = { ...material.defines, CARGO_UPRIGHT: '' };
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.cargoRadius = { value: corner };
    shader.vertexShader = shader.vertexShader
      .replace(
        'void main() {',
        'attribute float face;\nuniform float cargoRadius;\nvoid main() {'
      )
      .replace('#include <uv_vertex>', VERTEX_UV)
      // three.js가 인스턴스 크기로 법선을 고치므로 상자는 그만큼 미리 곱해 둔다.
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 objectNormal = isBox ? normal * cargoSize : normal;'
      )
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = metres / cargoSize;'
      );
    // 트럭과 함께 받는 주변광을 줄여 그림만큼 그림자를 살리고,
    // 밝은 곳만 눌러 흰 짐의 면이 날아가지 않게 한다.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse *= 0.68;'
      )
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight /= 1.0 + max(vec3(0.0), outgoingLight - 0.75) * 0.55;
      #include <opaque_fragment>`
      );
  };
}

export interface CargoPaint {
  surface: MeshStandardMaterial;
  /** 둥근 모서리까지 같은 모양으로 그림자를 만든다. */
  shadow: MeshDepthMaterial;
}

/** 도형, 무늬, 재질을 한 번만 만들어 장면을 여는 동안 다시 쓴다. */
class CargoKit {
  private readonly geometries = new Map<string, BufferGeometry>();
  private readonly paints = new Map<CargoGroup['key'], CargoPaint>();
  private readonly environment: Texture;
  private weave: Texture | null = null;

  constructor(renderer: WebGLRenderer) {
    const generator = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.environment = generator.fromScene(room, 0.03).texture;
    room.dispose();
    generator.dispose();
  }

  geometry(form: string): BufferGeometry {
    let geometry = this.geometries.get(form);
    if (!geometry) {
      geometry = createCargoGeometry(form);
      this.geometries.set(form, geometry);
    }
    return geometry;
  }

  paint(definition: CargoMaterial): CargoPaint {
    const key = JSON.stringify(definition);
    let paint = this.paints.get(key);
    if (!paint) {
      paint = this.createPaint(definition);
      this.paints.set(key, paint);
    }
    return paint;
  }

  private createPaint(definition: CargoMaterial): CargoPaint {
    const { pattern, color, roughness, metalness = 0, opacity } = definition;
    const map =
      pattern === 'wood'
        ? toColorTexture(drawWoodGrain(definition, createRandom()))
        : pattern === 'flute'
          ? toColorTexture(drawFlutes(definition, createRandom()))
          : null;
    const surface = new MeshStandardMaterial({
      color: map ? '#ffffff' : color,
      map,
      // 광택 층(clearcoat)은 겹쳐 그리지 않고 표면을 매끄럽게 해 비슷하게 낸다.
      roughness: roughness * (1 - (definition.clearcoat ?? 0) * 0.35),
      metalness,
      envMap: this.environment,
      envMapIntensity: 0.32,
      ...(pattern === 'weave'
        ? { bumpMap: this.getWeave(), bumpScale: definition.bumpScale }
        : {}),
      ...(opacity
        ? { transparent: true, opacity, side: DoubleSide, depthWrite: false }
        : {}),
    });
    const shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    applyCargoShape(surface, definition);
    applyCargoShape(shadow, definition);
    return { surface, shadow };
  }

  private getWeave(): Texture {
    if (!this.weave) {
      this.weave = toTexture(drawWeave(createRandom()));
      this.weave.repeat.set(3, 3);
    }
    return this.weave;
  }
}

function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function toColorTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = toTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** 캔버스를 닫으면 WebGL 컨텍스트와 함께 버려지므로 따로 정리하지 않는다. */
const kits = new WeakMap<WebGLRenderer, CargoKit>();

export function getCargoKit(renderer: WebGLRenderer): CargoKit {
  let kit = kits.get(renderer);
  if (!kit) {
    kit = new CargoKit(renderer);
    kits.set(renderer, kit);
  }
  return kit;
}

/** 같은 행의 이웃을 구분하는 옅은 명도 차이. */
export const toShadeColor = (shade: number) =>
  new Color().setScalar(1 - shade * 0.07);
