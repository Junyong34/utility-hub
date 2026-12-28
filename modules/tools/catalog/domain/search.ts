export interface SearchableTool {
  name: string;
  description: string;
  /** 이름에 없지만 사람들이 실제로 찾는 말 (예: 복비) */
  searchAliases?: readonly string[];
}

const NAME_START_RANK = 0;
const NAME_RANK = 1;
const ALIAS_RANK = 2;
const DESCRIPTION_RANK = 3;

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

/** 작을수록 검색어에 가깝다. 맞지 않으면 null. */
function getMatchRank(tool: SearchableTool, query: string): number | null {
  const name = normalize(tool.name);
  if (name.startsWith(query)) return NAME_START_RANK;
  if (name.includes(query)) return NAME_RANK;
  if (tool.searchAliases?.some(alias => normalize(alias).includes(query))) {
    return ALIAS_RANK;
  }
  return normalize(tool.description).includes(query) ? DESCRIPTION_RANK : null;
}

function rankTools<T extends SearchableTool>(
  tools: readonly T[],
  query: string
) {
  return tools
    .flatMap(tool => {
      const rank = getMatchRank(tool, query);
      return rank === null ? [] : [{ tool, rank }];
    })
    .sort((a, b) => a.rank - b.rank);
}

/** 도구 이름·별칭이 맞은 묶음과 도구를 설명만 맞은 것보다 앞에 둔다. */
export function searchToolGroups<
  T extends SearchableTool,
  G extends { tools: readonly T[] },
>(
  groups: readonly G[],
  rawQuery: string
): (Omit<G, 'tools'> & { tools: T[] })[] {
  const query = normalize(rawQuery);

  return groups
    .map(group => ({ group, matches: rankTools<T>(group.tools, query) }))
    .filter(({ matches }) => matches.length > 0)
    .sort((a, b) => a.matches[0].rank - b.matches[0].rank)
    .map(({ group, matches }) => ({
      ...group,
      tools: matches.map(({ tool }) => tool),
    }));
}
