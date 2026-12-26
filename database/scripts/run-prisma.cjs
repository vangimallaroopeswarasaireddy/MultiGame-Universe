const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { loadRootEnv } = require('./load-root-env.cjs');

loadRootEnv();

const prismaBin = require.resolve('prisma/build/index.js', {
  paths: [path.resolve(__dirname, '..'), path.resolve(__dirname, '../..')],
});

const result = spawnSync(process.execPath, [prismaBin, ...process.argv.slice(2)], {
  cwd: path.resolve(__dirname, '..'),
  stdio: 'inherit',
  env: process.env,
});

process.exit(result.status ?? 1);
