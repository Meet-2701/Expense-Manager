type Bucket = { failures: number; first: number };

const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

// Per-instance and in-memory on purpose: one user, one passcode. A restart
// clears it. Not a substitute for a WAF, just a brake on guessing.
const buckets = new Map<string, Bucket>();

export function tooManyFailures(key: string): boolean {
  const bucket = buckets.get(key);
  if (!bucket) return false;
  if (Date.now() - bucket.first > WINDOW_MS) {
    buckets.delete(key);
    return false;
  }
  return bucket.failures >= LIMIT;
}

export function registerFailure(key: string): void {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.first > WINDOW_MS) {
    buckets.set(key, { failures: 1, first: now });
    return;
  }
  bucket.failures += 1;
}

export function clearFailures(key: string): void {
  buckets.delete(key);
}
