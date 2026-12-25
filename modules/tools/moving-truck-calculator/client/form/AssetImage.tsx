import { useEffect, useRef, useState } from 'react';
import { Package } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';
import { getAssetImage, type AssetImageKey } from './asset-image.ts';

/**
 * 카드 한 장쯤 앞에서 받기 시작한다. 브라우저의 지연 로딩은 화면보다 훨씬 앞서 받는다.
 * `scrollMargin`은 옆으로 넘기는 줄에 적용된다. 모르는 브라우저는 보일 때 받는다.
 */
const NEAR_OPTIONS: IntersectionObserverInit & { scrollMargin: string } = {
  rootMargin: '200px 100px',
  scrollMargin: '200px 100px',
};

const nearCallbacks = new WeakMap<Element, () => void>();
let nearObserver: IntersectionObserver | null = null;

function onceNear(element: Element, onNear: () => void): () => void {
  nearObserver ??= new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) nearCallbacks.get(target)?.();
  }, NEAR_OPTIONS);
  const observer = nearObserver;
  nearCallbacks.set(element, onNear);
  observer.observe(element);
  return () => {
    observer.unobserve(element);
    nearCallbacks.delete(element);
  };
}

/** 이미 받은 그림은 카드를 다시 만들어도 빈 칸을 거치지 않는다. */
const requested = new Set<string>();

/** 짐의 그림. 이름은 옆의 글자가 알려준다. 화면에 가까워지면 받고, 받은 뒤에는 떼지 않는다. */
export function AssetImage({
  itemId,
  variantId,
  enlarged = false,
  immediate = false,
  className,
}: AssetImageKey & {
  /** 카드보다 크게 보인다. 화소가 촘촘한 화면에서만 큰 그림을 받는다. */
  enlarged?: boolean;
  /** 첫 화면에 보이는 그림. 스크립트가 실행되기 전에 받기 시작한다. */
  immediate?: boolean;
  className?: string;
}) {
  const files = getAssetImage({ itemId, variantId });
  const small = files?.small ?? null;
  const placeholderRef = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(
    () => immediate || (small !== null && requested.has(small))
  );

  useEffect(() => {
    if (!small) return;
    if (near) {
      requested.add(small);
      return;
    }
    const placeholder = placeholderRef.current;
    if (placeholder) return onceNear(placeholder, () => setNear(true));
  }, [near, small]);

  if (!files)
    return (
      <span
        aria-hidden="true"
        className={cn(
          'grid place-items-center text-muted-foreground',
          className
        )}
      >
        <Package className="size-6" />
      </span>
    );
  if (!near)
    return (
      <span
        ref={placeholderRef}
        aria-hidden="true"
        className={cn('block', className)}
      />
    );
  return (
    // 화면 크기에 맞춘 10KB 안팎의 WebP라 변환 서버를 거치지 않는다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={files.small}
      srcSet={enlarged ? `${files.small} 2x, ${files.large} 3x` : undefined}
      alt=""
      width={320}
      height={240}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}
