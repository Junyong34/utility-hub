import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import type { TruckSceneProps } from '../contracts.ts';

/** 화면에 들어오기 조금 전부터 그려 스크롤할 때 빈 장면이 보이지 않게 한다. */
const NEAR_MARGIN = '160px';

const loadScene = () => import('../scene/TruckScene.tsx');

/** 곧 볼 장면의 코드를 먼저 받는다. 실패하면 장면을 열 때 다시 받는다. */
export function preloadScene() {
  loadScene().catch(() => {});
}

class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * 3D 장면을 언제 받고 언제 그릴지 정한다. 처음 화면에 들어올 때 코드를 받고,
 * 화면 밖이거나 장면에 줄 값이 그대로면 그리지 않는다. 받기·그리기 실패는
 * 모두 onUnavailable로 알리며, 다시 마운트하면 처음부터 시도한다.
 */
export function SceneHost({
  onSelectUnit,
  onShowList,
  onUnavailable,
  ...content
}: Omit<TruckSceneProps, 'visible'>) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [Scene, setScene] = useState<ComponentType<TruckSceneProps> | null>(
    null
  );

  // 부모가 다시 렌더해도 장면에는 같은 함수를 넘긴다.
  const latest = useRef({ onSelectUnit, onShowList, onUnavailable });
  useLayoutEffect(() => {
    latest.current = { onSelectUnit, onShowList, onUnavailable };
  });
  const selectUnit = useCallback(
    (unitId: string | null) => latest.current.onSelectUnit(unitId),
    []
  );
  const showList = useCallback(
    (slot: number) => latest.current.onShowList(slot),
    []
  );
  const reportUnavailable = useCallback(
    () => latest.current.onUnavailable(),
    []
  );

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new IntersectionObserver(
      entries => {
        const isIntersecting = entries.at(-1)?.isIntersecting ?? false;
        setVisible(isIntersecting);
        if (isIntersecting) setSeen(true);
      },
      { rootMargin: NEAR_MARGIN }
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    let active = true;
    loadScene().then(
      ({ TruckScene }) => {
        if (active) setScene(() => TruckScene);
      },
      () => {
        if (active) reportUnavailable();
      }
    );
    return () => {
      active = false;
    };
  }, [reportUnavailable, seen]);

  return (
    <div
      ref={frameRef}
      data-testid="truck-scene"
      className="min-w-0 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col"
    >
      {Scene ? (
        <SceneErrorBoundary onError={reportUnavailable}>
          <Scene
            {...content}
            visible={visible}
            onSelectUnit={selectUnit}
            onShowList={showList}
            onUnavailable={reportUnavailable}
          />
        </SceneErrorBoundary>
      ) : (
        <p
          role={seen ? 'status' : undefined}
          className="grid min-h-[15rem] place-items-center text-sm text-muted-foreground xl:flex-1"
        >
          3D를 준비하고 있어요
        </p>
      )}
    </div>
  );
}
