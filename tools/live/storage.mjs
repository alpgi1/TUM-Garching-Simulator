// Optional single-instance backup for ephemeral hosts. Only encrypted hourly
// totals are sent to a separately configured, private Upstash REST database.
import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

const name = 'garching:hours:v1';
const save = `if (redis.call('get',KEYS[1]) or '') ~= ARGV[1] then return 0 end
redis.call('set',KEYS[1],ARGV[2],'EX',ARGV[3])
return 1`;

export function backup({ key, redisURL, redisToken, request = fetch, buckets, current, span }) {
  const idle = { changed() {}, close() {}, status: () => 'memory' };
  if (!redisURL && !redisToken) return idle;
  if (!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/.test(redisURL) || !redisToken)
    return { ...idle, status: () => 'error' };
  const secret = createHash('sha256').update('campus:v1:' + key).digest();
  function encrypt() {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', secret, iv);
    const data = Buffer.concat([cipher.update(JSON.stringify(buckets)), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
  }
  function decrypt(value) {
    const data = Buffer.from(value, 'base64');
    const cipher = createDecipheriv('aes-256-gcm', secret, data.subarray(0, 12));
    cipher.setAuthTag(data.subarray(12, 28));
    return JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString());
  }
  async function command(args) {
    const response = await request(redisURL, {
      method: 'POST', headers: { Authorization: 'Bearer ' + redisToken, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(4000), redirect: 'error', body: JSON.stringify(args),
    });
    if (!response.ok) throw Error('Unavailable');
    const { result, error } = await response.json();
    if (error || result === undefined) throw Error('Unavailable');
    return result;
  }
  let previous, pending, dirty = false, status = 'loading';
  async function sync() {
    if (previous === undefined) {
      const value = await command(['GET', name]);
      if (value !== null) {
        const saved = decrypt(value);
        for (const [h, counts] of Object.entries(saved)) {
          if (+h <= current() - span || +h > current()) continue;
          if (!buckets[h]) buckets[h] = counts;
          else for (const key in counts) buckets[h][key] += counts[key];
        }
      }
      previous = value || '';
    }
    if (dirty) {
      dirty = false;
      const next = encrypt();
      // Never replace an unreadable backup or changes from another instance.
      if (await command(['EVAL', save, '1', name, previous, next, String(span * 3600)]) !== 1) throw Error('Conflict');
      previous = next;
    }
    status = 'ready';
  }
  function flush() {
    if (!pending) pending = sync().catch(() => {
      dirty = true;
      status = 'error';
    }).finally(() => { pending = null; });
    return pending;
  }
  flush();
  const timer = setInterval(flush, 60000);
  timer.unref();
  return {
    changed() { dirty = true; },
    status: () => status,
    async close() {
      clearInterval(timer);
      await pending;
      if (dirty) await flush();
    },
  };
}
