// Builds the app bundle, then runs each frontend test file in its own process.
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
execFileSync(process.execPath, [path.join(here, 'build.mjs')], { stdio: 'inherit' });

let failed = false;
for (const file of ['logic.test.mjs', 'upload.test.mjs']) {
  console.log(`\n== ${file}`);
  const r = spawnSync(process.execPath, [path.join(here, file)], { stdio: 'inherit' });
  if (r.status !== 0) failed = true;
}
console.log(failed ? '\nFRONTEND TESTS FAILED' : '\nFRONTEND TESTS PASSED');
process.exit(failed ? 1 : 0);
