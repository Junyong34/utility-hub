'use client';

import {
  listenForPopupBack,
  registerPopup,
} from '@/shared/client/popup-history';
import { DismissOnBackContext } from '@/shared/ui/use-dismiss-on-back';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useLayoutEffect, useState } from 'react';

/**
 * React Query Provider
 * 클라이언트 사이드 데이터 페칭과 캐싱을 한 곳에서 관리합니다.
 *
 * SSR에서 클라이언트로 넘어온 컴포넌트에서도
 * 동일한 캐시 정책을 재사용할 수 있도록 최상위 레벨에서 QueryClient를 제공합니다.
 */
export function Providers({ children }: { children: ReactNode }) {
  // Chrome은 window의 popstate를 등록 순서대로 전달하므로 페이지 복원보다 먼저 구독한다.
  useLayoutEffect(listenForPopupBack, []);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 최신성은 1분 단위로 제한하고, 화면 포커스 복원 시 자동 재요청은 끔
            staleTime: 60 * 1000, // 1분
            gcTime: 5 * 60 * 1000, // 5분 (구 cacheTime)
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DismissOnBackContext value={registerPopup}>
        {children}
      </DismissOnBackContext>
    </QueryClientProvider>
  );
}
