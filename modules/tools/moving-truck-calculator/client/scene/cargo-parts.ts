import { getCargoMaterials, type CargoMaterial } from './cargo-materials.ts';
import type { ShapeTone } from './item-shape.ts';
import type { SceneUnit, Vector } from './scene-model.ts';
import { smoothParts, type SmoothPart } from './smooth-parts.ts';

/** 화장대 거울처럼 모양의 색 구분만으로는 가려낼 수 없는 부분을 더한다. */
export type CargoTone = ShapeTone | 'mirror';
export type CargoPart = SmoothPart<CargoTone>;

/** 맞닿은 짐의 면이 겹쳐 깜박이지 않게 안쪽으로 줄이는 폭(m). */
export const CARGO_INSET = 0.006;
/** 바구니는 얇은 벽과 테두리 사이로 바닥이 비치지 않게 조금 겹친다. */
export const CRATE_INSET = -0.004;

type UnitLook = Pick<
  SceneUnit,
  'itemId' | 'shape' | 'box' | 'axes' | 'parts' | 'colorIndex'
>;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 화장대 거울은 서랍과 같은 밝은 부분이다. 서랍은 앞에, 거울은 뒤에 있어 앞뒤로 가려낸다. */
function markMirror(parts: CargoPart[]): CargoPart[] {
  const depths = parts.flatMap(({ center, size }) => [
    center[2] - size[2] / 2,
    center[2] + size[2] / 2,
  ]);
  const middle = (Math.min(...depths) + Math.max(...depths)) / 2;
  return parts.map(part =>
    part.tone === 'light' && part.center[2] < middle
      ? { ...part, tone: 'mirror' }
      : part
  );
}

/** 종이 상자의 테이프를 앞면까지 접어 내려 붙인다. */
function wrapTape([body, tape]: CargoPart[]): CargoPart[] {
  const thickness = 0.003;
  const tail = Math.min(0.07, body.size[1] * 0.4);
  const top = body.center[1] + (body.size[1] - CARGO_INSET) / 2;
  const front = body.center[2] + (body.size[2] - CARGO_INSET) / 2;
  const [x] = tape.center;
  // 테이프 폭은 상자 크기와 상관없이 같아 상자의 크기를 짐작하게 한다.
  const width = Math.min(0.05 + CARGO_INSET, body.size[0] * 0.4);
  return [
    body,
    {
      tone: 'light',
      center: [x, top + thickness / 3, body.center[2]],
      size: [width, thickness, body.size[2] + thickness],
    },
    {
      tone: 'light',
      center: [x, top - tail / 2 + thickness, front + thickness / 3],
      size: [width, tail + CARGO_INSET, thickness],
    },
  ];
}

/**
 * 바로 세워 앞을 보게 한 짐의 부품. 짐의 중심이 원점이고 축은 [가로, 높이, 깊이]다.
 * 짐 고르기 그림과 트럭 장면이 같은 부품을 그린다.
 */
export function buildCargoParts({
  shape,
  box,
  axes,
  parts,
}: Pick<UnitLook, 'shape' | 'box' | 'axes' | 'parts'>): CargoPart[] {
  const toUpright = (vector: Vector) =>
    axes.map(axis => dot(axis, vector)) as Vector;
  const smooth: CargoPart[] = smoothParts(
    parts.map(({ box: { center, size }, tone }) => ({
      tone,
      center: toUpright(
        center.map((value, axis) => value - box.center[axis]) as Vector
      ),
      size: toUpright(size).map(Math.abs) as Vector,
    }))
  );
  if (shape === 'dressingTable') return markMirror(smooth);
  if (shape === 'carton') return wrapTape(smooth);
  return smooth;
}

/** 크기 1인 도형을 부품 자리로 옮기는 값. 원기둥과 고리의 축은 자기 y축이다. */
interface SolidPart {
  form: string;
  center: Vector;
  size: Vector;
  axes: [Vector, Vector, Vector];
}

const X: Vector = [1, 0, 0];
const Y: Vector = [0, 1, 0];
const Z: Vector = [0, 0, 1];
/** 이보다 크게 둥근 모서리는 잘게 나눠야 각져 보이지 않는다(m). */
const SOFT_CORNER = 0.02;

function toSolid(part: CargoPart, inset: number, corner: number): SolidPart {
  const { center, size, roundAxis, hole, tilt } = part;
  const shrink = (value: Vector) =>
    value.map(length => Math.max(length - inset, length * 0.8)) as Vector;

  if (roundAxis !== undefined) {
    const own: SolidPart['axes'] =
      roundAxis === 0 ? [Y, X, Z] : roundAxis === 1 ? [X, Y, Z] : [X, Z, Y];
    const ownSize = own.map(axis => dot(axis, size)) as Vector;
    if (!hole)
      return { form: 'round', center, size: shrink(ownSize), axes: own };
    const ratio = (hole / (size[1] / 2)).toFixed(2);
    return { form: `ring:${ratio}`, center, size: ownSize, axes: own };
  }
  const form = corner >= SOFT_CORNER ? 'soft' : 'sharp';
  if (!tilt) return { form, center, size: shrink(size), axes: [X, Y, Z] };
  const { axis, angle, length, thickness } = tilt;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return axis === 0
    ? {
        form,
        center,
        size: shrink([size[0], thickness, length]),
        axes: [X, [0, cos, -sin], [0, sin, cos]],
      }
    : {
        form,
        center,
        size: shrink([length, thickness, size[2]]),
        axes: [[cos, sin, 0], [-sin, cos, 0], Z],
      };
}

export interface CargoGroup {
  /** 같은 도형과 재질은 한 번에 그린다. */
  key: string;
  /** `soft`·`sharp`는 모서리가 둥근 상자, `round`는 원기둥, `ring:<비율>`은 고리다. */
  form: string;
  material: CargoMaterial;
  instances: {
    /** 부품을 묶은 뒤에도 어느 짐의 것인지 찾는다. */
    unitId: string;
    /** 크기 1인 도형을 놓는 4×4 행렬. 열 우선 순서다. */
    matrix: number[];
    shade: number;
  }[];
}

interface LookPart extends SolidPart {
  key: string;
  material: CargoMaterial;
}

function toLook(unit: UnitLook): LookPart[] {
  const materials = getCargoMaterials(unit.itemId, unit.shape, unit.colorIndex);
  const inset = unit.shape === 'plasticCrate' ? CRATE_INSET : CARGO_INSET;
  return buildCargoParts(unit).map(part => {
    const material = materials[part.tone];
    const solid = toSolid(part, inset, material.corner);
    return {
      ...solid,
      material,
      key: `${solid.form}|${JSON.stringify(material)}`,
    };
  });
}

function cross(a: Vector, b: Vector): Vector {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function toMatrix({ center, size, axes }: SolidPart, unit: UnitLook): number[] {
  const toScene = (vector: Vector) =>
    [0, 1, 2].map(axis =>
      unit.axes.reduce((sum, own, index) => sum + own[axis] * vector[index], 0)
    ) as Vector;
  const [x, y, z] = axes.map(toScene);
  // 도형은 모두 좌우 대칭이라 거울상이 되면 가로축만 뒤집어 면의 앞뒤를 지킨다.
  const side = dot(cross(x, y), z) < 0 ? -1 : 1;
  const position = toScene(center);
  return [
    ...x.map(value => value * size[0] * side),
    0,
    ...y.map(value => value * size[1]),
    0,
    ...z.map(value => value * size[2]),
    0,
    ...position.map((value, axis) => value + unit.box.center[axis]),
    1,
  ];
}

export function groupCargo(
  units: (UnitLook & Pick<SceneUnit, 'unitId' | 'shade'>)[]
): CargoGroup[] {
  const looks = new Map<string, LookPart[]>();
  const groups = new Map<string, CargoGroup>();
  for (const unit of units) {
    // 같은 박스가 수백 개여도 모양은 한 번만 만든다.
    const lookKey = [
      unit.itemId,
      unit.shape,
      unit.shape === 'crate' ? unit.colorIndex : '',
      ...unit.axes.map(axis =>
        Math.round(Math.abs(dot(axis, unit.box.size)) * 1e4)
      ),
    ].join('|');
    let look = looks.get(lookKey);
    if (!look) {
      look = toLook(unit);
      looks.set(lookKey, look);
    }
    for (const part of look) {
      let group = groups.get(part.key);
      if (!group) {
        const { key, form, material } = part;
        group = { key, form, material, instances: [] };
        groups.set(key, group);
      }
      group.instances.push({
        unitId: unit.unitId,
        matrix: toMatrix(part, unit),
        shade: unit.shade,
      });
    }
  }
  return [...groups.values()];
}
