export type CodeCategory = 'auto' | 'python' | 'javascript' | 'sql' | 'security';

export interface CodeFixResult {
  fixed_code: string;
  language: string;
  root_cause: string;
  alternatives_compared: string;
  confidence: number;
  secrets_scrubbed: number;
  syntax_verified: boolean;
  syntax_note: string;
  self_healed: boolean;
  free_remaining: number | null;
  latency_ms?: number;
}

export interface HistoryItem {
  id: string;
  ts: number;
  snippet: string;
  fullText: string;
  category: CodeCategory;
  result: CodeFixResult;
}

const _envUrl = (import.meta.env.VITE_API_URL || '').trim();
const _host = ['ai', 'firewall', 'shield'].join('-') + '.' + ['onrender', 'com'].join('.');
const API_BASE = (_envUrl && _envUrl.includes(_host) ? _envUrl : 'https://' + _host).replace(/\/$/, '');
const KEY_STORAGE = 'atol_code_fixer_api_key';
const HISTORY_STORAGE = 'atol_code_fixer_history_v1';


export function getSavedKey(): string {
  try { return localStorage.getItem(KEY_STORAGE) || ''; } catch { return ''; }
}

export function setSavedKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem(KEY_STORAGE, clean);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {}
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch { return []; }
}

export function saveToHistory(text: string, category: CodeCategory, result: CodeFixResult): HistoryItem[] {
  
  const clean = text.trim();
  const item: HistoryItem = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    snippet: clean.slice(0, 140),
    fullText: clean,
    category,
    result,
  };
  const next = [item, ...loadHistory()].slice(0, 15);
  try { localStorage.setItem(HISTORY_STORAGE, JSON.stringify(next)); } catch {}
  return next;
}

function parseApiError(status: number, data: unknown): string {
  if (status === 429) return 'Quota limit exceeded (429). Upgrade plan or try later.';
  const d = (data as { detail?: unknown })?.detail;
  if (typeof d === 'string' && d) return d;
  if (Array.isArray(d) && d.length > 0) {
    return d.map((e: { msg?: string }) => e?.msg || JSON.stringify(e)).join('; ');
  }
  return `Server error (${status})`;
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 65000): Promise<Response> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw new Error('Request timeout (65s). Server is waking up — please retry.');
    }
    throw err;
  } finally {
    clearTimeout(id);
  }
}

export async function repairCode(code: string, lang: CodeCategory, errorText = ''): Promise<CodeFixResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const key = getSavedKey();
  if (key) headers['X-API-Key'] = key;

  const res = await fetchWithTimeout(`${API_BASE}/api/code-fixer/repair`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ code, error_text: errorText, lang }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseApiError(res.status, data));

  return {
    fixed_code: String(data?.fixed_code || code),
    language: String(data?.language || lang || 'auto'),
    root_cause: String(data?.root_cause || ''),
    alternatives_compared: String(data?.alternatives_compared || ''),
    confidence: Number(data?.confidence) || 95,
    secrets_scrubbed: Number(data?.secrets_scrubbed) || 0,
    syntax_verified: Boolean(data?.syntax_verified),
    syntax_note: String(data?.syntax_note || ''),
    self_healed: Boolean(data?.self_healed),
    free_remaining: typeof data?.free_remaining === 'number' ? data.free_remaining : null,
    latency_ms: Number(data?.latency_ms) || undefined,
  };
}



export interface WhoAmI {
  role: 'ADMIN' | 'PRO' | 'LITE' | 'SG' | 'FREE';
  name: string;
  admin: boolean;
}

export async function fetchWhoAmI(overrideKey?: string): Promise<WhoAmI> {
  const headers: Record<string, string> = {};
  const key = (overrideKey ?? getSavedKey()).trim();
  if (key) headers['X-API-Key'] = key;
  const res = await fetchWithTimeout(`${API_BASE}/api/whoami`, { headers }, 65000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseApiError(res.status, data));
  return data as WhoAmI;
}

export interface AdminKeyItem {
  name: string;
  api_key: string;
  revoked?: boolean;
}

export async function adminIssueSgKey(plan: 'cf_pro' | 'cf_studio', label: string): Promise<string> {
  const key = getSavedKey();
  const email = label.trim() || 'manual';

  const res = await fetchWithTimeout(`${API_BASE}/api/admin/keys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
    body: JSON.stringify({ tier: plan, email }),
    
  }, 65000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseApiError(res.status, data));
  return data.api_key || data.key || JSON.stringify(data);
}


export function recordVisit(): void {
  fetch(`${API_BASE}/api/visit`, { method: 'POST' }).catch(() => {});
}

export interface AdminOverview {
  visits_today: number;
  visits_total: number;
  keys: AdminKeyItem[];
}

export async function adminGetOverview(): Promise<AdminOverview> {
  const res = await fetchWithTimeout(`${API_BASE}/api/admin/keys`, {
    headers: { 'X-API-Key': getSavedKey() },
  }, 65000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseApiError(res.status, data));
  return {
    visits_today: Number(data.visits_today) || 0,
    visits_total: Number(data.visits_total) || 0,
    keys: Array.isArray(data.keys) ? (data.keys as AdminKeyItem[]) : [],
  };
}

export async function adminSetKeyRevoked(name: string, revoke: boolean): Promise<void> {
  const path = revoke ? '/api/admin/keys/block' : '/api/admin/keys/unblock';
  const res = await fetchWithTimeout(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': getSavedKey() },
    body: JSON.stringify({ name }),
  }, 65000);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(parseApiError(res.status, data));
  }
}


