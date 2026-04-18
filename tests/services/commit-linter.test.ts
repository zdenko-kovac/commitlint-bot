import { describe, it, expect, beforeEach } from 'vitest';
import {
  lintCommits,
  resetRulesCache,
} from '../../src/services/commit-linter';

beforeEach(() => {
  resetRulesCache();
});

describe('lintCommits', () => {
  it('should pass valid conventional commits', async () => {
    const commits = [
      { sha: 'aaa1111', message: 'feat(auth): add login endpoint' },
      { sha: 'bbb2222', message: 'fix: resolve null pointer' },
      { sha: 'ccc3333', message: 'chore: update dependencies' },
      { sha: 'ddd4444', message: 'docs: update readme' },
    ];

    const summary = await lintCommits(commits);

    expect(summary.allValid).toBe(true);
    expect(summary.results).toHaveLength(4);
    summary.results.forEach((r) => {
      expect(r.valid).toBe(true);
      expect(r.errors).toHaveLength(0);
    });
  });

  it('should fail non-conventional commits', async () => {
    const commits = [
      { sha: 'eee5555', message: 'added some stuff' },
      { sha: 'fff6666', message: 'WIP' },
    ];

    const summary = await lintCommits(commits);

    expect(summary.allValid).toBe(false);
    summary.results.forEach((r) => {
      expect(r.valid).toBe(false);
      expect(r.errors.length).toBeGreaterThan(0);
    });
  });

  it('should handle mixed valid and invalid commits', async () => {
    const commits = [
      { sha: 'aaa1111', message: 'feat: valid commit' },
      { sha: 'bbb2222', message: 'this is invalid' },
    ];

    const summary = await lintCommits(commits);

    expect(summary.allValid).toBe(false);
    expect(summary.results[0].valid).toBe(true);
    expect(summary.results[1].valid).toBe(false);
  });

  it('should only lint the first line of multi-line messages', async () => {
    const commits = [
      {
        sha: 'aaa1111',
        message: 'feat: add feature\n\nThis is a long body that is fine',
      },
    ];

    const summary = await lintCommits(commits);

    expect(summary.allValid).toBe(true);
    expect(summary.results[0].message).toBe('feat: add feature');
  });

  it('should return empty results for empty commits array', async () => {
    const summary = await lintCommits([]);

    expect(summary.allValid).toBe(true);
    expect(summary.results).toHaveLength(0);
  });
});
