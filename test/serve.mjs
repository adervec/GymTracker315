// Tiny zero-dependency static file server for the test suite (and ad-hoc local
// previewing). Serves the repo root so Playwright can load gym-tracker.html over
// http://127.0.0.1 -- a "secure context", which the File System Access API and
// other Chromium features the app probes require (file:// is flakier for those).
//   node test/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 4321;
const QUIET = process.argv.includes('--quiet'); // tests make no sound (house standard)
const HUSH = '<script>(() => { const s = globalThis.speechSynthesis; if (!s) return; const say = s.speak.bind(s); s.speak = (u) => { try { u.volume = 0; } catch {} return say(u); }; })()</script>';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const server = createServer(async (req, res) => {
  try {
    let pathname = decodeURIComponent((req.url || '/').split('?')[0]);
    if (pathname === '/') pathname = '/gym-tracker.html';
    const file = normalize(join(root, pathname));
    // Contain to repo root (block path-traversal).
    if (file !== root.replace(/[\\/]$/, '') && !file.startsWith(root.endsWith(sep) ? root : root + sep)) {
      res.writeHead(403); res.end('forbidden'); return;
    }
    let body = await readFile(file);
    // --quiet (the test run): speech at volume 0, since Windows speech ignores Chrome's --mute-audio
    if (QUIET && /\.html$/i.test(file)) { const h = body.indexOf('<head'), at = h < 0 ? 0 : body.indexOf('>', h) + 1; if (at > 0) body = Buffer.concat([body.subarray(0, at), Buffer.from(HUSH), body.subarray(at)]); }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`gymtracker test server: ${root} -> http://127.0.0.1:${port}/gym-tracker.html`);
});
