import { useEffect, useState, type RefObject } from 'react';

/** 스크롤 영역 안에 보이는지 알려 준다. 요소가 없으면 보이는 것으로 친다. */
export function useInView(
  element: Element | null,
  scrollContainerRef: RefObject<HTMLElement | null>
): boolean {
  const [hidden, setHidden] = useState<Element | null>(null);

  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setHidden(entry.isIntersecting ? null : element),
      { root: scrollContainerRef.current, threshold: 0.1 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, scrollContainerRef]);

  return element === null || hidden !== element;
}
