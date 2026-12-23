const REQUEST_TIMEOUT_MS = 6_000;

/** Requête JSON avec délai maximal, mise en cache côté serveur pendant `revalidate` secondes. */
export async function fetchJson<T>(url: string, revalidate: number, headers?: Record<string, string>): Promise<T> {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    next: { revalidate },
  });
  if (!response.ok) throw new Error(`${new URL(url).hostname} a répondu ${response.status}`);
  return (await response.json()) as T;
}
