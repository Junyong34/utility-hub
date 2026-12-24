import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { MovingTruckFormProps, TruckSceneProps } from '../contracts.ts';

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

/** 화면에 들어온 뒤에만 장면을 불러온다. 모바일의 숨긴 탭에서는 불러오지 않는다. */
export function SceneView({
  Scene,
  ...props
}: TruckSceneProps & Pick<MovingTruckFormProps, 'Scene'>) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: '160px' }
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const placeholder = (
    <p className="grid min-h-72 place-items-center text-sm text-muted-foreground">
      3D를 준비하고 있어요
    </p>
  );
  return (
    <div
      ref={frameRef}
      data-testid="truck-scene"
      className="min-h-72 min-w-0 overflow-hidden rounded-lg border border-hairline bg-surface"
    >
      {seen ? (
        <SceneErrorBoundary onError={props.onUnavailable}>
          <Suspense fallback={placeholder}>
            <Scene {...props} />
          </Suspense>
        </SceneErrorBoundary>
      ) : (
        placeholder
      )}
    </div>
  );
}
