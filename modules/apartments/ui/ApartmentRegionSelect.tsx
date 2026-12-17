import * as React from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import {
  searchRegions,
  type RegionNode,
  type RegionSelection,
} from '../domain/region-picker.ts';

export interface ApartmentRegionSelectProps {
  disabled: boolean;
  mobile: boolean;
  sheetRef: React.RefCallback<HTMLDivElement>;
  mapMode: boolean;
  tree: RegionNode[];
  current: RegionSelection;
  openQuery: string | null;
  onOpenChange: (query: string | null) => void;
  onChoose: (selection: RegionSelection, signal: AbortSignal) => Promise<void>;
  needsSales: boolean;
  onDirectInput: () => void;
}

function districtPath(tree: RegionNode[], code: string): RegionNode[] {
  for (const node of tree) {
    if (node.selection?.districtCode === code) return [node];
    if (node.selection) continue;
    const path = districtPath(node.children, code);
    if (path.length) return [node, ...path];
  }
  return [];
}

export function ApartmentRegionSelect({
  tree,
  current,
  disabled,
  mobile,
  mapMode,
  openQuery,
  onOpenChange,
  needsSales,
  onChoose,
  onDirectInput,
  sheetRef,
}: ApartmentRegionSelectProps) {
  const path = districtPath(tree, current.districtCode);
  const active = path.at(-1);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  if (!active) return null;
  const label =
    mapMode && current.dong !== 'all'
      ? `${active.label} ${current.dong}`
      : active.label;
  const open = openQuery !== null;
  function setOpen(next: boolean) {
    onOpenChange(next ? '' : null);
  }
  const trigger = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled}
      aria-label={`지역 선택 ${label}`}
      className="h-auto min-h-9 min-w-0 flex-1 justify-start gap-2 whitespace-normal text-left transition-colors"
    >
      <MapPin data-icon="inline-start" aria-hidden="true" />
      <span className="min-w-0 flex-1 break-keep py-1 text-sm font-semibold">
        {label}
      </span>
      <ChevronDown data-icon="inline-end" aria-hidden="true" />
    </Button>
  );
  const body = open ? (
    <RegionBrowser
      tree={tree}
      current={current}
      needsSales={needsSales}
      path={path}
      initialQuery={openQuery}
      search={search}
      onChoose={onChoose}
      close={() => setOpen(false)}
      direct={() => {
        setOpen(false);
        onDirectInput();
      }}
    />
  ) : null;
  if (mobile)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          aria-describedby={undefined}
          ref={sheetRef}
          onOpenAutoFocus={event => {
            event.preventDefault();
            heading.current?.focus({ preventScroll: true });
          }}
          className="inset-x-0 top-auto bottom-0 mx-auto flex h-[min(78dvh,42rem)] max-h-[90dvh] w-full max-w-xl translate-x-0 translate-y-0 flex-col gap-0 rounded-b-none p-0 pb-[env(safe-area-inset-bottom)] sm:p-0 data-open:zoom-in-100 data-closed:zoom-out-100 motion-reduce:animate-none [&>button]:top-1 [&>button]:right-2 [&>button]:size-11 [&>button]:grid [&>button]:place-items-center"
        >
          <DialogTitle
            ref={heading}
            tabIndex={-1}
            className="px-4 py-4 outline-none"
          >
            지역 선택
          </DialogTitle>
          {body}
        </DialogContent>
      </Dialog>
    );
  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        onOpenAutoFocus={event => {
          event.preventDefault();
          search.current?.focus({ preventScroll: true });
        }}
        aria-label="지역 선택"
        className="flex max-h-[var(--radix-popover-content-available-height)] w-[min(360px,92vw)] flex-col gap-0 overflow-hidden rounded-xl p-0"
      >
        <div className="flex items-center justify-between ps-4 pe-1">
          <h2 className="text-base font-semibold">지역 선택</h2>
          <PopoverClose asChild>
            <Button size="icon-lg" variant="ghost" aria-label="닫기">
              <X aria-hidden="true" />
            </Button>
          </PopoverClose>
        </div>
        {body}
      </PopoverContent>
    </Popover>
  );
}

interface BrowserProps extends Pick<
  ApartmentRegionSelectProps,
  'tree' | 'current' | 'needsSales' | 'onChoose'
> {
  path: RegionNode[];
  initialQuery: string;
  search: React.RefObject<HTMLInputElement | null>;
  close: () => void;
  direct: () => void;
}

function RegionBrowser({
  tree,
  path,
  current,
  needsSales,
  initialQuery,
  onChoose,
  close,
  search,
  direct,
}: BrowserProps) {
  const [trail, setTrail] = React.useState(path);
  const [query, setQuery] = React.useState(initialQuery);
  const [status, setStatus] = React.useState<{
    node: RegionNode;
    error: boolean;
  } | null>(null);
  const request = React.useRef<AbortController | null>(null);
  React.useLayoutEffect(() => () => request.current?.abort(), []);
  const list = React.useRef<HTMLDivElement>(null);
  const group = trail[trail.length - 1];
  const searching = Boolean(query.trim());
  const candidates = React.useMemo(
    () => (searching ? searchRegions(tree, query) : group.children),
    [tree, query, searching, group]
  );
  const partial =
    group.total !== undefined && group.total > group.children.length;
  const hasTown = group.children.some(c => /[읍면]$/.test(c.name));
  const reset = () => {
    request.current?.abort();
    setStatus(null);
    if (list.current) list.current.scrollTop = 0;
  };
  function navigate(next: RegionNode[]) {
    reset();
    setQuery('');
    setTrail(next);
    list.current?.focus({ preventScroll: true });
  }
  function browse(node: RegionNode) {
    if (!searching) {
      navigate([...trail, node]);
      return;
    }
    const root = tree.find(
      item => item === node || item.children.includes(node)
    );
    if (node.selection)
      navigate(districtPath(tree, node.selection.districtCode));
    else if (root) navigate(root === node ? [root] : [root, node]);
  }
  async function select(node: RegionNode) {
    if (!node.selection) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus({ node, error: false });
    try {
      await onChoose(node.selection, controller.signal);
      if (!controller.signal.aborted) close();
    } catch {
      if (!controller.signal.aborted) setStatus({ node, error: true });
    }
  }
  function row(node: RegionNode, whole = false) {
    const isDistrict = node.selection?.dong === 'all';
    const isChoice = node.selection && (!isDistrict || whole || searching);
    const selected =
      node.selection?.districtCode === current.districtCode &&
      node.selection.dong === current.dong;
    const title = searching ? node.label : node.name;
    const action = isDistrict && isChoice ? ' 전체 보기' : '';
    return (
      <div key={node.label} className="flex items-center gap-1">
        <Button
          type="button"
          variant={selected ? 'secondary' : 'ghost'}
          aria-current={selected ? 'true' : undefined}
          className="h-auto min-h-11 min-w-0 flex-1 justify-start gap-2 px-3 py-2 text-left whitespace-normal transition-colors hover:bg-cream-soft"
          onClick={() => (isChoice ? void select(node) : browse(node))}
        >
          <span className="min-w-0 flex-1 break-keep">
            {title}
            {action}
          </span>
          <span className="text-xs font-normal text-muted-foreground tabular-nums">
            {node.count.toLocaleString('ko-KR')}곳
          </span>
          {selected ? <Check aria-hidden="true" /> : null}
          {!isChoice ? (
            <ChevronRight data-icon="inline-end" aria-hidden="true" />
          ) : null}
        </Button>
        {searching && isDistrict ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11"
            aria-label={`${title} 동 선택`}
            onClick={() => browse(node)}
          >
            동 선택
          </Button>
        ) : null}
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-col gap-2 px-3 pb-2">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            ref={search}
            value={query}
            aria-label="지역명 검색"
            placeholder="지역명 검색"
            className="ps-9 pe-3"
            onChange={event => {
              reset();
              setQuery(event.target.value);
            }}
            onKeyDown={event => {
              if (event.key === 'Escape' && !event.nativeEvent.isComposing)
                event.preventDefault();
              if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                list.current?.querySelector('button')?.focus();
            }}
          />
        </div>
        {!searching && tree.length > 1 ? (
          <ToggleGroup
            type="single"
            aria-label="시·도"
            value={trail[0].name}
            className="flex-wrap justify-start"
            onValueChange={value => {
              const next = tree.find(n => n.name === value);
              if (next) navigate([next]);
            }}
          >
            {tree.map(node => (
              <ToggleGroupItem
                key={node.name}
                variant="outline"
                value={node.name}
                className="min-h-11"
              >
                {node.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ) : null}
        {searching ? (
          <p className="text-xs text-muted-foreground" role="status">
            지역 검색 결과 {candidates.length}개
          </p>
        ) : (
          <nav
            aria-label="선택 경로"
            className="flex flex-wrap items-center gap-1"
          >
            {trail.map((node, i) =>
              node === group ? (
                <span key={node.label} className="px-2 text-sm font-semibold">
                  {node.name}
                </span>
              ) : (
                <React.Fragment key={node.label}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-11 px-2 underline underline-offset-4"
                    onClick={() => navigate(trail.slice(0, i + 1))}
                  >
                    {node.name}
                  </Button>
                  <ChevronRight
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </React.Fragment>
              )
            )}
            {group.selection && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ms-auto min-h-11"
                onClick={() => navigate(trail.slice(0, -1))}
              >
                {group.name.endsWith('구') ? '다른 구 선택' : '다른 지역 선택'}
              </Button>
            )}
          </nav>
        )}
        {!searching && partial ? (
          <p className="text-xs text-muted-foreground">
            {trail.length === 1
              ? `${group.name} ${group.total}개 시·군 중 ${group.children.length}곳에서 검색 가능`
              : `${group.name} · ${group.children.map(x => x.name).join(', ')}만 제공`}
          </p>
        ) : null}
        {needsSales ? (
          <p className="text-xs text-muted-foreground">
            새 지역을 선택하면 현재 조건에 필요한 실거래가를 조회해요.
          </p>
        ) : null}
        {status ? (
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-surface p-2">
            <span
              role={status.error ? 'alert' : 'status'}
              className="min-w-32 flex-1 text-sm"
            >
              {status.node.label} 단지를{' '}
              {status.error ? '불러오지 못했어요.' : '불러오는 중…'}
            </span>
            {status.error ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void select(status.node)}
              >
                다시 시도
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={close}>
              취소
            </Button>
          </div>
        ) : null}
      </div>
      <div
        ref={list}
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto lg:max-h-[52dvh] lg:flex-auto overscroll-contain border-t border-hairline-soft p-2 outline-none"
      >
        {!searching && group.selection ? row(group, true) : null}
        {!searching && group.selection ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">
            {hasTown ? '읍·면·동' : '법정동'}별 등록 단지
          </p>
        ) : null}
        {candidates.map(node => row(node))}
        {!candidates.length ? (
          <div className="flex flex-col items-start gap-3 p-3">
            <p className="text-sm">
              검색할 수 있는 지역이 없어요. 단지명은 지역을 고른 뒤 목록에서
              검색해 주세요.
            </p>
            <Button variant="outline" size="sm" onClick={direct}>
              지역·가격 직접 입력
            </Button>
          </div>
        ) : null}
      </div>
    </>
  );
}
