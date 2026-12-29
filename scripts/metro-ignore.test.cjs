const assert = require('node:assert/strict');
const test = require('node:test');
const { customerBlockList } = require('./metro-ignore.cjs');

test('ignores only root-level non-mobile directories on Windows, preserving defaults', () => {
  const defaults = [/default-test$/];
  const result = customerBlockList('C:\\Users\\user\\Desktop\\ZarFood24', defaults);
  const matches = (p) => result.some((rule) => rule.test(p));
  assert.equal(result[0], defaults[0]);
  assert.ok(result.every((rule) => rule.flags === defaults[0].flags));
  for (const target of [
    'C:\\Users\\user\\Desktop\\ZarFood24\\.claude\\worktrees\\a',
    'C:/Users/user/Desktop/ZarFood24/server/node_modules',
    'C:/Users/user/Desktop/ZarFood24/.git',
    'supabase/migrations',
    '.idea',
  ]) assert.ok(matches(target), target);
  for (const target of [
    'C:/Users/user/Desktop/ZarFood24/src/server/index.ts',
    'C:/Users/user/Desktop/ZarFood24/node_modules/react-dom/server',
    'C:/Users/user/Desktop/ZarFood24/src/features/restaurant',
    'C:/Users/user/Desktop/ZarFood24/server-ui',
  ]) assert.ok(!matches(target), target);
});

test('supports POSIX roots, including regular-expression metacharacters', () => {
  const result = customerBlockList('/tmp/project (test)', []);
  assert.ok(result[0].test('/tmp/project (test)/.claude/worktrees'));
  assert.ok(!result[0].test('/tmp/project test/.claude/worktrees'));
});
