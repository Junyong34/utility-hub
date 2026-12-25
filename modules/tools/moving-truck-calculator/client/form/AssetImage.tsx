import { Package } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';

/** 짐의 대표 그림. 이름은 옆의 글자가 알려준다. */
export function AssetImage({
  src,
  className,
}: {
  src: string | null;
  className?: string;
}) {
  if (!src)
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
  return (
    // 이미 화면 크기에 맞춘 5KB 안팎의 WebP라 변환 서버를 거치지 않는다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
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
