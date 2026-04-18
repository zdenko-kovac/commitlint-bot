import type { CommitLintResult, LintSummary } from '../services/commit-linter';

const BOT_MARKER = '<!-- commitlint-bot -->';

export function formatComment(summary: LintSummary): string {
  const lines: string[] = [BOT_MARKER];

  if (summary.allValid) {
    lines.push(
      '## :white_check_mark: PR title follows conventional commit format'
    );
    lines.push('');
    lines.push(':bulb: **Remember:** Use **Squash and merge** when merging this PR so the PR title becomes the commit message.');
    return lines.join('\n');
  }

  lines.push('## :x: PR Title Does Not Follow Conventional Commits');
  lines.push('');
  lines.push(
    'Please update the PR title to follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.'
  );
  lines.push('');

  for (const r of summary.results) {
    if (r.valid) continue;
    lines.push(`**Current title:** ${r.message}`);
    if (r.errors.length > 0) {
      lines.push('');
      lines.push('**Errors:**');
      for (const e of r.errors) {
        lines.push(`- ${e}`);
      }
    }
    if (r.warnings.length > 0) {
      lines.push('');
      lines.push('**Warnings:**');
      for (const w of r.warnings) {
        lines.push(`- ${w}`);
      }
    }
    lines.push('');
  }

  lines.push('---');
  lines.push(
    '*Expected format:* `type(scope): description` (e.g. `feat(auth): add login endpoint`)'
  );
  lines.push('');
  lines.push(':bulb: **Tip:** Update the PR title above, and this check will re-run automatically. Use **Squash and merge** to keep a clean commit history.');

  return lines.join('\n');
}

export function formatCheckOutput(summary: LintSummary): {
  title: string;
  summary: string;
} {
  if (summary.allValid) {
    return {
      title: 'PR title is conventional',
      summary: 'PR title follows conventional commit format. Use squash merge to keep a clean history.',
    };
  }
  return {
    title: 'PR title is not conventional',
    summary: 'Update the PR title to follow conventional commit format (e.g. feat(scope): description).',
  };
}

export { BOT_MARKER };
