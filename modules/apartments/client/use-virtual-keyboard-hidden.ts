'use client';

import * as React from 'react';

/**
 * 모바일(1023px 이하)에서 입력 필드에 포커스가 있거나 가상 키보드로 뷰포트 높이가 줄어들 때
 * 하단 고정 바가 입력란을 가리지 않도록 숨김 여부를 반환한다.
 */
export function useVirtualKeyboardHidden(): boolean {
  const [hidden, setHidden] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const isMobile = () => window.innerWidth < 1024;
    const isTextInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    };

    const baselineHeight = window.innerHeight;

    const update = () => {
      if (!isMobile()) {
        setHidden(false);
        return;
      }

      const vv = window.visualViewport;
      const viewportShrank = vv ? baselineHeight - vv.height > 140 : false;
      setHidden(viewportShrank || isTextInputFocused());
    };

    update();
    window.addEventListener('focusin', update);
    window.addEventListener('focusout', update);
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);

    return () => {
      window.removeEventListener('focusin', update);
      window.removeEventListener('focusout', update);
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return hidden;
}
