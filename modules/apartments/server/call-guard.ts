import type { DataGoKrClientOptions } from '../../public-data/server.ts';

type FetchLike = NonNullable<DataGoKrClientOptions['fetchImpl']>;

export interface CallGuardOptions {
  fetchImpl?: FetchLike;
  /** 서비스별 하루 호출 상한. 승인 한도(5,000회)보다 낮게 둔다. */
  dailyLimitPerService?: number;
  /** 공급처가 한도 오류를 보낸 뒤 호출을 쉬는 시간 */
  cooldownMs?: number;
  now?: () => Date;
}

interface ServiceUsage {
  day: string;
  count: number;
  blockedUntil: number;
}

/**
 * 공공데이터 호출을 서비스별로 세고, 상한이나 한도 오류에 닿으면 요청을 보내지 않고 429로 응답한다.
 * 집계는 서버 인스턴스마다 따로 유지된다.
 */
export function createCallGuard({
  fetchImpl = fetch,
  dailyLimitPerService = 4_000,
  cooldownMs = 10 * 60 * 1000,
  now = () => new Date(),
}: CallGuardOptions = {}): FetchLike {
  const usageByService = new Map<string, ServiceUsage>();

  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const service = url.pathname.split('/').slice(1, 3).join('/');
    const current = now();
    const day = new Date(current.getTime() + 9 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    let usage = usageByService.get(service);
    if (!usage || usage.day !== day) {
      usage = { day, count: 0, blockedUntil: usage?.blockedUntil ?? 0 };
      usageByService.set(service, usage);
    }
    if (
      usage.count >= dailyLimitPerService ||
      usage.blockedUntil > current.getTime()
    ) {
      return new Response('', { status: 429 });
    }

    usage.count += 1;
    const response = await fetchImpl(input, init);
    if (response.status === 429) {
      usage.blockedUntil = current.getTime() + cooldownMs;
    }
    return response;
  };
}
