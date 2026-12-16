// Local development preview. Serves only the generated installer on loopback.
const { readFileSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const path = require('node:path');

const port = Number(process.argv[2] ?? 8787);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error('Choose a local port between 1024 and 65535.');
  process.exit(1);
}

const version = JSON.parse(readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;
const filename = `THEIA-${version}.html`;
const artifact = path.join(__dirname, 'dist', filename);
const origin = `http://127.0.0.1:${port}`;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

const server = createServer(async (request, response) => {
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(request.headers.host)) {
    response.writeHead(400, headers).end();
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
    return;
  }
  const pathname = request.url.split('?')[0];
  if (pathname !== '/' && pathname !== `/${filename}`) {
    response.writeHead(404, headers).end();
    return;
  }
  try {
    const body = await readFile(artifact);
    response.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    const message = error.code === 'ENOENT' ? 'Build the installer with python3 build_local.py first.' : 'Could not read the installer build.';
    response.writeHead(503, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' }).end(message);
  }
});

server.on('error', error => {
  console.error(`Could not start the THEIA development preview at ${origin}: ${error.message}`);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log(`THEIA ${version} development preview: ${origin}/`));
