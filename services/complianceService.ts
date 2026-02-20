import { frontendEnv } from './env';
import { RuntimeConfigService } from './runtimeConfigService';

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');
const normalizeBackendBaseUrl = (value: string) => trimTrailingSlash(value).replace(/\/api$/i, '');

const getBackendBaseUrl = () =>
  normalizeBackendBaseUrl(
    RuntimeConfigService.getEffectiveValue('BACKEND_URL', frontendEnv.VITE_BACKEND_URL)
  );

const COMPLIANCE_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const COMPLIANCE_FETCH_TIMEOUT_MS = 6000; // 6s
const COMPLIANCE_MAX_RETRIES = 2;
const COMPLIANCE_CACHE_PREFIX = 'p3_compliance_status_';
const COMPLIANCE_LAST_OK_KEY = 'p3_compliance_last_ok';
const COMPLIANCE_UNAVAILABLE_KEY = 'p3_compliance_unavailable';
const COMPLIANCE_BANNER_EVENT = 'p3_compliance_status';

const getStorage = (): Storage | null =>
  typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;

/** Cache key for feature status (userId + featureKey). */
function complianceCacheKey(userId: string, featureKey: string): string {
  return `${COMPLIANCE_CACHE_PREFIX}${userId}_${featureKey}`;
}

/** Get cached feature status if present and within TTL. */
export function getComplianceWithCache(
  userId: string,
  featureKey: ComplianceFeatureKey
): FeatureAccessStatusDto | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(complianceCacheKey(userId, featureKey));
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw) as { data: FeatureAccessStatusDto; ts: number };
    if (!data || !Number.isFinite(ts)) return null;
    if (Date.now() - ts > COMPLIANCE_CACHE_TTL_MS) return null;
    return data;
  } catch {
    return null;
  }
}

/** Write feature status to cache. */
export function setComplianceCache(
  userId: string,
  featureKey: ComplianceFeatureKey,
  result: FeatureAccessStatusDto
): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      complianceCacheKey(userId, featureKey),
      JSON.stringify({ data: result, ts: Date.now() })
    );
  } catch {
    // ignore
  }
}

function setComplianceLastOk(): void {
  getStorage()?.setItem(COMPLIANCE_LAST_OK_KEY, String(Date.now()));
  getStorage()?.removeItem(COMPLIANCE_UNAVAILABLE_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(COMPLIANCE_BANNER_EVENT));
  }
}

function setComplianceUnavailable(): void {
  getStorage()?.setItem(COMPLIANCE_UNAVAILABLE_KEY, '1');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(COMPLIANCE_BANNER_EVENT));
  }
}

/** For UI: whether compliance backend is currently unavailable and last success time (ms). */
export function getComplianceBannerState(): {
  unavailable: boolean;
  lastSuccessAt: number | null;
} {
  const storage = getStorage();
  if (!storage) return { unavailable: false, lastSuccessAt: null };
  const lastOk = storage.getItem(COMPLIANCE_LAST_OK_KEY);
  const lastSuccessAt = lastOk && /^\d+$/.test(lastOk) ? Number(lastOk) : null;
  const unavailable = storage.getItem(COMPLIANCE_UNAVAILABLE_KEY) === '1';
  return { unavailable, lastSuccessAt };
}

/** Subscribe to compliance status changes (e.g. for banner). */
export function onComplianceStatusChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb();
  window.addEventListener(COMPLIANCE_BANNER_EVENT, handler);
  return () => window.removeEventListener(COMPLIANCE_BANNER_EVENT, handler);
}

const normalizeFetchError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error || '');
  const lower = message.toLowerCase();
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed')
  ) {
    return 'Compliance backend is unavailable right now (Render may be down).';
  }
  return message || 'Unable to reach compliance backend.';
};

let lastLoggedEndpoint: string | null = null;
let lastLoggedAt = 0;
const LOG_DEBOUNCE_MS = 30_000;

function logComplianceErrorOnce(endpoint: string, statusCode: number | null, err: unknown): void {
  const now = Date.now();
  if (lastLoggedEndpoint === endpoint && now - lastLoggedAt < LOG_DEBOUNCE_MS) return;
  lastLoggedEndpoint = endpoint;
  lastLoggedAt = now;
  const status = statusCode != null ? String(statusCode) : 'network';
  console.error(`[Compliance] ${endpoint} failed (status=${status})`, err);
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  endpointLabel: string
): Promise<Response> {
  let lastError: unknown = null;
  let lastStatus: number | null = null;
  for (let attempt = 0; attempt <= COMPLIANCE_MAX_RETRIES; attempt++) {
    try {
      const res = await fetchWithTimeout(url, options, COMPLIANCE_FETCH_TIMEOUT_MS);
      lastStatus = res.status;
      if (res.ok) return res;
      const text = await res.text();
      let body: any = null;
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
      throw new Error(body?.error || `Request failed (${res.status})`);
    } catch (e) {
      lastError = e;
      if ((e as any)?.name === 'AbortError') {
        lastStatus = null;
      }
      if (attempt < COMPLIANCE_MAX_RETRIES) {
        const delayMs = Math.min(500 * Math.pow(2, attempt), 4000);
        await new Promise((r) => setTimeout(r, delayMs));
      } else {
        logComplianceErrorOnce(endpointLabel, lastStatus, lastError);
        setComplianceUnavailable();
        throw new Error(normalizeFetchError(lastError));
      }
    }
  }
  throw new Error(normalizeFetchError(lastError));
}

const parseApiResponse = async (response: Response) => {
  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok || !body?.success) {
    throw new Error(body?.error || `Request failed (${response.status})`);
  }

  return body.data;
};

const triggerDownload = (filename: string, payload: unknown) => {
  const content = JSON.stringify(payload, null, 2);
  const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export type ComplianceFeatureKey = 'ADD_FUNDS' | 'TRADE_CRYPTO' | 'WITHDRAW_FUNDS';

export interface FeatureAccessStatusDto {
  userId: string;
  featureKey: ComplianceFeatureKey;
  tosVersion: string;
  status: 'approved' | 'manual_review' | 'denied' | 'revoked' | 'pending' | 'not_applied';
  approved: boolean;
  requiresReacceptance: boolean;
  acceptedAt: string | null;
  lastRiskEvaluatedAt: string | null;
  riskTier: number | null;
  riskScore: number | null;
  riskReasons: string[];
  manualReviewTicketId: string | null;
  title: string;
  summary: string;
}

export interface FeatureApplicationDto extends FeatureAccessStatusDto {
  decision: 'approved' | 'manual_review' | 'denied';
}

export interface StatementSummaryDto {
  id: string;
  userId: string;
  statementType: 'MONTHLY' | 'YEARLY_TAX';
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  openingBalanceUsd: number;
  closingBalanceUsd: number;
  currency: string;
  signatureHash: string;
  signatureAlgorithm: string;
}

export interface DisclosureSummaryDto {
  id: string;
  userId: string;
  featureKey: ComplianceFeatureKey;
  disclosureKey: string;
  tosVersion: string;
  accepted: boolean;
  acceptedAt: string;
  decision: 'approved' | 'manual_review' | 'denied';
  riskTier: number | null;
  riskReasons: string[];
  manualReviewTicketId: string | null;
  signatureHash: string;
  signatureAlgorithm: string;
  createdAt: string;
}

const FEATURES_STATUS_ENDPOINT = '/api/compliance/features/status';
const FEATURES_APPLY_ENDPOINT = '/api/compliance/features/apply';
const STATEMENTS_ENDPOINT = '/api/compliance/statements';
const DISCLOSURES_ENDPOINT = '/api/compliance/disclosures';

export const ComplianceService = {
  getFeatureStatus: async (payload: {
    userId: string;
    featureKey: ComplianceFeatureKey;
  }): Promise<FeatureAccessStatusDto> => {
    const cached = getComplianceWithCache(payload.userId, payload.featureKey);
    const params = new URLSearchParams({
      userId: payload.userId,
      feature: payload.featureKey,
    });
    const url = `${getBackendBaseUrl()}${FEATURES_STATUS_ENDPOINT}?${params.toString()}`;

    try {
      const response = await fetchWithRetry(url, {}, FEATURES_STATUS_ENDPOINT);
      const data = (await parseApiResponse(response)) as FeatureAccessStatusDto;
      setComplianceCache(payload.userId, payload.featureKey, data);
      setComplianceLastOk();
      return data;
    } catch (err) {
      if (cached) {
        setComplianceUnavailable();
        return cached;
      }
      throw err;
    }
  },

  applyForFeature: async (payload: {
    userId: string;
    featureKey: ComplianceFeatureKey;
    accepted: boolean;
    walletAddress?: string;
    attestationSignature?: string;
    source?: string;
  }): Promise<FeatureApplicationDto> => {
    const url = `${getBackendBaseUrl()}${FEATURES_APPLY_ENDPOINT}`;
    const response = await fetchWithRetry(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: payload.userId,
          feature: payload.featureKey,
          accepted: payload.accepted,
          walletAddress: payload.walletAddress || '',
          attestationSignature: payload.attestationSignature || '',
          source: payload.source || 'frontend_ui',
        }),
      },
      FEATURES_APPLY_ENDPOINT
    );
    setComplianceLastOk();
    return (await parseApiResponse(response)) as FeatureApplicationDto;
  },

  listStatements: async (payload: {
    userId: string;
    statementType?: 'MONTHLY' | 'YEARLY_TAX';
    limit?: number;
  }): Promise<StatementSummaryDto[]> => {
    const params = new URLSearchParams({ userId: payload.userId });
    if (payload.statementType) params.set('type', payload.statementType);
    if (Number.isFinite(Number(payload.limit))) params.set('limit', String(payload.limit));
    const url = `${getBackendBaseUrl()}${STATEMENTS_ENDPOINT}?${params.toString()}`;
    const response = await fetchWithRetry(url, {}, STATEMENTS_ENDPOINT);
    setComplianceLastOk();
    return (await parseApiResponse(response)) as StatementSummaryDto[];
  },

  downloadStatement: async (payload: {
    statementId: string;
    userId: string;
  }) => {
    const params = new URLSearchParams({ userId: payload.userId });
    const path = `${getBackendBaseUrl()}/api/compliance/statements/${encodeURIComponent(payload.statementId)}/download?${params.toString()}`;
    const response = await fetchWithRetry(path, {}, '/api/compliance/statements/.../download');
    setComplianceLastOk();
    const statementData = await parseApiResponse(response);
    const statementType = String(statementData?.statementType || 'statement').toLowerCase();
    const periodStart = String(statementData?.periodStart || 'period');
    triggerDownload(`p3-${statementType}-${periodStart}.json`, statementData);
  },

  listSignedDisclosures: async (payload: {
    userId: string;
    featureKey?: ComplianceFeatureKey;
    limit?: number;
  }): Promise<DisclosureSummaryDto[]> => {
    const params = new URLSearchParams({ userId: payload.userId });
    if (payload.featureKey) params.set('feature', payload.featureKey);
    if (Number.isFinite(Number(payload.limit))) params.set('limit', String(payload.limit));
    const url = `${getBackendBaseUrl()}${DISCLOSURES_ENDPOINT}?${params.toString()}`;
    const response = await fetchWithRetry(url, {}, DISCLOSURES_ENDPOINT);
    setComplianceLastOk();
    return (await parseApiResponse(response)) as DisclosureSummaryDto[];
  },

  downloadSignedDisclosure: async (payload: {
    disclosureId: string;
    userId: string;
  }) => {
    const params = new URLSearchParams({ userId: payload.userId });
    const path = `${getBackendBaseUrl()}/api/compliance/disclosures/${encodeURIComponent(payload.disclosureId)}/download?${params.toString()}`;
    const response = await fetchWithRetry(path, {}, '/api/compliance/disclosures/.../download');
    setComplianceLastOk();
    const disclosureData = await parseApiResponse(response);
    const featureKey = String(disclosureData?.featureKey || 'feature').toLowerCase();
    const disclosureId = String(disclosureData?.id || 'disclosure');
    triggerDownload(`p3-disclosure-${featureKey}-${disclosureId}.json`, disclosureData);
  },
};
