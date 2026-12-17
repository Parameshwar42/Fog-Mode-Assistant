import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outBase = path.join(rootDir, 'bundle');

fs.rmSync(outBase, { recursive: true, force: true });

const handlers = ['api', 'ingestor', 'evaluator', 'watchdog'];

for (const name of handlers) {
  const outDir = path.join(outBase, name);
  fs.mkdirSync(outDir, { recursive: true });
  await build({
    entryPoints: [path.join(rootDir, 'src', 'handlers', `${name}.ts`)],
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    outfile: path.join(outDir, 'index.js'),
    external: ['@aws-sdk/*'],
    sourcemap: true,
  });
  console.log(`Bundled Lambda handler: ${name} -> bundle/${name}/index.js`);
}
