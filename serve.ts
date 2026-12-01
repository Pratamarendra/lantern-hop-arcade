// Serve game/ on http://localhost:8080 for play-testing in a desktop
// browser. Static files only, no network requests.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = createServer(async (request, response) => {
  // Strip the query string: ?shot=...&seed=... must still serve the file.
  const pathname = request.url.split('?')[0];
  const path = pathname === '/' ? '/index.html' : pathname;
  try {
    const body = await readFile(join(here, 'game', path));
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end('not found');
  }
});

server.listen(8080, () => console.log('Lantern Hop at http://localhost:8080'));
