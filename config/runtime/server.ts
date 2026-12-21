interface ServerRuntimeEnvironment {
  NODE_ENV?: string;
  ANALYZE?: string;
  NETLIFY?: string;
  AWS_LAMBDA_FUNCTION_NAME?: string;
  E2E_DISABLE_EXTERNAL_SCRIPTS?: string;
}

export function isDevelopmentRuntime(
  environment: ServerRuntimeEnvironment = process.env
): boolean {
  return environment.NODE_ENV === 'development';
}

export function isExternalScriptsDisabled(
  environment: ServerRuntimeEnvironment = process.env
): boolean {
  return (
    environment.E2E_DISABLE_EXTERNAL_SCRIPTS === 'true' &&
    !isNetlifyRuntime(environment)
  );
}

export function isBundleAnalysisEnabled(
  environment: ServerRuntimeEnvironment = process.env
): boolean {
  return environment.ANALYZE === 'true';
}

export function isNetlifyRuntime(
  environment: ServerRuntimeEnvironment = process.env
): boolean {
  return (
    environment.NETLIFY === 'true' ||
    environment.NETLIFY === '1' ||
    Boolean(environment.AWS_LAMBDA_FUNCTION_NAME)
  );
}
