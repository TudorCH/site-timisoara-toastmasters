// Shared helpers for the stats endpoints: Redis (no npm dependency), per-environment key prefix and
// Bucharest-local dates. Works with either database from the Vercel Marketplace:
//   - Upstash, over its REST API: KV_REST_API_URL + KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*)
//   - Redis (Redis Cloud), over a plain connection: REDIS_URL (redis:// or rediss://)
const crypto = require('crypto');

// Vercel lets you pick a prefix when connecting the database (STORAGE_KV_REST_API_URL...), so any
// *_REST_API_URL / *_REDIS_REST_URL with its matching token is accepted.
function findEnv() {
  const env = process.env;
  for (const [u, tk] of [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']]) {
    if (env[u] && env[tk]) return [env[u], env[tk]];
  }
  for (const name of Object.keys(env)) {
    const m = /^(.*)(KV_REST_API|REDIS_REST)_URL$/.exec(name);
    const token = m && env[m[1] + m[2] + '_TOKEN'];
    if (m && token && /^https:\/\//.test(env[name])) return [env[name], token];
  }
  return ['', ''];
}
const [URL_, TOKEN] = findEnv();
// Redis Cloud and other plain Redis servers: a redis:// or rediss:// URL (any *REDIS_URL name).
const REDIS_URL = (() => {
  const env = process.env;
  if (/^rediss?:\/\//.test(env.REDIS_URL || '')) return env.REDIS_URL;
  const name = Object.keys(env).find((n) => /REDIS_URL$/.test(n) && /^rediss?:\/\//.test(env[n]));
  return name ? env[name] : '';
})();
// Names only (never values), shown to logged-in admins when the database isn't found.
const envNames = () => Object.keys(process.env).filter(n => /KV|REDIS|UPSTASH/i.test(n)).sort();

// Preview deployments count separately from production, so testing never mixes into real stats.
const ENV = process.env.VERCEL_ENV || 'development';
const PREFIX = (ENV === 'production' ? 'prod' : ENV) + ':';

const DAY_TTL = 400 * 86400;   // daily counters: ~13 months
const REG_TTL = 365 * 86400;   // form submissions: 12 months, then Redis deletes them

const configured = () => Boolean((URL_ && TOKEN) || REDIS_URL);
const k = key => PREFIX + key;

// Runs several commands in one round trip; returns their results (null for a failed command).
async function pipeline(cmds) {
  if (!configured() || !cmds.length) return cmds.map(() => null);
  if (!(URL_ && TOKEN)) return respPipeline(cmds);
  const res = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!res.ok) throw new Error('Redis ' + res.status + ': ' + (await res.text()).slice(0, 200));
  return (await res.json()).map(r => (r && 'result' in r ? r.result : null));
}

// ── Plain Redis protocol (RESP), for REDIS_URL ─────────────────────────────────────────────────
// One connection per batch: all commands are written at once and the replies read back in order.
// A failed command gives null, like the REST pipeline above.
const net = require('net');
const tls = require('tls');
function respEncode(cmd) {
  let out = '*' + cmd.length + '\r\n';
  for (const a of cmd) { const b = Buffer.from(String(a)); out += '$' + b.length + '\r\n' + b.toString('binary') + '\r\n'; }
  return Buffer.from(out, 'binary');
}
// Parses one reply at `i`; returns [value, nextIndex] or null when more bytes are needed.
function respParse(buf, i) {
  if (i >= buf.length) return null;
  const end = buf.indexOf('\r\n', i);
  if (end < 0) return null;
  const type = String.fromCharCode(buf[i]), line = buf.toString('utf8', i + 1, end);
  if (type === '+') return [line, end + 2];
  if (type === '-') return [{ error: line }, end + 2];
  if (type === ':') return [Number(line), end + 2];
  if (type === '$') {
    const n = Number(line);
    if (n < 0) return [null, end + 2];
    if (buf.length < end + 2 + n + 2) return null;
    return [buf.toString('utf8', end + 2, end + 2 + n), end + 2 + n + 2];
  }
  if (type === '*') {
    const n = Number(line);
    if (n < 0) return [null, end + 2];
    const arr = []; let j = end + 2;
    for (let x = 0; x < n; x++) { const r = respParse(buf, j); if (!r) return null; arr.push(r[0]); j = r[1]; }
    return [arr, j];
  }
  throw new Error('Redis: unexpected reply');
}
function respPipeline(cmds) {
  const u = new URL(REDIS_URL);
  const auth = u.password ? [['AUTH', decodeURIComponent(u.username || 'default'), decodeURIComponent(u.password)]] : [];
  const db = u.pathname && u.pathname.length > 1 ? [['SELECT', u.pathname.slice(1)]] : [];
  const all = auth.concat(db, cmds);
  return new Promise((resolve, reject) => {
    const opts = { host: u.hostname, port: Number(u.port) || 6379 };
    const sock = u.protocol === 'rediss:' ? tls.connect(Object.assign({ servername: u.hostname }, opts)) : net.connect(opts);
    let buf = Buffer.alloc(0), done = false;
    const out = [];
    const finish = (err) => { if (done) return; done = true; sock.destroy(); err ? reject(err) : resolve(out.slice(auth.length + db.length).map((r) => (r && r.error ? null : r))); };
    sock.setTimeout(8000, () => finish(new Error('Redis: timeout')));
    sock.on('error', finish);
    sock.write(Buffer.concat(all.map(respEncode)));   // buffered until the (TLS) connection is up
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      let i = 0, r;
      try {
        while (out.length < all.length && (r = respParse(buf, i))) { out.push(r[0]); i = r[1]; }
      } catch (e) { return finish(e); }
      buf = buf.subarray(i);
      if (out.length > 0 && auth.length && out[0] && out[0].error) return finish(new Error('Redis: ' + out[0].error));
      if (out.length === all.length) finish();
    });
  });
}

// YYYY-MM-DD in Romanian time, `offset` days back.
function day(offset = 0) {
  const d = new Date(Date.now() - offset * 86400000);
  return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Bucharest' });
}

// Secret for hashing and signing; never leaves the server.
const secret = () => process.env.ADMIN_SECRET || TOKEN || process.env.ADMIN_PASSWORD || 'tm-dev-only';
const hmac = (key, msg) => crypto.createHmac('sha256', key).update(msg).digest('hex');

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}

// Counts a named event for today (form submission, Toasty message, outbound click...).
function eventCmds(name, date = day()) {
  const key = k('ev:' + date);
  return [['HINCRBY', key, name, 1], ['EXPIRE', key, DAY_TTL]];
}

module.exports = { configured, pipeline, k, day, hmac, secret, clientIp, eventCmds, envNames, DAY_TTL, REG_TTL, ENV };
