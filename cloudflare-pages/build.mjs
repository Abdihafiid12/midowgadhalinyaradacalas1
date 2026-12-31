import { cp, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('cloudflare-pages/public/', root);
await mkdir(output, { recursive: true });
await cp(new URL('Frontend/dist/', root), output, { recursive: true });
for (const file of ['_worker.js', '_routes.json']) {
  await cp(new URL(file, import.meta.url), new URL(file, output));
}
