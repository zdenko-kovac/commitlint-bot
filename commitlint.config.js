module.exports = {
  extends: ['@commitlint/config-conventional'],
  ignores: [(message) => /^Merge\s/.test(message)],
};
