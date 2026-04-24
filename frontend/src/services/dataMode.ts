export type DataMode = 'mock' | 'supabase' | 'api' | 'hybrid';
export type DataDomain =
  | 'auth'
  | 'projects'
  | 'scenes'
  | 'elements'
  | 'revisions'
  | 'storyboard'
  | 'breakdowns'
  | 'notes'
  | 'synopsis'
  | 'indexCards'
  | 'productionTags'
  | 'versions'
  | 'beatBoard';

const LEGACY_USE_SUPABASE = process.env.REACT_APP_USE_SUPABASE === 'true';
const LEGACY_USE_MOCK = process.env.REACT_APP_USE_MOCK === 'true';

const parseDataMode = (): DataMode => {
  const configured = (process.env.REACT_APP_DATA_MODE || '').toLowerCase();
  if (configured === 'mock' || configured === 'supabase' || configured === 'api' || configured === 'hybrid') {
    return configured;
  }

  if (LEGACY_USE_MOCK && !LEGACY_USE_SUPABASE) return 'mock';
  if (LEGACY_USE_SUPABASE) return 'hybrid';
  return 'api';
};

const SUPABASE_DOMAINS = new Set<DataDomain>([
  'auth',
  'projects',
  'scenes',
  'elements',
  'revisions',
]);

const toDomainEnvName = (domain: DataDomain): string =>
  domain.replace(/[A-Z]/g, (match) => `_${match}`).toUpperCase();

const parseOverride = (value: string | undefined): 'mock' | 'supabase' | 'api' | undefined => {
  if (!value) return undefined;
  const normalized = value.toLowerCase();
  if (normalized === 'mock' || normalized === 'supabase' || normalized === 'api') {
    return normalized;
  }
  return undefined;
};

const getDomainOverride = (domain: DataDomain): 'mock' | 'supabase' | 'api' | undefined => {
  const envKey = `REACT_APP_${toDomainEnvName(domain)}_SOURCE` as keyof NodeJS.ProcessEnv;
  return parseOverride(process.env[envKey]);
};

export const getDataMode = (): DataMode => parseDataMode();

export const getDomainSource = (domain: DataDomain): 'mock' | 'supabase' | 'api' => {
  const override = getDomainOverride(domain);
  if (override) return override;

  const mode = getDataMode();
  if (mode === 'mock') return 'mock';
  if (mode === 'supabase') return 'supabase';
  if (mode === 'api') return 'api';
  return SUPABASE_DOMAINS.has(domain) ? 'supabase' : 'api';
};

export const shouldUseMockService = (domain: DataDomain, isGuest = false): boolean =>
  isGuest || getDomainSource(domain) === 'mock';

export const shouldUseSupabaseService = (domain: DataDomain): boolean =>
  getDomainSource(domain) === 'supabase';

export const shouldUseApiService = (domain: DataDomain): boolean =>
  getDomainSource(domain) === 'api';

