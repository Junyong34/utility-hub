import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeReact from 'rehype-react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { CopyButton } from '@/components/blog/CopyButton';
import { StreetView } from '@/modules/street-view/client';
import type { BlogTocItem } from '@/lib/blog/types';
import type { ReactNode } from 'react';

/**
 * 마크다운을 React 컴포넌트로 변환하는 프로세서
 * rehype-pretty-code를 사용하여 코드 하이라이팅 제공
 */

// 텍스트를 ID로 변환하는 헬퍼 함수
function generateId(text: ReactNode): string {
  return String(text)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-가-힣]/g, '');
}

// 코드 블록 커스텀 컴포넌트
function Pre({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) {
  // children에서 텍스트 추출
  const extractText = (node: unknown): string => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(extractText).join('');
    if (
      node &&
      typeof node === 'object' &&
      'props' in node &&
      node.props &&
      typeof node.props === 'object' &&
      'children' in node.props
    ) {
      return extractText(node.props.children);
    }
    return '';
  };

  const textContent = extractText(children);

  return (
    <div className="relative group">
      <pre {...props}>{children}</pre>
      {textContent && <CopyButton text={textContent} />}
    </div>
  );
}

// 링크 컴포넌트
function Link({
  href,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={href}
      target={href?.startsWith('http') ? '_blank' : undefined}
      rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
      {...props}
    >
      {children}
    </a>
  );
}

// 헤딩 컴포넌트들
function H1({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1 className="scroll-mt-20" id={generateId(children)} {...props}>
      {children}
    </h1>
  );
}

function H2({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className="scroll-mt-20" id={generateId(children)} {...props}>
      {children}
    </h2>
  );
}

function H3({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className="scroll-mt-20" id={generateId(children)} {...props}>
      {children}
    </h3>
  );
}

/**
 * 마크다운에서 헤딩(H2, H3)을 추출하여 목차 생성
 */
export function extractTableOfContents(markdown: string): BlogTocItem[] {
  const headingRegex = /^(#{2,3})\s+(.+)$/gm;
  const toc: BlogTocItem[] = [];
  let match;

  while ((match = headingRegex.exec(markdown)) !== null) {
    const level = match[1].length;
    const text = match[2].trim();
    const id = generateId(text);

    toc.push({
      id,
      text,
      level,
    });
  }

  return toc;
}

/**
 * 마크다운을 React 요소로 변환
 */
export async function processMarkdown(markdown: string) {
  const file = await unified()
    .use(remarkParse)
    // '18~23시'처럼 범위를 나타내는 물결표가 취소선으로 바뀌지 않게 한다.
    .use(remarkGfm, { singleTilde: false })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypePrettyCode, {
      theme: {
        dark: 'github-dark',
        light: 'github-light',
      },
      defaultColor: false, // CSS Variables 모드 활성화 (--shiki-light, --shiki-dark 생성)
    })
    .use(rehypeRaw)
    .use(rehypeReact, {
      Fragment,
      jsx,
      jsxs,
      components: {
        pre: Pre,
        a: Link,
        h1: H1,
        h2: H2,
        h3: H3,
        'street-view': StreetView,
      },
    })
    .process(markdown);

  return file.result;
}
