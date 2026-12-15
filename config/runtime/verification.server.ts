interface VerificationRuntimeEnvironment {
  NODE_ENV?: string;
  E2E_FIXTURE_SCENARIO_OVERRIDE?: string;
  NETLIFY?: string;
  AWS_LAMBDA_FUNCTION_NAME?: string;
}

function isDeployedRuntime(
  environment: VerificationRuntimeEnvironment
): boolean {
  return (
    environment.NETLIFY === 'true' ||
    environment.NETLIFY === '1' ||
    Boolean(environment.AWS_LAMBDA_FUNCTION_NAME)
  );
}

/**
 * 검증용 fixture 시나리오(정상·지연·결측)를 URL로 바꿀 수 있는 실행 환경인지 판단한다.
 *
 * 개발 서버(`pnpm dev`), 테스트 실행, 그리고 로컬 E2E 프로덕션 서버(`E2E_FIXTURE_SCENARIO_OVERRIDE=true`)에서만 허용한다.
 * Netlify 배포 환경이나 일반 프로덕션 실행에서는 URL 값이 무시되고 기본 시나리오만 보인다.
 */
export function allowsFixtureScenarioOverride(
  environment: VerificationRuntimeEnvironment = process.env
): boolean {
  if (
    environment.NODE_ENV === 'development' ||
    environment.NODE_ENV === 'test'
  ) {
    return true;
  }

  return (
    environment.E2E_FIXTURE_SCENARIO_OVERRIDE === 'true' &&
    !isDeployedRuntime(environment)
  );
}

/**
 * 아파트 시범 가상 데이터(A01) 노출 허용 여부를 판단한다.
 * 일반 프로덕션 및 Netlify 배포 런타임에서는 가상 데이터를 노출하지 않는다.
 */
export function allowsApartmentSampleData(
  environment: VerificationRuntimeEnvironment = process.env
): boolean {
  return allowsFixtureScenarioOverride(environment);
}
