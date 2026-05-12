import { createServer } from 'node:http';
import { createHoopProxyApp } from './app.ts';

const port = Number(process.env.PORT ?? process.env.HOOP_PROXY_PORT ?? 8787);
const host = process.env.HOOP_PROXY_HOST ?? '0.0.0.0';

const server = createServer(createHoopProxyApp());

server.listen(port, host, () => {
  console.log(`hoop-proxy listening on http://${host}:${port}`);
});
