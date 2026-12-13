export const DEFAULT_SITE_URL = 'https://www.zento.kr';

interface PublicEnvironment {
  NEXT_PUBLIC_SITE_URL?: string;
  NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?: string;
}

export interface PublicEnv {
  siteUrl: string;
  googleSiteVerification?: string;
}

function normalizeSiteUrl(value: string | undefined): string {
  const candidate = value?.trim();

  if (!candidate) {
    return DEFAULT_SITE_URL;
  }

  try {
    const url = new URL(candidate);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return DEFAULT_SITE_URL;
    }

    return candidate.replace(/\/+$/, '');
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function readPublicEnv(
  environment: PublicEnvironment = {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  }
): PublicEnv {
  const googleSiteVerification =
    environment.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

  return {
    siteUrl: normalizeSiteUrl(environment.NEXT_PUBLIC_SITE_URL),
    ...(googleSiteVerification ? { googleSiteVerification } : {}),
  };
}

export const PUBLIC_ENV = readPublicEnv();
