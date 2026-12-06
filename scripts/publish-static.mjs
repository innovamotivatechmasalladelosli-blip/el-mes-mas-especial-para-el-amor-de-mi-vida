import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const projectRoot = process.cwd();
const buildDirectory = join(projectRoot, 'dist');
await mkdir(projectRoot, { recursive: true });

for (const entry of await readdir(buildDirectory, { withFileTypes: true })) {
  const source = join(buildDirectory, entry.name);
  const destination = join(projectRoot, entry.name);
  if (entry.name === 'assets') await rm(destination, { recursive: true, force: true });
  await cp(source, destination, { recursive: true, force: true });
}

console.log('Static Vite output copied to the GitHub Pages branch root.');
