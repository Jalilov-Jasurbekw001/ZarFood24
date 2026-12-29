// SDK 58 supports CI mode, which disables Metro file watching.
// Low-resource preview: restart the server after editing source files.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
let cli;
try {
  cli = require.resolve('expo/bin/cli', { paths: [root] });
} catch {
  console.error('Expo is not installed. Run npm ci in the project root first.');
  process.exit(1);
}
console.log('ZarFood24 preview: file watching and automatic reload are disabled.');
console.log('Stop with Ctrl+C and restart after source edits.');
const result = spawnSync(process.execPath, [
  cli, 'start', '--max-workers', '2', ...process.argv.slice(2),
], {
  cwd: root,
  env: { ...process.env, CI: '1' },
  stdio: 'inherit',
});
if (result.error) {
  console.error(result.error.message);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? (result.signal === 'SIGINT' ? 130 : 1);
}
