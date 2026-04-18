import type { Context } from 'probot';
import { lintCommits } from '../services/commit-linter';
import { formatComment, formatCheckOutput, BOT_MARKER } from '../utils/format';

const CHECK_NAME = 'Conventional Commits';

export async function handlePullRequest(
  context: Context<'pull_request.opened' | 'pull_request.synchronize'>
): Promise<void> {
  const { pull_request: pr } = context.payload;
  const repo = context.repo();

  // 1. Fetch all commits on the PR (paginated)
  const commits = await context.octokit.paginate(
    context.octokit.rest.pulls.listCommits,
    { ...repo, pull_number: pr.number, per_page: 100 },
    (response: { data: Array<{ sha: string; commit: { message: string } }> }) =>
      response.data.map((c) => ({
        sha: c.sha,
        message: c.commit.message,
      }))
  );

  // 2. Lint all commits
  const summary = await lintCommits(commits);

  // 3. Create check run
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

  // 4. Find existing bot comment to update instead of creating duplicates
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
