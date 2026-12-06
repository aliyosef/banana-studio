/* First-run setup client.
   The setup routes are version-neutral on the API (`/api/install`), while
   everything else is versioned (`/api/v1/...`), so this cannot go through the
   usual `api()` helper — it would prefix `/v1` and miss them. These calls also
   carry no token: they exist precisely for the moment before any account does. */

import { API_URL } from './api';

/** `/api/v1` -> `/api`, `http://host:4000/api/v1` -> `http://host:4000/api`. */
const SETUP_BASE = API_URL.replace(/\/v\d+\/?$/, '');

export interface DbConfig {
  host: string;
  port: number;
  name: string;
  user: string;
  password?: string;
}

export interface AdminAccount {
  name: string;
  email: string;
  password: string;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SETUP_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as
    | { data?: T; message?: string | string[] }
    | null;

  if (!res.ok) {
    const raw = json?.message;
    const message = Array.isArray(raw) ? raw.join(', ') : raw;
    throw new Error(message || `Request failed (${res.status})`);
  }
  // The API wraps successful bodies in `{ data }`; tolerate both shapes.
  return json && 'data' in json ? (json.data as T) : (json as unknown as T);
}

/** Has this instance been set up already? Used to decide whether to show setup. */
export async function getInstallStatus(): Promise<{ installed: boolean }> {
  const res = await fetch(`${SETUP_BASE}/install/status`);
  if (!res.ok) throw new Error(`Could not reach the API (${res.status})`);
  const json = (await res.json()) as { data?: { installed: boolean }; installed?: boolean };
  return { installed: Boolean(json.data?.installed ?? json.installed) };
}

/** Ask the API to open a real connection with these credentials. */
export function testDbConnection(db: DbConfig): Promise<{ ok: boolean; message: string }> {
  return post('/install/test-db', db);
}

/** Create the owner account and close setup for good. */
export function runInstall(admin: AdminAccount): Promise<{ installed: boolean }> {
  return post('/install', { admin });
}
