import { describe, it, expect, beforeEach, vi } from 'vitest';
import { handlePullRequest } from '../../src/handlers/pull-request';
import { validCommits, invalidCommits, mixedCommits } from '../fixtures/payloads';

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
      pulls: {
        listCommits: vi.fn(),
      },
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
  it('should pass check when all commits are valid', async () => {
    const payload = makePRPayload();
    const { context, mocks } = buildContext(payload);

    // Mock paginate: first call returns commits, second returns comments
    mocks.octokit.paginate
      .mockResolvedValueOnce(
        validCommits.map((c) => ({ sha: c.sha, message: c.commit.message }))
      )
      .mockResolvedValueOnce([]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: true,
      results: validCommits.map((c) => ({
        sha: c.sha,
        message: c.commit.message,
        valid: true,
        errors: [],
        warnings: [],
      })),
    });

    await handlePullRequest(context);

    expect(mocks.checkRunsCreated[0].conclusion).toBe('success');
    expect(mocks.checkRunsCreated[0].name).toBe('Conventional Commits');
    expect(mocks.commentsCreated[0].body).toContain('All commits follow');
  });

  it('should fail check and comment with violations for invalid commits', async () => {
    const payload = makePRPayload();
    const { context, mocks } = buildContext(payload);

    mocks.octokit.paginate
      .mockResolvedValueOnce(
        invalidCommits.map((c) => ({ sha: c.sha, message: c.commit.message }))
      )
      .mockResolvedValueOnce([]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: false,
      results: invalidCommits.map((c) => ({
        sha: c.sha,
        message: c.commit.message,
        valid: false,
        errors: ['type-enum: type must be one of [feat, fix, ...]'],
        warnings: [],
      })),
    });

    await handlePullRequest(context);

    expect(mocks.checkRunsCreated[0].conclusion).toBe('failure');
    expect(mocks.commentsCreated[0].body).toContain('Conventional Commit Violations');
    expect(mocks.commentsCreated[0].body).toContain('ccc3333');
    expect(mocks.commentsCreated[0].body).toContain('ddd4444');
  });

  it('should update existing comment on synchronize events', async () => {
    const payload = makePRPayload({ action: 'synchronize' });
    const { context, mocks } = buildContext(payload);

    mocks.octokit.paginate
      .mockResolvedValueOnce(
        validCommits.map((c) => ({ sha: c.sha, message: c.commit.message }))
      )
      .mockResolvedValueOnce([
        {
          id: 42,
          body: '<!-- commitlint-bot -->\n## old content',
          performed_via_github_app: { id: 12345 },
        },
      ]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: true,
      results: validCommits.map((c) => ({
        sha: c.sha,
        message: c.commit.message,
        valid: true,
        errors: [],
        warnings: [],
      })),
    });

    await handlePullRequest(context);

    expect(mocks.commentsCreated).toHaveLength(0);
    expect(mocks.commentsUpdated).toHaveLength(1);
    expect(mocks.commentsUpdated[0].comment_id).toBe(42);
    expect(mocks.commentsUpdated[0].body).toContain('All commits follow');
  });

  it('should handle mixed valid and invalid commits', async () => {
    const payload = makePRPayload();
    const { context, mocks } = buildContext(payload);

    mocks.octokit.paginate
      .mockResolvedValueOnce(
        mixedCommits.map((c) => ({ sha: c.sha, message: c.commit.message }))
      )
      .mockResolvedValueOnce([]);

    mockLintCommits.mockResolvedValueOnce({
      allValid: false,
      results: [
        ...validCommits.map((c) => ({
          sha: c.sha,
          message: c.commit.message,
          valid: true,
          errors: [],
          warnings: [],
        })),
        ...invalidCommits.map((c) => ({
          sha: c.sha,
          message: c.commit.message,
          valid: false,
          errors: ['type-enum: type must be one of [feat, fix, ...]'],
          warnings: [],
        })),
      ],
    });

    await handlePullRequest(context);

    expect(mocks.checkRunsCreated[0].conclusion).toBe('failure');
    expect(mocks.commentsCreated[0].body).toContain('ccc3333');
    // Valid commit SHAs should not appear in violation section
    expect(mocks.commentsCreated[0].body).not.toContain('`aaa1111');
  });
});
