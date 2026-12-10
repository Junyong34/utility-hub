interface VerificationRuntimeEnvironment {
  NODE_ENV?: string;
}

/**
 * 검증용 fixture 시나리오(정상·지연·결측)를 URL로 바꿀 수 있는 실행 환경인지 판단한다.
 *
 * 개발 서버(`pnpm dev`, Playwright)와 테스트 실행에서만 허용한다. `next build`/`next start`와
 * 배포 환경은 NODE_ENV가 `production`이므로 URL 값이 무시되고 기본 시나리오만 보인다.
 * NODE_ENV가 비어 있거나 알 수 없는 값이어도 허용하지 않는다(명시적 허용 목록).
 */
export function allowsFixtureScenarioOverride(
  environment: VerificationRuntimeEnvironment = process.env
): boolean {
  return (
    environment.NODE_ENV === 'development' || environment.NODE_ENV === 'test'
  );
}
