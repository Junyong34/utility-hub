export type LottoDrawStrategy =
  | 'high-frequency'
  | 'low-frequency'
  | 'undrawn'
  | 'balanced'
  | 'hot'
  | 'cold';

interface DrawnRound {
  round: number;
  numbers: readonly number[];
}

type Random = () => number;
type NumberMap = ReadonlyMap<number, number>;

const NUMBERS = Array.from({ length: 45 }, (_, index) => index + 1);
const NUMBERS_PER_GAME = 6;
const HOT_WINDOW = 10;
const COLD_WINDOW = 30;
/** 기준에 가장 맞는 번호는 가장 안 맞는 번호보다 이만큼 자주 뽑힌다. */
const MAX_WEIGHT = 5;
/** 가장 까다로운 균형 조건도 무작위 조합 100개 중 4개쯤은 만족한다. */
const MAX_ATTEMPTS = 1000;

function countAppearances(rounds: readonly DrawnRound[]): NumberMap {
  const counts = new Map(NUMBERS.map(number => [number, 0]));
  for (const { numbers } of rounds) {
    for (const number of numbers) {
      counts.set(number, (counts.get(number) ?? 0) + 1);
    }
  }
  return counts;
}

/** 전략의 기준에 맞을수록 큰 점수 */
function scoreNumber(
  strategy: LottoDrawStrategy,
  rounds: readonly DrawnRound[]
): (number: number) => number {
  const latestFirst = [...rounds].sort((a, b) => b.round - a.round);
  const countIn = (window: readonly DrawnRound[]) => {
    const counts = countAppearances(window);
    return (number: number) => counts.get(number) ?? 0;
  };

  switch (strategy) {
    case 'high-frequency':
      return countIn(latestFirst);
    case 'low-frequency': {
      const count = countIn(latestFirst);
      return number => -count(number);
    }
    case 'hot':
      return countIn(latestFirst.slice(0, HOT_WINDOW));
    case 'cold': {
      const count = countIn(latestFirst.slice(0, COLD_WINDOW));
      return number => -count(number);
    }
    case 'undrawn':
      return number => {
        const index = latestFirst.findIndex(({ numbers }) =>
          numbers.includes(number)
        );
        return index === -1 ? latestFirst.length : index;
      };
    case 'balanced':
      return () => 0;
  }
}

/** 45개 번호 모두에 1~5 사이의 가중치를 준다. 빠지는 번호는 없다. */
export function buildStrategyWeights(
  strategy: LottoDrawStrategy,
  rounds: readonly DrawnRound[]
): NumberMap {
  const scores = NUMBERS.map(scoreNumber(strategy, rounds));
  const min = Math.min(...scores);
  const spread = Math.max(...scores) - min;

  return new Map(
    NUMBERS.map((number, index) => [
      number,
      spread === 0
        ? 1
        : 1 + ((scores[index]! - min) / spread) * (MAX_WEIGHT - 1),
    ])
  );
}

/** 전략의 기준에 맞는 순서로 번호를 준다. 점수가 같으면 작은 번호가 먼저다. */
export function rankNumbersByStrategy(
  strategy: LottoDrawStrategy,
  rounds: readonly DrawnRound[],
  size: number
): number[] {
  return [...buildStrategyWeights(strategy, rounds)]
    .sort(([a, weightA], [b, weightB]) => weightB - weightA || a - b)
    .slice(0, size)
    .map(([number]) => number);
}

function drawOnce(weights: NumberMap, random: Random): number[] {
  const remaining = [...weights];
  const drawn: number[] = [];

  while (drawn.length < NUMBERS_PER_GAME) {
    const total = remaining.reduce((sum, [, weight]) => sum + weight, 0);
    let target = random() * total;
    const found = remaining.findIndex(([, weight]) => (target -= weight) < 0);
    // 소수 오차로 끝까지 찾지 못하면 마지막 번호를 쓴다.
    const [picked] = remaining.splice(found, 1);
    drawn.push(picked![0]);
  }

  return drawn.sort((a, b) => a - b);
}

/** 가중치에 따라 6개를 뽑는다. `accept`에 맞지 않는 조합은 버리고 다시 뽑는다. */
export function drawNumbers(
  weights: NumberMap,
  random: Random = Math.random,
  accept: (numbers: readonly number[]) => boolean = () => true
): number[] {
  let numbers = drawOnce(weights, random);
  for (
    let attempt = 1;
    attempt < MAX_ATTEMPTS && !accept(numbers);
    attempt += 1
  ) {
    numbers = drawOnce(weights, random);
  }
  return numbers;
}

/** 번호대(1~10, 11~20, …, 41~45)별 개수 */
function countByRange(numbers: readonly number[]): number[] {
  const counts = [0, 0, 0, 0, 0];
  for (const number of numbers) counts[Math.floor((number - 1) / 10)]! += 1;
  return counts;
}

const countOdd = (numbers: readonly number[]) =>
  numbers.filter(number => number % 2 === 1).length;

/** 홀수 2~4개, 한 번호대에 최대 3개, 3개 연속 번호 없음 */
export function isEvenlySpread(numbers: readonly number[]): boolean {
  const odd = countOdd(numbers);
  const hasThreeInARow = numbers.some(
    number => numbers.includes(number + 1) && numbers.includes(number + 2)
  );
  return (
    odd >= 2 &&
    odd <= 4 &&
    Math.max(...countByRange(numbers)) <= 3 &&
    !hasThreeInARow
  );
}

/** 홀짝 3:3, 다섯 번호대에서 하나 이상 */
function isBalanced(numbers: readonly number[]): boolean {
  return (
    countOdd(numbers) === 3 && countByRange(numbers).every(count => count > 0)
  );
}

export function drawStrategyNumbers(
  strategy: LottoDrawStrategy,
  rounds: readonly DrawnRound[],
  random: Random = Math.random
): number[] {
  return drawNumbers(
    buildStrategyWeights(strategy, rounds),
    random,
    strategy === 'balanced' ? isBalanced : undefined
  );
}

/** 이미 나온 조합이면 다시 뽑아 서로 다른 게임을 만든다. */
export function drawDistinctGames(
  count: number,
  draw: (index: number) => number[]
): number[][] {
  const games = new Map<string, number[]>();
  for (let index = 0; index < count; index += 1) {
    let game = draw(index);
    for (
      let attempt = 1;
      attempt < MAX_ATTEMPTS && games.has(String(game));
      attempt += 1
    ) {
      game = draw(index);
    }
    games.set(String(game), game);
  }
  return [...games.values()];
}
