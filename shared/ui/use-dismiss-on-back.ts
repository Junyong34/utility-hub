'use client';

import * as React from 'react';

type RegisterDismiss = (
  dismiss: () => void
) => (preserveHistory: boolean) => void;

export const DismissOnBackContext = React.createContext<RegisterDismiss | null>(
  null
);

export function useDismissOnBack(open: boolean, onDismiss: () => void) {
  const register = React.useContext(DismissOnBackContext);
  const dismiss = React.useEffectEvent(onDismiss);
  const preserve = React.useRef(false);

  React.useEffect(() => {
    if (!open || !register) return;
    preserve.current = false;
    const unregister = register(() => dismiss());
    return () => unregister(preserve.current);
  }, [open, register]);

  return () => {
    preserve.current = true;
  };
}

interface OpenProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function usePopupOpen(props: OpenProps) {
  const [localOpen, setLocalOpen] = React.useState(props.defaultOpen ?? false);
  const open = props.open ?? localOpen;
  function onOpenChange(next: boolean) {
    if (props.open === undefined) setLocalOpen(next);
    props.onOpenChange?.(next);
  }
  const preserveHistory = useDismissOnBack(open, () => onOpenChange(false));
  return { open, onOpenChange, preserveHistory };
}
