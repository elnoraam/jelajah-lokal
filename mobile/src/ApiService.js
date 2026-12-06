import Constants from 'expo-constants';
import { Platform } from 'react-native';

const PUBLIC_CORE_URL = 'https://chitatomigoreng.stei.site/api';
const configuredCoreUrl = process.env.EXPO_PUBLIC_CORE_API_URL;

export function resolveCoreUrl(configured, platform, hostUri, development) {
  const base = configured?.trim().replace(/\/+$/, '') || PUBLIC_CORE_URL;
  if (base !== '/api' || platform === 'web') return base;
  if (!development) throw new ApiError('Build ini membutuhkan URL API publik yang lengkap.');

  // Expo Go has no browser origin for a relative URL. Use the host that served the app.
  const host = hostUri?.match(/^(?:(https?|exps?):\/\/)?(\[[0-9a-f:]+\]|[0-9a-z.-]+)(:\d+)?(?:[/?#]|$)/i);
  if (!host || /^(localhost|127\.|0\.0\.0\.0$|\[::1\]$)/i.test(host[2])) {
    throw new ApiError('Alamat backend demo belum ditemukan. Buka Expo Go lewat QR yang dijalankan dalam mode LAN.');
  }
  const protocol = /^(https|exps)$/i.test(host[1] || '') ? 'https' : 'http';
  return `${protocol}://${host[2]}${host[3] || ''}/api`;
}
const INTEGRATION_URL = process.env.EXPO_PUBLIC_INTEGRATION_API_URL;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function request(base, path, { method = 'GET', body, token, timeout = 10000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${base.replace(/\/+$/, '')}${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const fallback = response.status === 429 ? 'Terlalu banyak permintaan. Coba lagi sebentar.'
        : response.status >= 500 ? 'Layanan sedang tidak tersedia. Coba lagi nanti.'
          : `Permintaan gagal (HTTP ${response.status}).`;
      throw new ApiError(payload?.error?.message || fallback, response.status);
    }
    if (!payload || !Object.hasOwn(payload, 'data')) throw new ApiError('Format respons layanan tidak dikenali.');
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) throw new ApiError('Waktu menunggu layanan habis.');
    throw new ApiError('Tidak dapat terhubung ke layanan. Untuk demo lokal, pastikan backend aktif dan HP serta laptop memakai Wi-Fi yang sama.');
  } finally {
    clearTimeout(timer);
  }
}

async function core(path, options) {
  const base = resolveCoreUrl(configuredCoreUrl, Platform.OS, Constants.expoConfig?.hostUri, __DEV__);
  return request(base, path, options);
}
const destination = (id) => `/destinations/${encodeURIComponent(id)}`;

export function searchPath({ q = '', category, hidden = false, offset = 0 } = {}) {
  const params = [];
  if (q.trim()) params.push(`q=${encodeURIComponent(q.trim())}`);
  if (category) params.push(`category=${encodeURIComponent(category)}`);
  if (hidden) params.push('hidden=true');
  return `/destinations?${[...params, 'limit=20', `offset=${offset}`].join('&')}`;
}

export function createCachedReader(load, ttl = 5 * 60 * 1000) {
  const cache = new Map();
  return async (key, refresh = false) => {
    const previous = cache.get(key);
    if (!refresh && previous && Date.now() - previous.at < ttl) return previous.result;
    try {
      const result = await load(key);
      if (!result.meta?.stale) {
        if (cache.size >= 100) cache.delete(cache.keys().next().value);
        cache.set(key, { result, at: Date.now() });
      }
      return result;
    } catch (error) {
      if (!previous || Date.now() - previous.at > 15 * 60 * 1000 || (error.status > 0 && error.status < 500 && error.status !== 429)) throw error;
      return { ...previous.result, meta: { ...previous.result.meta, stale: true } };
    }
  };
}

// KotaSiaga is accessed by the existing STB adapter through /conditions.
const conditions = createCachedReader((id) => core(`${destination(id)}/conditions`), 60 * 1000);
const nearby = createCachedReader((id) => request(INTEGRATION_URL, `/nearby/${encodeURIComponent(id)}`));

export const ApiService = {
  search: (filter) => core(searchPath(filter)),
  destination: (id) => core(destination(id)),
  stories: (id) => core(`${destination(id)}/stories`),
  story: (id) => core(`/stories/${encodeURIComponent(id)}`),
  reviews: (id) => core(`${destination(id)}/reviews?limit=20`),
  conditions,
  nearby: (id, refresh) => INTEGRATION_URL ? nearby(id, refresh) : Promise.resolve({ data: null }),
  login: (body) => core('/auth/login', { method: 'POST', body }),
  plans: (token) => core('/plans', { token }),
  addPlan: (token, body) => core('/plans', { method: 'POST', token, body }),
  removePlan: (token, id) => core(`/plans/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  addReview: (token, id, body) => core(`${destination(id)}/reviews`, { method: 'POST', token, body }),
};
