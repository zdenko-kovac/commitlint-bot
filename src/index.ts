import type { Probot } from 'probot';
import { handlePullRequest } from './handlers/pull-request';

export default function app(probot: Probot): void {
  probot.on(
    ['pull_request.opened', 'pull_request.synchronize', 'pull_request.edited'],
    handlePullRequest
  );
}
