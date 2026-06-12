import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const filePaths = [
  'app.js',
  'index.js',
  'config/env.js',
  'docs/openapi.yaml',
  'readme.md',
];

for (const relativePath of filePaths) {
  await fs.access(path.join(root, relativePath));
}

const packageJson = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));

if (!packageJson.scripts?.start || !packageJson.scripts?.test) {
  throw new Error('package.json is missing required scripts');
}

const openApiDoc = await fs.readFile(path.join(root, 'docs', 'openapi.yaml'), 'utf8');
if (!openApiDoc.includes('/api/v1/task') || !openApiDoc.includes('/metrics')) {
  throw new Error('OpenAPI document is missing required endpoints');
}

console.log('Project lint checks passed');
