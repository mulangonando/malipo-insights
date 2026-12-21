// SPARQL client — now routed through the authenticated gateway (/sparql).
// Sends the JWT as a Bearer token; a 401 clears it so the app returns to login.

import { apiBase, getToken, logout } from './auth.js';

export function getEndpoint() {
  return `${apiBase()}/sparql`;
}

// Thrown on 401 so callers (App) can drop back to the login screen.
export class AuthError extends Error {}

// Runs a SELECT and returns an array of plain objects: one per binding row,
// each key mapped to the binding's string value (type info dropped — callers cast).
export async function postSparql(query, endpoint = getEndpoint()) {
  const token = getToken();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/sparql-results+json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: new URLSearchParams({ query }).toString(),
  });
  if (res.status === 401) {
    logout();
    throw new AuthError('Session expired — please sign in again.');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`SPARQL ${res.status} ${res.statusText}: ${text.slice(0, 300)}`);
  }
  const json = await res.json();
  const bindings = json?.results?.bindings ?? [];
  return bindings.map((b) =>
    Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])),
  );
}
