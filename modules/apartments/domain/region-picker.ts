import { listDistrictPaths } from '../../housing-region/public.ts';
import type { DistrictIndexEntry } from './district-directory.ts';
import { matchesHangulQuery, normalizeSearchText } from './search.ts';

export interface RegionSelection {
  districtCode: string;
  dong: string;
}

export interface RegionNode {
  name: string;
  label: string;
  count: number;
  children: RegionNode[];
  /** 행정구역상 하위 시·군 또는 일반구 수. 일부만 공개된 도시를 구분한다. */
  total?: number;
  selection?: RegionSelection;
}

function byName(a: RegionNode, b: RegionNode) {
  return a.label.localeCompare(b.label, 'ko');
}

export function buildRegionTree(
  entries: readonly DistrictIndexEntry[]
): RegionNode[] {
  const published = new Map(entries.map(entry => [entry.districtCode, entry]));
  if (published.size !== entries.length) throw new Error('중복 시군구 코드');
  const tree: RegionNode[] = [];
  for (const sido of listDistrictPaths()) {
    const name = sido.name.replace(
      /(?:통합특별시|특별자치시|특별자치도|특별시|광역시|도)$/,
      ''
    );
    const root: RegionNode = {
      name,
      label: name,
      count: 0,
      children: [],
      total: new Set(sido.districts.map(d => d.city ?? d.name)).size,
    };
    const cities = new Map<string, RegionNode>();
    for (const district of sido.districts) {
      const { code, city } = district;
      const entry = published.get(code);
      if (!entry) continue;
      published.delete(code);
      if (
        !entry.dongs.length ||
        new Set(entry.dongs.map(d => d.name)).size !== entry.dongs.length ||
        entry.dongs.some(
          d => !d.name.trim() || !Number.isInteger(d.count) || d.count <= 0
        ) ||
        entry.dongs.reduce((sum, d) => sum + d.count, 0) !== entry.complexCount
      ) {
        throw new Error(`읍면동별 단지 수 오류: ${code}`);
      }
      let parent = root;
      if (city) {
        let group = cities.get(city);
        if (!group) {
          group = {
            name: city,
            label: `${name} ${city}`,
            count: 0,
            children: [],
            total: sido.districts.filter(d => d.city === city).length,
          };
          cities.set(city, group);
          root.children.push(group);
        }
        group.count += entry.complexCount;
        parent = group;
      }
      const label = `${parent.label} ${district.name}`;
      parent.children.push({
        name: district.name,
        label,
        count: entry.complexCount,
        selection: { districtCode: code, dong: 'all' },
        children: entry.dongs
          .map(({ name, count }) => ({
            name,
            label: `${label} ${name}`,
            count,
            selection: { districtCode: code, dong: name },
            children: [],
          }))
          .sort(byName),
      });
      root.count += entry.complexCount;
    }
    for (const city of cities.values()) city.children.sort(byName);
    if (root.children.length) {
      root.children.sort(byName);
      tree.push(root);
    }
  }
  if (published.size)
    throw new Error(
      `등록되지 않은 시군구 코드: ${[...published.keys()].join(', ')}`
    );
  return tree;
}

/** 상위 경로만 일치하면 그 지역만 표시한다. '성남 분당'처럼 시·구를 생략해도 찾는다. */
export function searchRegions(
  tree: readonly RegionNode[],
  raw: string
): RegionNode[] {
  const q = normalizeSearchText(raw)
    .replace(/^서울특별시/, '서울')
    .replace(/^경기도/, '경기');
  if (!q) return [];
  const matches: { node: RegionNode; rank: number }[] = [];
  function visit(node: RegionNode, parents: string[]) {
    const name = normalizeSearchText(node.name);
    const fields = [name, ...parents.map(path => path + name)];
    // 이미 상위 이름에 들어간 검색어로 하위 지역을 모두 펼치지 않는다.
    const targets = [
      name,
      ...parents
        .filter(path => !matchesHangulQuery(path, q))
        .map(path => path + name),
    ];
    if (name === q) matches.push({ node, rank: 0 });
    else if (
      targets.some(field => matchesHangulQuery(field.slice(0, q.length), q))
    )
      matches.push({ node, rank: 1 });
    else if (targets.some(field => matchesHangulQuery(field, q)))
      matches.push({ node, rank: 2 });
    const paths = fields.flatMap(field =>
      /[시군구]$/.test(name) ? [field, field.slice(0, -1)] : [field]
    );
    for (const child of node.children) visit(child, paths);
  }
  for (const root of tree) visit(root, []);
  return matches
    .sort((a, b) => a.rank - b.rank || byName(a.node, b.node))
    .map(m => m.node);
}
