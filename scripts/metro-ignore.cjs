// Metro matches both native and slash-normalized Windows paths.
const ignoredDirectories = ['.git', '.claude', '.idea', 'server', 'supabase'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function customerBlockList(projectRoot, existing) {
  const defaults = Array.isArray(existing) ? existing : existing ? [existing] : [];
  const separator = '[\\\\/]';
  const root = projectRoot.split(/[\\/]/).map(escapeRegex).join(separator);
  const names = ignoredDirectories.map(escapeRegex).join('|');
  const flags = defaults[0]?.flags ?? '';
  return [
    ...defaults,
    new RegExp('^(?:' + root + separator + ')?(?:' + names + ')(?:' + separator + '|$)', flags),
  ];
}

module.exports = { customerBlockList };
