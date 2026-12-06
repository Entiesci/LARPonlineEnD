import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');           // workspace root
const SRC = path.join(ROOT, '双人本-我亲爱的侦探小姐');
const OUT = path.join(ROOT, '项目', 'extract');
const PORT = Number(process.env.PORT || 8791);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function listDocs(dir, base = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + '/' + ent.name : ent.name;
    if (ent.isDirectory()) out.push(...listDocs(path.join(dir, ent.name), rel));
    else if (/\.(pdf|jpe?g|png)$/i.test(ent.name)) out.push(rel);
  }
  return out;
}

function safeJoin(root, rel) {
  const p = path.resolve(root, rel);
  if (!p.startsWith(path.resolve(root))) throw new Error('bad path ' + rel);
  return p;
}

async function readBody(req, limit = 512 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new Error('body too large');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/manifest') {
      const files = listDocs(SRC).map((rel) => ({
        rel,
        url: '/src/' + encodeURI(rel),
        slug: rel.replace(/\.(pdf|jpe?g|png)$/i, '').replace(/[\\/]/g, '__'),
      }));
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ files }));
    }
    if (req.method === 'POST' && url.pathname === '/save') {
      const rel = url.searchParams.get('path') || '';
      const target = safeJoin(OUT, rel);
      await fsp.mkdir(path.dirname(target), { recursive: true });
      const body = await readBody(req);
      await fsp.writeFile(target, body);
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, path: rel, bytes: body.length }));
    }
    if (req.method === 'POST' && url.pathname === '/log') {
      const body = await readBody(req, 4 * 1024 * 1024);
      fs.appendFileSync(path.join(OUT, 'log.txt'), body.toString('utf8') + '\n');
      res.writeHead(200); return res.end('ok');
    }
    // static
    let rel = decodeURIComponent(url.pathname);
    let rootDir = ROOT;
    if (rel.startsWith('/src/')) { rootDir = SRC; rel = rel.slice(5); }
    let p = safeJoin(rootDir, rel.replace(/^\//, ''));
    let st;
    try { st = await fsp.stat(p); } catch { st = null; }
    if (st && st.isDirectory()) { p = path.join(p, 'index.html'); try { st = await fsp.stat(p); } catch { st = null; } }
    if (!st) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(p).toLowerCase();
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      'content-length': st.size,
      'accept-ranges': 'bytes',
      'cache-control': 'no-store',
    };
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      if (m) {
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Number(m[2]) : st.size - 1;
        headers['content-length'] = end - start + 1;
        headers['content-range'] = `bytes ${start}-${end}/${st.size}`;
        res.writeHead(206, headers);
        return fs.createReadStream(p, { start, end }).pipe(res);
      }
    }
    res.writeHead(200, headers);
    fs.createReadStream(p).pipe(res);
  } catch (err) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end(String(err && err.stack || err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`server on http://127.0.0.1:${PORT} root=${ROOT}`);
});
