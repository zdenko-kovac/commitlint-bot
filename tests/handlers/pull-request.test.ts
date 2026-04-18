import { describe, it, expect, beforeEach, vi } from 'vitest';
import { handlePullRequest } from '../../src/handlers/pull-request';

// Mock the commit-linter service
vi.mock('../../src/services/commit-linter', () => ({
  lintCommits: vi.fn(),
}));

import { lintCommits } from '../../src/services/commit-linter';
const mockLintCommits = vi.mocked(lintCommits);

function makePRPayload(overrides: Record<string, unknown> = {}) {
  return {
    action: 'opened',
    pull_request: {
      number: 1,
      title: 'feat: add new feature',
      head: { sha: 'abc1234567890' },
    },
    repository: {
      owner: { login: 'test-org' },
      name: 'test-repo',
    },
    ...overrides,
  };
}

function buildContext(payload: any) {
  const checkRunsCreated: any[] = [];
  const commentsCreated: any[] = [];
  const commentsUpdated: any[] = [];

  const octokit = {
    paginate: vi.fn(),
    rest: {
      checks: {
        create: vi.fn().mockImplementation(async (params: any) => {
          checkRunsCreated.push(params);
          return { data: { id: 1 } };
        }),
      },
      issues: {
        listComments: vi.fn(),
        createComment: vi.fn().mockImplementation(async (params: any) => {
          commentsCreated.push(params);
          return { data: { id: 1 } };
        }),
        updateComment: vi.fn().mockImplementation(async (params: any) => {
          commentsUpdated.push(params);
          return { data: { id: 42 } };
        }),
      },
    },
  };

  return {
    context: {
      payload,
      octokit,
      repo: (obj?: any) => ({
        owner: payload.repository.owner.login,
        repo: payload.repository.name,
        ...obj,
      }),
      log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
    } as any,
    mocks: { checkRunsCreated, commentsCreated, commentsUpdated, octokit },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.APP_ID = '12345';
});

describe('handlePullRequest', () => {
  it('should pass check when PR title is conventional', async () => {
    const payload = makePRPayload();
    const { context, mocks } = buildContext(payload);

    mocks.octokit.paginate.mockResolvedValueOnce([]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: true,
      results: [
        { sha: 'pr-title', message: 'feat: add new feature', valid: true, errors: [], warnings: [] },
      ],
    });

    await handlePullRequest(context);

    expect(mockLintCommits).toHaveBeenCalledWith([
      { sha: 'pr-title', message: 'feat: add new feature' },
    ]);
    expect(mocks.checkRunsCreated[0].conclusion).toBe('success');
    expect(mocks.commentsCreated[0].body).toContain('PR title follows conventional commit format');
    expect(mocks.commentsCreated[0].body).toContain('Squash and merge');
  });

  it('should fail check when PR title is not conventional', async () => {
    const payload = makePRPayload({
      pull_request: { number: 1, title: 'bad title', head: { sha: 'abc1234567890' } },
    });
    const { context, mocks } = buildContext(payload);

    mocks.octokit.paginate.mockResolvedValueOnce([]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: false,
      results: [
        { sha: 'pr-title', message: 'bad title', valid: false, errors: ['type-enum: type must be one of [feat, fix, ...]'], warnings: [] },
      ],
    });

    await handlePullRequest(context);

    expect(mocks.checkRunsCreated[0].conclusion).toBe('failure');
    expect(mocks.commentsCreated[0].body).toContain('PR Title Does Not Follow');
    expect(mocks.commentsCreated[0].body).toContain('bad title');
    expect(mocks.commentsCreated[0].body).toContain('Squash and merge');
  });

  it('should update existing comment instead of creating a new one', async () => {
    const payload = makePRPayload({ action: 'edited' });
    const { context, mocks } = buildContext(payload);

    mocks.octokit.paginate.mockResolvedValueOnce([
      {
        id: 42,
        body: '<!-- commitlint-bot -->\n## old content',
        performed_via_github_app: { id: 12345 },
      },
    ]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: true,
      results: [
        { sha: 'pr-title', message: 'feat: add new feature', valid: true, errors: [], warnings: [] },
      ],
    });

    await handlePullRequest(context);

    expect(mocks.commentsCreated).toHaveLength(0);
    expect(mocks.commentsUpdated).toHaveLength(1);
    expect(mocks.commentsUpdated[0].comment_id).toBe(42);
    expect(mocks.commentsUpdated[0].body).toContain('PR title follows conventional commit format');
  });
});
