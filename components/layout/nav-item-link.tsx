import type { ComponentProps } from 'react';
import Link from 'next/link';
import type { NavItem } from './nav-config';

interface NavItemLinkProps extends Omit<ComponentProps<'a'>, 'href'> {
  item: NavItem;
  /** 지금 화면이 독립 레이아웃일 때 켠다. 어디로 가든 문서 전체를 새로 연다. */
  fromStandaloneLayout?: boolean;
}

/** 루트 레이아웃이 바뀌는 이동은 스크립트 격리를 위해 문서 전체를 새로 연다. */
export function NavItemLink({
  item,
  fromStandaloneLayout = false,
  ...props
}: NavItemLinkProps) {
  if (fromStandaloneLayout || item.hasStandaloneLayout) {
    return <a href={item.href} {...props} />;
  }
  return <Link href={item.href} prefetch={item.prefetch} {...props} />;
}
