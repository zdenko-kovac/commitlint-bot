export function makePRPayload(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    action: 'opened',
    number: 1,
    pull_request: {
      number: 1,
      title: 'feat: add new feature',
      head: { sha: 'abc1234567890' },
      ...(overrides.pull_request as Record<string, unknown> | undefined),
    },
    repository: {
      owner: { login: 'test-org' },
      name: 'test-repo',
    },
    installation: { id: 1 },
    ...overrides,
  };
}

export const validCommits = [
  {
    sha: 'aaa1111000000000000000000000000000000000',
    commit: { message: 'feat(auth): add login endpoint' },
  },
  {
    sha: 'bbb2222000000000000000000000000000000000',
    commit: { message: 'fix: resolve null pointer in parser' },
  },
];

export const invalidCommits = [
  {
    sha: 'ccc3333000000000000000000000000000000000',
    commit: { message: 'added some stuff' },
  },
  {
    sha: 'ddd4444000000000000000000000000000000000',
    commit: { message: 'WIP' },
  },
];

export const mixedCommits = [...validCommits, ...invalidCommits];
