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

// ── Encryption at rest (GDPR) ─────────────────────────────────────────────────────────────────
// Every value written to Redis (SET, HSET, SADD) is encrypted with AES-256-GCM under DATA_KEY
// (32 random bytes, base64 or hex, set in Vercel); replies are decrypted here, so the handlers never
// see the difference. Numbers stay plain: counters (INCR, HINCRBY) and timestamps are no personal data.
// A value reads "e1.<key id>:<base64url iv|ciphertext|tag>"; anything without the marker is old plain
// data and passes through. Set members are encrypted with an IV derived from the value, so SADD still
// deduplicates. DATA_KEY_OLD (same format, comma separated) keeps older keys readable after a rotation.
// Losing DATA_KEY means losing the data: keep a copy outside Vercel.
const MARK = /^e1\.([0-9a-f]{8}):([A-Za-z0-9_-]+)$/;
function parseKey(v) {
  const s = String(v || '').trim();
  const b = /^[0-9a-f]{64}$/i.test(s) ? Buffer.from(s, 'hex') : Buffer.from(s, 'base64');
  if (b.length === 32) return b;
  // any other secret of at least 16 characters (a passphrase): the key is its SHA-256
  return s.length >= 16 ? crypto.createHash('sha256').update(s, 'utf8').digest() : null;
}
const sub = (key, label) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), Buffer.from('tm-redis:' + label), 32));
function keyring() {
  if (keyring.cache !== undefined) return keyring.cache;
  const main = parseKey(process.env.DATA_KEY);
  const mk = (raw) => ({ id: crypto.createHash('sha256').update(raw).digest('hex').slice(0, 8), enc: sub(raw, 'enc'), det: sub(raw, 'det'), name: sub(raw, 'name') });
  const all = [main].concat(String(process.env.DATA_KEY_OLD || '').split(',').map(parseKey)).filter(Boolean).map(mk);
  return (keyring.cache = { cur: main ? all[0] : null, byId: Object.fromEntries(all.map((x) => [x.id, x])) });
}
const encOn = () => !!keyring().cur;
const plainOk = (v) => v == null || /^-?\d+(\.\d+)?$/.test(String(v)) || MARK.test(String(v));
function seal(v, det) {
  if (plainOk(v)) return v;
  const K = keyring().cur;
  const s = Buffer.from(String(v), 'utf8');
  const iv = det ? crypto.createHmac('sha256', K.det).update(s).digest().subarray(0, 12) : crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', K.enc, iv);
  const out = Buffer.concat([iv, c.update(s), c.final(), c.getAuthTag()]);
  return 'e1.' + K.id + ':' + out.toString('base64url');
}
function open(v) {
  if (typeof v !== 'string') return Array.isArray(v) ? v.map(open) : v;
  const m = MARK.exec(v);
  if (!m) return v;
  const K = keyring().byId[m[1]];
  if (!K) throw new Error('Datele sunt criptate cu o cheie care lipsește (DATA_KEY).');
  const b = Buffer.from(m[2], 'base64url');
  const d = crypto.createDecipheriv('aes-256-gcm', K.enc, b.subarray(0, 12));
  d.setAuthTag(b.subarray(b.length - 16));
  return Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()]).toString('utf8');
}
// A key name built from a person's name ("dash:mentor:<name>"): a keyed hash instead, when encryption is on
const pseudo = (x) => (encOn() ? 'p' + crypto.createHmac('sha256', keyring().cur.name).update(String(x)).digest('hex').slice(0, 24) : String(x));
// The values a command writes: SET's value, HSET's values, SADD's members (deterministic)
function sealCmd(cmd) {
  const c = String(cmd[0]).toUpperCase();
  if (c === 'SET') return [cmd[0], cmd[1], seal(cmd[2])].concat(cmd.slice(3));
  if (c === 'HSET' || c === 'HMSET') return cmd.map((x, i) => (i >= 3 && i % 2 === 1 ? seal(x) : x));
  if (c === 'SADD') return cmd.map((x, i) => (i >= 2 ? seal(x, true) : x));
  if (c === 'SREM' || c === 'SISMEMBER') return cmd.map((x, i) => (i >= 2 ? seal(x, true) : x));
  return cmd;
}
// The values a write carries (not the key, fields or options like EX / NX)
function valuesOf(cmd) {
  const c = String(cmd[0]).toUpperCase();
  if (c === 'SET') return [cmd[2]];
  if (c === 'HSET' || c === 'HMSET') return cmd.filter((x, i) => i >= 3 && i % 2 === 1);
  if (c === 'SADD') return cmd.slice(2);
  return [];
}
function guardPlain(cmds) {
  // Production never writes personal data in clear: without DATA_KEY the write is refused
  if (ENV === 'production' && cmds.some((c) => valuesOf(c).some((x) => !plainOk(x)))) {
    throw new Error('Criptarea datelor nu e configurată (DATA_KEY lipsește în Vercel). Nu salvez date necriptate.');
  }
}

// Runs several commands in one round trip; returns their results (null for a failed command).
async function pipeline(cmds) {
  if (!module.exports.configured() || !cmds.length) return cmds.map(() => null);
  if (encOn()) cmds = cmds.map(sealCmd); else guardPlain(cmds);
  const out = await module.exports.transport(cmds);
  return out.map((r, i) => {
    const v = open(r);
    // a set may hold a name both in clear (before the migration) and encrypted: one of each
    return Array.isArray(v) && /^SMEMBERS$/i.test(cmds[i][0]) ? [...new Set(v)] : v;
  });
}
// The raw round trip to Redis (Upstash REST or plain Redis); tests replace it with an in-memory store
async function transport(cmds) {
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
// One connection per warm function instance, reused by every request it serves: a new TLS connection
// (plus AUTH) costs several round trips, and the dashboard makes a few batches per page.
// Batches are written back to back and Redis answers in order, so each takes the next replies.
let conn = null;
function connect() {
  const u = new URL(REDIS_URL);
  const opts = { host: u.hostname, port: Number(u.port) || 6379 };
  const sock = u.protocol === 'rediss:' ? tls.connect(Object.assign({ servername: u.hostname }, opts)) : net.connect(opts);
  const c = { sock, buf: Buffer.alloc(0), queue: [], dead: false, used: false };
  const fail = (err) => {
    if (c.dead) return;
    c.dead = true; if (conn === c) conn = null;
    sock.destroy();
    c.queue.splice(0).forEach((q) => q.reject(Object.assign(err || new Error('Redis: connection closed'), { started: q.got > 0 })));
  };
  sock.setNoDelay(true);
  sock.setKeepAlive(true, 30000);
  sock.on('error', fail);
  sock.on('close', () => fail(new Error('Redis: connection closed')));
  sock.on('data', (chunk) => {
    c.buf = c.buf.length ? Buffer.concat([c.buf, chunk]) : chunk;
    let i = 0, r;
    try {
      while (c.queue.length && (r = respParse(c.buf, i))) {
        const q = c.queue[0];
        q.out.push(r[0]); q.got++; i = r[1];
        if (q.got === q.n) { c.queue.shift(); clearTimeout(q.timer); q.resolve(q.out); }
      }
    } catch (e) { c.buf = Buffer.alloc(0); return fail(e); }
    c.buf = c.buf.subarray(i);
  });
  // AUTH and SELECT once, at the start of the connection
  const setup = [];
  if (u.password) setup.push(['AUTH', decodeURIComponent(u.username || 'default'), decodeURIComponent(u.password)]);
  if (u.pathname && u.pathname.length > 1) setup.push(['SELECT', u.pathname.slice(1)]);
  c.ready = setup.length ? send(c, setup).then((r) => { if (r[0] && r[0].error) throw new Error('Redis: ' + r[0].error); }) : Promise.resolve();
  c.ready.catch(fail);
  return c;
}
function send(c, cmds) {
  return new Promise((resolve, reject) => {
    const q = { n: cmds.length, got: 0, out: [], resolve, reject };
    q.timer = setTimeout(() => { if (!c.dead) { c.dead = true; if (conn === c) conn = null; c.sock.destroy(); } reject(new Error('Redis: timeout')); }, 8000);
    c.queue.push(q);
    c.sock.write(Buffer.concat(cmds.map(respEncode)));   // buffered until the (TLS) connection is up
  });
}
async function respPipeline(cmds, retried) {
  if (!conn || conn.dead) conn = connect();
  const c = conn, reused = c.used;
  c.used = true;
  try {
    await c.ready;
    const out = await send(c, cmds);
    return out.map((r) => (r && r.error ? null : r));
  } catch (e) {
    // A connection kept from an earlier request may have been closed by the server while the
    // function slept: try once more on a new one, unless Redis already started answering.
    if (reused && !retried && !e.started) { if (conn === c) conn = null; return respPipeline(cmds, true); }
    throw e;
  }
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

// Encrypts what is still in clear under this environment's prefix (admin action "encrypt-all"); idempotent.
// Strings and hash values are rewritten encrypted (the TTL stays), set members moved to their encrypted form.
async function encryptAll(renames) {
  if (!encOn()) throw new Error('DATA_KEY nu e setată: nu am cu ce cripta.');
  const T = module.exports.transport, n = { keys: 0, strings: 0, fields: 0, members: 0, renamed: 0 };
  // keys named after a person: their new, pseudonymous name (from the caller)
  for (const [from, to] of renames || []) {
    const [ex, dest] = await T([['EXISTS', from], ['EXISTS', to]]);
    if (ex && !dest) { await T([['RENAME', from, to]]); n.renamed++; }
  }
  let cursor = '0';
  do {
    const [r] = await T([['SCAN', cursor, 'MATCH', PREFIX + '*', 'COUNT', 200]]);
    cursor = String(r[0]);
    const keys = r[1] || [];
    const types = keys.length ? await T(keys.map((x) => ['TYPE', x])) : [];
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i], t = types[i];
      n.keys++;
      if (t === 'string') {
        const [v] = await T([['GET', key]]);
        if (!plainOk(v)) { await T([['SET', key, seal(v), 'KEEPTTL']]); n.strings++; }
      } else if (t === 'hash') {
        const [flat] = await T([['HGETALL', key]]);
        const set = [];
        for (let j = 0; j < (flat || []).length; j += 2) if (!plainOk(flat[j + 1])) set.push(flat[j], seal(flat[j + 1]));
        if (set.length) { await T([['HSET', key].concat(set)]); n.fields += set.length / 2; }
      } else if (t === 'set') {
        const [mem] = await T([['SMEMBERS', key]]);
        const clear = (mem || []).filter((x) => !plainOk(x));
        if (clear.length) { await T([['SADD', key].concat(clear.map((x) => seal(x, true))), ['SREM', key].concat(clear)]); n.members += clear.length; }
      }
    }
  } while (cursor !== '0');
  return n;
}

module.exports = { configured, pipeline, transport, encryptAll, encOn, pseudo, k, day, hmac, secret, clientIp, eventCmds, envNames, DAY_TTL, REG_TTL, ENV };
