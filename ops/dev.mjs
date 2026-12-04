// Local test server: serves the site and runs /api/* the way Vercel does.
// Uses an in-memory store unless KV_REST_API_URL / KV_REST_API_TOKEN are set.
//   node dev.mjs            → http://localhost:3000   (volunteers open, admin code 0000)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.css': 'text/css', '.pdf': 'application/pdf', '.bin': 'application/octet-stream' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.status = c => { res.statusCode = c; return res; };
  res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
  try {
    if (url.pathname.startsWith('/api/')) {
      if (process.env.SQ_TEST_OFFLINE_FILE && existsSync(process.env.SQ_TEST_OFFLINE_FILE)) return req.socket.destroy();   // testing only: simulate no signal
      const name = url.pathname.slice(5).replace(/[^a-z]/g, '');
      const mod = await import(pathToFileURL(join(root, 'api', name + '.js')).href);
      req.query = Object.fromEntries(url.searchParams);
      let raw = ''; for await (const c of req) raw += c;
      req.body = raw;
      return await mod.default(req, res);
    }
    let p = url.pathname === '/' ? '/index.html' : url.pathname;
    if (p.includes('..')) throw 0;
    const data = await readFile(join(root, p));
    res.setHeader('Content-Type', TYPES[extname(p)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.end(data);
  } catch {
    res.statusCode = 404; res.end('not found');
  }
}).listen(port, () => console.log(`STEMQUEST ops on http://localhost:${port}  (volunteers open, admin code ${process.env.ADMIN_PIN || '0000'})`));
