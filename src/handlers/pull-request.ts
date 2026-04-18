import type { Context } from 'probot';
import { lintCommits } from '../services/commit-linter';
import { formatComment, formatCheckOutput, BOT_MARKER } from '../utils/format';

const CHECK_NAME = 'Conventional Commits';

export async function handlePullRequest(
  context: Context<'pull_request.opened' | 'pull_request.synchronize' | 'pull_request.edited'>
): Promise<void> {
  const { pull_request: pr } = context.payload;
  const repo = context.repo();

  // 1. Lint only the PR title (squash merge will use it as the commit message)
  const summary = await lintCommits([
    { sha: 'pr-title', message: pr.title },
  ]);

  // 2. Create check run
  const checkOutput = formatCheckOutput(summary);
  await context.octokit.rest.checks.create({
    ...repo,
    name: CHECK_NAME,
    head_sha: pr.head.sha,
    status: 'completed',
    conclusion: summary.allValid ? 'success' : 'failure',
    output: {
      title: checkOutput.title,
      summary: checkOutput.summary,
    },
  });

  // 3. Find existing bot comment to update instead of creating duplicates
  const comments = await context.octokit.paginate(
    context.octokit.rest.issues.listComments,
    { ...repo, issue_number: pr.number, per_page: 100 },
    (response: { data: Array<{ id: number; body?: string; performed_via_github_app?: { id: number } | null }> }) =>
      response.data
  );

  const existing = comments.find(
    (c) =>
      c.body?.includes(BOT_MARKER) &&
      c.performed_via_github_app?.id === Number(process.env.APP_ID)
  );

  const body = formatComment(summary);

  if (existing) {
    await context.octokit.rest.issues.updateComment({
      ...repo,
      comment_id: existing.id,
      body,
    });
  } else {
    await context.octokit.rest.issues.createComment({
      ...repo,
      issue_number: pr.number,
      body,
    });
  }
}
