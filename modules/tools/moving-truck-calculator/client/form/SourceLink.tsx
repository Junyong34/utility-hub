import { ExternalLink } from 'lucide-react';
import type { SourceRef } from '../../domain/types.ts';

/** 규격을 확인한 페이지와 날짜. */
export function SourceLink({ source }: { source: SourceRef }) {
  return (
    <div className="text-xs leading-relaxed text-muted-foreground break-keep wrap-anywhere">
      <p>
        {source.url ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block py-1 underline underline-offset-2"
          >
            {source.title}
            <ExternalLink
              aria-hidden="true"
              className="ms-1 inline size-3 align-[-0.1em]"
            />
            <span className="sr-only"> (새 창)</span>
          </a>
        ) : (
          source.title
        )}{' '}
        <span className="whitespace-nowrap">· {source.checkedOn} 확인</span>
      </p>
      {source.note ? <p>{source.note}</p> : null}
    </div>
  );
}
