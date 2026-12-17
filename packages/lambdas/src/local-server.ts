import http from 'node:http';
import { routeRequest } from './handlers/api.js';

const PORT = Number(process.env.PORT || 4000);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const body = chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : null;

  const result = await routeRequest(req.method || 'GET', url.pathname, body);
  if (typeof result === 'string') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(result);
    return;
  }

  res.writeHead(result.statusCode || 200, result.headers as Record<string, string>);
  res.end(result.body || '');
});

server.listen(PORT, () => {
  console.log(`Fog Mode local API & EventBridge/SNS emulator listening on http://localhost:${PORT}`);
});
