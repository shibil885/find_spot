import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, 'dist-bundle');

if (!existsSync(outDir)) {
  mkdirSync(outDir, { recursive: true });
}

// Copy package.json and .env for the bundle
copyFileSync(join(__dirname, 'package.json'), join(outDir, 'package.json'));
if (existsSync(join(__dirname, '.env'))) {
  copyFileSync(join(__dirname, '.env'), join(outDir, '.env'));
}

// Copy prisma folder
import { cpSync } from 'fs';
try {
  cpSync(join(__dirname, 'prisma'), join(outDir, 'prisma'), { recursive: true });
} catch (e) {
  console.log('Prisma folder copy failed:', e.message);
}

await build({
  entryPoints: [join(__dirname, 'src/main.ts')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outdir: outDir,
  external: ['@prisma/client', 'bcrypt', 'sharp', 'pg-native'],
  alias: {
    '@/*': join(__dirname, 'src/*'),
  },
  define: {
    'process.env.NODE_ENV': '"development"',
  },
  banner: {
    js: 'import { createRequire } from "module"; import { fileURLToPath } from "url"; import { dirname, join } from "path"; const require = createRequire(import.meta.url); const __filename = fileURLToPath(import.meta.url); const __dirname = dirname(__filename);',
  },
  loader: {
    '.ts': 'ts',
  },
  tsconfig: join(__dirname, 'tsconfig.json'),
  sourcemap: true,
});

console.log('Bundle created in', outDir);