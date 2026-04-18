import load from '@commitlint/load';
import lint from '@commitlint/lint';
import type { QualifiedRules, LintOutcome } from '@commitlint/types';

export interface CommitLintResult {
  sha: string;
  message: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface LintSummary {
  allValid: boolean;
  results: CommitLintResult[];
}

let rulesCache: QualifiedRules | null = null;

async function getRules(): Promise<QualifiedRules> {
  if (rulesCache) return rulesCache;
  const config = await load({ extends: ['@commitlint/config-conventional'] });
  rulesCache = config.rules;
  return rulesCache;
}

export async function lintCommits(
  commits: Array<{ sha: string; message: string }>
): Promise<LintSummary> {
  const rules = await getRules();
  const results: CommitLintResult[] = [];

  for (const commit of commits) {
    const subject = commit.message.split('\n')[0];
    const outcome: LintOutcome = await lint(subject, rules);
    results.push({
      sha: commit.sha,
      message: subject,
      valid: outcome.valid,
      errors: outcome.errors.map((e) => `${e.name}: ${e.message}`),
      warnings: outcome.warnings.map((w) => `${w.name}: ${w.message}`),
    });
  }

  return {
    allValid: results.every((r) => r.valid),
    results,
  };
}

export function resetRulesCache(): void {
  rulesCache = null;
}
