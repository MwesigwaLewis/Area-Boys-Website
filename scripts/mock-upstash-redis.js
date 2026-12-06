// Minimal local stand-in for Upstash Redis's REST API — for real local
// end-to-end testing only. Implements exactly the 8 commands src/lib/storage
// uses (get, set, del, expire, keys, sadd, smembers, srem) against an
// in-memory store, matching Upstash's request/response shape:
//   POST {baseUrl}  body: ["command", ...args]  ->  { "result": ... }
const http = require('http');

const store = new Map(); // key -> string value
const sets = new Map(); // key -> Set<string>
const PORT = 8079;

function globToRegex(glob) {
  const escaped = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`);
}

function handleCommand(cmd) {
  const [name, ...args] = cmd;
  switch (String(name).toLowerCase()) {
    case 'get': {
      const [key] = args;
      return store.has(key) ? store.get(key) : null;
    }
    case 'set': {
      const [key, value] = args; // ignore nx/xx/ex/etc. options for this local mock
      store.set(key, value);
      return 'OK';
    }
    case 'del': {
      let count = 0;
      for (const key of args) {
        if (store.delete(key)) count++;
        if (sets.delete(key)) count++;
      }
      return count;
    }
    case 'expire': {
      // No real TTL semantics needed for local testing; treat as a no-op success.
      return store.has(args[0]) ? 1 : 0;
    }
    case 'keys': {
      const pattern = args[0] || '*';
      const re = globToRegex(pattern);
      const allKeys = new Set([...store.keys(), ...sets.keys()]);
      return [...allKeys].filter((k) => re.test(k));
    }
    case 'sadd': {
      const [key, ...members] = args;
      if (!sets.has(key)) sets.set(key, new Set());
      const s = sets.get(key);
      let added = 0;
      for (const m of members) {
        if (!s.has(m)) { s.add(m); added++; }
      }
      return added;
    }
    case 'smembers': {
      const [key] = args;
      return sets.has(key) ? [...sets.get(key)] : [];
    }
    case 'srem': {
      const [key, ...members] = args;
      if (!sets.has(key)) return 0;
      const s = sets.get(key);
      let removed = 0;
      for (const m of members) {
        if (s.delete(m)) removed++;
      }
      return removed;
    }
    default:
      console.warn(`[mock-redis] Unimplemented command: ${name}`);
      return null;
  }
}

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    try {
      const parsed = JSON.parse(body);
      const isPipeline = req.url === '/pipeline' || req.url === '/multi-exec';
      if (isPipeline) {
        // Body is an array of command arrays; respond with an array of
        // {result} objects in the same order — matches Upstash's pipeline API.
        const results = parsed.map((cmd) => ({ result: handleCommand(cmd) }));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(results));
        return;
      }
      const result = handleCommand(parsed);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ result }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err) }));
    }
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-redis] listening on http://localhost:${PORT}`);
});
