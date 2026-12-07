/**
 * Simulated network behaviour for mock services: latency + opt-in failures.
 * Dev switches (URL query params, read on every call):
 *   ?fail=kpis,leads    make the named service calls throw (or ?fail=all)
 *   ?delay=3000         force latency in ms (to inspect loading states)
 * Remove this wrapper when a service is backed by a real API.
 */
export async function simulate<T>(name: string, produce: () => T): Promise<T> {
  const params = new URLSearchParams(window.location.search);
  const delay = Number(params.get('delay') ?? 250 + Math.random() * 450);
  await new Promise((r) => setTimeout(r, delay));
  const fail = (params.get('fail') ?? '').split(',').map((s) => s.trim());
  if (fail.includes('all') || fail.includes(name)) {
    throw new Error(`Mock failure for "${name}" (remove ?fail= from the URL)`);
  }
  return produce();
}
