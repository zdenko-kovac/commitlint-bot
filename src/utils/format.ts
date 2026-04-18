import type { CommitLintResult, LintSummary } from '../services/commit-linter';

const BOT_MARKER = '<!-- commitlint-bot -->';

export function formatComment(summary: LintSummary): string {
  const lines: string[] = [BOT_MARKER];

  if (summary.allValid) {
    lines.push(
      '## :white_check_mark: All commits follow conventional commit format'
    );
    return lines.join('\n');
  }

  lines.push('## :x: Conventional Commit Violations');
  lines.push('');
  lines.push(
    'The following commits do not follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:'
  );
  lines.push('');

  for (const r of summary.results) {
    if (r.valid) continue;
    lines.push(`### \`${r.sha.substring(0, 7)}\` ${r.message}`);
    if (r.errors.length > 0) {
      lines.push('**Errors:**');
      for (const e of r.errors) {
        lines.push(`- ${e}`);
      }
    }
    if (r.warnings.length > 0) {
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

  return lines.join('\n');
}

export function formatCheckOutput(summary: LintSummary): {
  title: string;
  summary: string;
} {
  if (summary.allValid) {
    return {
      title: 'All commits are conventional',
      summary: `${summary.results.length} commit(s) checked. All passed.`,
    };
  }
  const failCount = summary.results.filter((r) => !r.valid).length;
  return {
    title: `${failCount} commit(s) violate conventional format`,
    summary: `${failCount} of ${summary.results.length} commit(s) failed validation. See the PR comment for details.`,
  };
}

export { BOT_MARKER };
