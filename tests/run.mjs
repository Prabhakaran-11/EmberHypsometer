import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as esbuild from 'esbuild';

const tempOut = path.join(os.tmpdir(), 'ember-hypsometer-phase17-verify.mjs');

await esbuild.build({
  entryPoints: [path.resolve(process.cwd(), 'tests', 'phase17.verify.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  loader: { '.jpg': 'empty' },
  outfile: tempOut,
});

try {
  execFileSync(process.execPath, [tempOut], { stdio: 'inherit' });
} finally {
  if (fs.existsSync(tempOut)) {
    fs.unlinkSync(tempOut);
  }
}
