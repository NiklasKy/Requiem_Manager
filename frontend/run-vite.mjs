import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const test = process.argv[2] === 'test';
const cli = test ? './node_modules/vitest/vitest.mjs' : './node_modules/vite/bin/vite.js';
if (test) process.argv[2] = 'run';

// Keep '#' in Windows checkout paths from turning into URL fragments in Vite.
const root = process.cwd();
if (process.platform !== 'win32' || !root.includes('#')) {
  await import(cli);
} else {
  const temp = mkdtempSync(join(tmpdir(), 'requiem-vite-'));
  const alias = join(temp, 'frontend');
  try {
    symlinkSync(root, alias, 'junction');
    try {
      const child = spawnSync(process.execPath, [
        '--preserve-symlinks', '--preserve-symlinks-main',
        cli, ...process.argv.slice(2),
      ], { cwd: alias, stdio: 'inherit' });
      if (child.error) throw child.error;
      process.exitCode = child.status ?? 1;
    } finally {
      unlinkSync(alias);
    }
  } finally {
    rmdirSync(temp);
  }
}
