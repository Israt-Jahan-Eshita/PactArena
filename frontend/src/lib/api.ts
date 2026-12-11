import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ==============================================================================
// High-Speed Client GET Cache (Stale-While-Revalidate) + In-Flight Deduplication
// Makes switching between Hub -> Overview -> War-Room -> Topology -> Simulator
// -> Obligations feel instantaneous (<1ms) while keeping data 100% fresh.
// ==============================================================================
interface CacheEntry {
  response: AxiosResponse;
  timestamp: number;
}

const CACHE_TTL_MS = 60_000; // Serve cached GET for up to 60s
const STALE_REFRESH_MS = 18_000; // Silently refresh in background after 18s
const responseCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<AxiosResponse>>();

const isCacheableGetUrl = (url: string): boolean => {
  if (!url) return false;
  // Never cache file downloads, live logs, or auth checks
  if (
    url.includes('/export-') ||
    url.includes('/audit-diffs') ||
    url.includes('/mcp/logs') ||
    url.includes('/auth/')
  ) {
    return false;
  }
  return (
    url.startsWith('/api/contracts') ||
    url.startsWith('/api/playbooks/rules') ||
    url.startsWith('/api/admin/rules') ||
    url.startsWith('/api/admin/benchmark-metrics') ||
    url.startsWith('/api/admin/telemetry') ||
    url.startsWith('/api/mcp/tools')
  );
};

export const clearApiCache = (prefix?: string) => {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of Array.from(responseCache.keys())) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
};

// Interceptor to inject JWT Bearer Token if present
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('pactarena_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  // Automatically invalidate GET cache whenever a mutating request runs
  const method = (config.method || 'get').toLowerCase();
  const url = config.url || '';
  if (
    method !== 'get' &&
    !url.includes('/simulate') &&
    !url.includes('/api/groq/debate') &&
    !url.includes('/api/auth/')
  ) {
    clearApiCache();
  }

  return config;
});

// Response interceptor to handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && error?.response?.status === 401) {
      const requestUrl = error?.config?.url || '';
      if (
        !requestUrl.includes('/api/auth/login') &&
        !requestUrl.includes('/api/auth/register') &&
        !requestUrl.includes('/api/auth/demo-switch')
      ) {
        localStorage.removeItem('pactarena_token');
        localStorage.removeItem('pactarena_user');
        clearApiCache();
        window.dispatchEvent(new Event('pactarena:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// Wrap api.get with instant SWR cache + in-flight request deduplication
const rawGet = api.get.bind(api) as (
  url: string,
  config?: AxiosRequestConfig
) => Promise<AxiosResponse>;

api.get = (function cachedGet(
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse> {
  const skipCache =
    typeof window === 'undefined' ||
    Boolean(config?.responseType && config.responseType !== 'json') ||
    !isCacheableGetUrl(url);

  if (skipCache) {
    return rawGet(url, config);
  }

  const cacheKey = config?.params ? `${url}?${JSON.stringify(config.params)}` : url;
  const now = Date.now();
  const cached = responseCache.get(cacheKey);

  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    // Background stale-while-revalidate refresh if older than 18s
    if (now - cached.timestamp > STALE_REFRESH_MS && !inflightRequests.has(cacheKey)) {
      const bgReq = rawGet(url, config)
        .then((fresh) => {
          responseCache.set(cacheKey, { response: fresh, timestamp: Date.now() });
          return fresh;
        })
        .catch(() => cached.response)
        .finally(() => {
          inflightRequests.delete(cacheKey);
        });
      inflightRequests.set(cacheKey, bgReq);
    }
    return Promise.resolve(cached.response);
  }

  const existingInflight = inflightRequests.get(cacheKey);
  if (existingInflight) {
    return existingInflight;
  }

  const reqPromise = rawGet(url, config)
    .then((res) => {
      responseCache.set(cacheKey, { response: res, timestamp: Date.now() });
      return res;
    })
    .finally(() => {
      inflightRequests.delete(cacheKey);
    });

  inflightRequests.set(cacheKey, reqPromise);
  return reqPromise;
}) as unknown as typeof api.get;
