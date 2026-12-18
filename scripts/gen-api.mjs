// Writes src/api/schema.d.ts from the API's openapi.json (PLAN.md §3).
// Usage: OPENAPI_URL=<url or file> pnpm gen:api. The URL can also come from .env.local.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

function fromEnvFile(name) {
  for (const file of ['.env.local', '.env']) {
    if (!existsSync(file)) continue;
    const line = readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    if (line) return line.slice(name.length + 1).trim();
  }
  return undefined;
}

const source = process.env.OPENAPI_URL || fromEnvFile('OPENAPI_URL');
if (!source) {
  console.error('Set OPENAPI_URL to the API openapi.json (URL or file path).');
  process.exit(1);
}

execFileSync('pnpm', ['exec', 'openapi-typescript', source, '-o', 'src/api/schema.d.ts'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
