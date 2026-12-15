interface PublicDataRawEnvironment {
  DATA_GO_KR_SERVICE_KEY?: string;
  JUSO_SEARCH_KEY?: string;
  JUSO_COORD_KEY?: string;
}

export interface PublicDataEnv {
  dataGoKrServiceKey?: string;
  jusoSearchKey?: string;
  jusoCoordKey?: string;
}

function trimOptional(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function readPublicDataEnv(
  environment: PublicDataRawEnvironment | NodeJS.ProcessEnv = process.env
): PublicDataEnv {
  const dataGoKrServiceKey = trimOptional(environment.DATA_GO_KR_SERVICE_KEY);
  const jusoSearchKey = trimOptional(environment.JUSO_SEARCH_KEY);
  const jusoCoordKey = trimOptional(environment.JUSO_COORD_KEY);

  return {
    ...(dataGoKrServiceKey ? { dataGoKrServiceKey } : {}),
    ...(jusoSearchKey ? { jusoSearchKey } : {}),
    ...(jusoCoordKey ? { jusoCoordKey } : {}),
  };
}

export function redactPublicDataSecrets(
  text: string,
  env: PublicDataEnv = readPublicDataEnv()
): string {
  const candidates = [
    env.dataGoKrServiceKey,
    env.jusoSearchKey,
    env.jusoCoordKey,
  ].filter((value): value is string => Boolean(value));

  let sanitized = text;
  for (const secret of candidates) {
    sanitized = sanitized.replaceAll(secret, '[REDACTED]');
    try {
      const encoded = encodeURIComponent(secret);
      if (encoded !== secret) {
        sanitized = sanitized.replaceAll(encoded, '[REDACTED]');
      }
      const decoded = decodeURIComponent(secret);
      if (decoded !== secret) {
        sanitized = sanitized.replaceAll(decoded, '[REDACTED]');
      }
    } catch {
      // 잘못된 퍼센트 인코딩 문자열은 그대로 건너뛴다.
    }
  }

  return sanitized;
}
