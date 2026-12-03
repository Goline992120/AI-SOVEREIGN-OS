const normalizeUrl = (value: string | undefined, fallback: string): string => {
  const trimmed = (value || '').trim();
  if (!trimmed || ['auto', 'none', 'disabled'].includes(trimmed.toLowerCase())) {
    return fallback;
  }
  return trimmed;
};

export const CLIENT_ENV = {
  appMode: ((import.meta as any).env?.VITE_APP_MODE || 'auto') as string,
  appDomain: normalizeUrl(
    (import.meta as any).env?.VITE_APP_DOMAIN,
    'https://sovereig.ai.studio/'
  ),
  cloudDevUrl: normalizeUrl(
    (import.meta as any).env?.VITE_CLOUD_DEV_URL,
    'https://ais-dev-vhth6irgecymdwblrmr4oe-242634554274.asia-southeast1.run.app/'
  ),
  cloudSharedUrl: normalizeUrl(
    (import.meta as any).env?.VITE_CLOUD_SHARED_URL,
    'https://ais-pre-vhth6irgecymdwblrmr4oe-242634554274.asia-southeast1.run.app/'
  ),
} as const;
