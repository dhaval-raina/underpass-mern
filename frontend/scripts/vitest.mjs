#!/usr/bin/env node
/**
 * Runs vitest with a normalized Windows drive letter.
 *
 * VS Code (and terminals it opens) can start Node with a lowercase drive in the
 * working directory, e.g. `c:\laragon\...`. Vitest then launches its worker from
 * `c:/.../vitest/dist/workers/forks.js` while test files import vitest from
 * `C:/.../vitest/dist/index.js`. Node treats those as two modules, so two copies
 * of vitest load and every test file fails with
 * "Cannot read properties of undefined (reading 'config')".
 *
 * Loading vitest from an uppercase-drive path keeps everything on one copy.
 * On macOS/Linux this is a plain pass-through.
 *
 * It also stops early on Node versions vitest 4 doesn't support (it needs
 * 20, 22 or 24+; odd releases like 21 crash inside util.styleText).
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const major = Number(process.versions.node.split('.')[0]);
if (!(major === 20 || major === 22 || major >= 24)) {
  console.error(
    `vitest needs Node 20, 22 or 24+, but this is Node ${process.versions.node}.
` +
      'Switch versions (for example `nvm use 22`) and run the tests again.'
  );
  process.exit(1);
}

const upperDrive = (p) => p.replace(/^[a-z](?=:)/, (drive) => drive.toUpperCase());

const packageRoot = upperDrive(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
process.chdir(upperDrive(process.cwd()));

await import(pathToFileURL(path.join(packageRoot, 'node_modules', 'vitest', 'vitest.mjs')).href);
