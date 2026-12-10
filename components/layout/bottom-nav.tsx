'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS } from './nav-config';
import { FloatingShareButton } from '@/shared/client/floating-share-button';
import {
  hasOwnTabBar,
  isNavRouteActive,
} from '@/shared/domain/app-shell-routes';

export function BottomNav() {
  const pathname = usePathname();

  // 플래너처럼 자체 탭바를 그리는 경로에서는 사이트 하단 메뉴를 숨긴다.
  if (hasOwnTabBar(pathname)) return null;

  return (
    <nav className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4">
      {/* 메인 네비게이션 바 */}
      <div className="flex items-center gap-0 rounded-lg border border-hairline-soft bg-canvas/92 px-2 py-2 shadow-card backdrop-blur-xl dark:bg-card/92">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon!;
          const isActive = isNavRouteActive(pathname, item.href);

          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 w-[52px] rounded-md py-2 transition-all duration-300 ${
                isActive
                  ? 'text-primary shadow-md'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {/* 배경 애니메이션 */}
              {isActive && (
                <span
                  className="absolute inset-0 rounded-md bg-primary/10 animate-scale-in"
                  style={{
                    animation: 'scaleIn 0.3s ease-out forwards',
                  }}
                />
              )}

              {/* 아이콘 및 텍스트 (relative로 배경 위에 표시) */}
              <Icon
                className={`h-5 w-5 relative z-10 transition-colors duration-300 ${isActive ? 'stroke-primary stroke-[2.5]' : ''}`}
              />
              <span className="text-[9px] font-medium leading-tight relative z-10">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>

      {/* 공유하기 버튼 (분리된 원형 버튼) - FloatingShareButton 사용 */}
      <FloatingShareButton className="static" />
    </nav>
  );
}
