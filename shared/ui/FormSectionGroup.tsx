'use client';

import React, { useId } from 'react';

interface FormSectionGroupProps {
  children: React.ReactNode;
  className?: string;
}

export function FormSectionGroup({
  children,
  className = '',
}: FormSectionGroupProps) {
  return (
    <div
      className={`rounded-lg border border-input/50 bg-gradient-to-br from-primary/2 to-transparent p-4 space-y-4 ${className}`}
    >
      {children}
    </div>
  );
}

interface FormFieldGroupProps {
  label: string;
  /** 입력이 하나면 그 입력의 id. 비우면 여러 선택지를 묶는 그룹 이름이 된다. */
  htmlFor?: string;
  children: React.ReactNode;
  description?: string;
  icon?: React.ReactNode;
}

export function FormFieldGroup({
  label,
  htmlFor,
  children,
  description,
  icon,
}: FormFieldGroupProps) {
  const labelId = useId();
  const labelClassName = 'text-sm font-semibold text-foreground';

  return (
    <div
      className="space-y-2"
      {...(htmlFor ? {} : { role: 'group', 'aria-labelledby': labelId })}
    >
      <div className="flex items-center gap-2">
        {icon && <span className="text-primary-text">{icon}</span>}
        {htmlFor ? (
          <label htmlFor={htmlFor} className={labelClassName}>
            {label}
          </label>
        ) : (
          <span id={labelId} className={labelClassName}>
            {label}
          </span>
        )}
      </div>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
      {children}
    </div>
  );
}
