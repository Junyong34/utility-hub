import { BOX_PRESETS } from './items.ts';
import type {
  EstimateRule,
  ItemDefinition,
  Orientation,
  SourceRef,
} from './types.ts';

const CHECKED_ON = '2026-12-24';

/** 사람이 손을 뻗어 쌓는 높이로 잡은 가정. 천장까지 채우는 이사보다 낮다. */
const MAX_BOX_STACK_MM = 1500;

/** 업체 안내의 권장 상한을 기본값으로, 더 무거운 안내를 보수값으로 쓴다. */
const BOX_WEIGHT = { defaultGrams: 15_000, conservativeGrams: 20_000 };

const BOX_SOURCES: SourceRef[] = [
  {
    kind: 'operational',
    title: '용달이사 참 잘하는집 포장 안내',
    url: 'https://xn--oo5bs5h.com/tips/?idx=54',
    checkedOn: CHECKED_ON,
    note: '박스당 15kg을 넘지 않게 담으라고 안내한다.',
  },
  {
    kind: 'operational',
    title: 'Packlinx 이사박스 사이즈 안내',
    url: 'https://www.packlinx.com/guides/%EC%9D%B4%EC%82%AC%EB%B0%95%EC%8A%A4-%EC%82%AC%EC%9D%B4%EC%A6%88-%EA%B7%9C%EA%B2%A9',
    checkedOn: CHECKED_ON,
    note: '권장 무게 15~20kg. 같은 높이의 박스를 천장까지 쌓을 수 있다고 안내한다. 단수는 적혀 있지 않아 높이 1.5m까지로 가정했다.',
  },
];

/** 이사업체의 답을 받기 전까지 쓰는 박스 무게와 적층 단수. */
export const ESTIMATES: EstimateRule[] = BOX_PRESETS.map(({ id, size }) => ({
  variantId: id,
  weight: BOX_WEIGHT,
  stacking: {
    maxLayers: Math.max(1, Math.floor(MAX_BOX_STACK_MM / size.heightMm)),
    maxUnitWeightGrams: BOX_WEIGHT.conservativeGrams,
  },
  paddingMm: null,
  sources: BOX_SOURCES,
}));

interface PoseEstimate {
  orientations: Orientation[];
  source: SourceRef;
}

/** 제조사가 아니라 이사업체의 일반 안내로 추정한 자세. 품목의 모든 규격에 적용한다. */
const POSE_ESTIMATES: Record<string, PoseEstimate> = {
  mattress: {
    orientations: ['dhw', 'hdw'],
    source: {
      kind: 'operational',
      title: 'PODS 매트리스 운반 안내',
      url: 'https://www.pods.com/blog/moving-a-mattress',
      checkedOn: CHECKED_ON,
      note: '옆으로 세워 벽에 붙여 싣는다. 메모리폼과 하이브리드는 눕혀 실으라고 안내한다.',
    },
  },
  bookcase: {
    orientations: ['whd', 'hwd', 'dhw', 'hdw'],
    source: {
      kind: 'operational',
      title: 'Miracle Movers 책장 운반 안내',
      url: 'https://www.miraclemoversfla.com/moving-bookshelves-and-bookcases-without-damage/',
      checkedOn: CHECKED_ON,
      note: '책을 비우고 옆면이나 뒷면을 바닥에 대고 옮긴다.',
    },
  },
  wardrobe: {
    orientations: ['whd', 'hwd'],
    source: {
      kind: 'operational',
      title: 'Maxmove 옷장 운송 안내',
      url: 'https://maxmove.com/en/transport/kleiderschrank',
      checkedOn: CHECKED_ON,
      note: '높은 옷장은 뒷면을 바닥에 대고 눕히거나 분해해 싣는다. 세워 싣는 업체도 있다.',
    },
  },
};

function addPoses<T extends { orientations: Orientation[] }>(
  piece: T,
  orientations: Orientation[]
): T & { estimatedOrientations: Orientation[] } {
  const added = orientations.filter(
    orientation => !piece.orientations.includes(orientation)
  );
  return {
    ...piece,
    orientations: [...piece.orientations, ...added],
    estimatedOrientations: added,
  };
}

export function withEstimatedPoses(items: ItemDefinition[]): ItemDefinition[] {
  return items.map(item => {
    if (!Object.hasOwn(POSE_ESTIMATES, item.id)) return item;
    const { orientations, source } = POSE_ESTIMATES[item.id];
    return {
      ...item,
      variants: item.variants.map(variant => ({
        ...addPoses(variant, orientations),
        parts: variant.parts?.map(part => addPoses(part, orientations)) ?? null,
        sources: [...variant.sources, source],
      })),
    };
  });
}
