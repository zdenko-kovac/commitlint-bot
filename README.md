# commitlint-bot

A GitHub App built with [Probot](https://probot.github.io/) that enforces [Conventional Commits](https://www.conventionalcommits.org/) on pull requests. When a PR is opened or updated, the bot checks every commit message and posts a detailed comment with any violations.

## What it does

1. Listens for `pull_request.opened` and `pull_request.synchronize` events
2. Fetches all commits on the PR via the GitHub API
3. Lints each commit message against the [Conventional Commits](https://www.conventionalcommits.org/) spec
4. Creates a Check Run (pass/fail badge) on the PR
5. Posts (or updates) a comment listing violations — or a green checkmark if all pass

### Example output

**All good:**
> ✅ All commits follow conventional commit format

**Violations found:**
> ❌ Conventional Commit Violations
>
> `ccc3333` added some stuff
> - type-enum: type must be one of [feat, fix, chore, ...]

## Setup

### Prerequisites

- Node.js >= 20
- A registered [GitHub App](https://docs.github.com/en/apps/creating-github-apps)

### Install dependencies

```bash
npm install
```

### Configure environment

Copy the example and fill in your GitHub App credentials:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `APP_ID` | Your GitHub App's ID |
| `PRIVATE_KEY_PATH` | Path to the `.pem` private key file |
| `WEBHOOK_SECRET` | The webhook secret you set when creating the app |
| `LOG_LEVEL` | Logging verbosity (`debug`, `info`, `warn`, `error`) |
| `PORT` | Server port (default: `3000`) |

### Required GitHub App permissions

| Permission | Access | Why |
|------------|--------|-----|
| Checks | Read & Write | Create pass/fail check runs on PRs |
| Pull Requests | Read & Write | Post and update comments |
| Contents | Read | Read commit messages |
| Metadata | Read | Required for all GitHub Apps |

Subscribe to the **Pull Request** event.

## Development

```bash
# Build TypeScript
npm run build

# Run in development
npm run dev

# Run tests
npm test

# Type-check without emitting
npm run lint
```

## Deployment

### Quick: Platform-as-a-Service (Railway, Render, Fly.io)

1. Push this repo to GitHub
2. Connect your repo on [Railway](https://railway.app), [Render](https://render.com), or [Fly.io](https://fly.io)
3. Set the three environment variables (`APP_ID`, `PRIVATE_KEY`, `WEBHOOK_SECRET`)
4. Update your GitHub App's webhook URL to `https://your-app-url/api/github/webhooks`
5. Install the app on your repos

### Docker

```bash
docker build -t commitlint-bot .
docker run -p 3000:3000 \
  -e APP_ID=your-app-id \
  -e PRIVATE_KEY="$(cat your-key.pem)" \
  -e WEBHOOK_SECRET=your-secret \
  commitlint-bot
```

### Kubernetes (Helm)

For organizations with existing K8s infrastructure:

```bash
helm install commitlint-bot ./helm/commitlint-bot \
  --set github.appId=your-app-id \
  --set github.privateKey="$(cat your-key.pem)" \
  --set github.webhookSecret=your-secret
```

The Helm chart includes auto-scaling (2–10 replicas), health probes, TLS ingress, and resource limits.

## Project structure

```
src/
  index.ts                  # Entry point — registers event listeners
  handlers/
    pull-request.ts         # Orchestrates: fetch commits → lint → report
  services/
    commit-linter.ts        # Loads rules and lints each commit message
  utils/
    format.ts               # Formats the GitHub comment and check output
tests/                      # Vitest test suite
helm/                       # Kubernetes Helm chart
commitlint.config.js        # Conventional commit rules configuration
Dockerfile                  # Multi-stage production build
app.yml                     # GitHub App manifest
```

## Interactive course

An interactive HTML course is included that explains how the entire codebase works — from webhooks to deployment. It's designed for people who want to understand the code without a traditional CS background.

### Run the course

```bash
cd commitlint-bot-course
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

Or simply open `commitlint-bot-course/index.html` in any browser. No server or build step required — it's a self-contained HTML file with all CSS and JS included.

### What's in the course

| Module | Topic |
|--------|-------|
| 1 | What This Bot Does — trace a PR event end-to-end |
| 2 | Meet the Cast — the 4 source files and their roles |
| 3 | The Webhook Pipeline — animated data flow and component chat |
| 4 | The Rulebook — how the linting engine and config work |
| 5 | Ship It — Docker, Helm, and production security |
| 6 | How to Deploy — step-by-step from zero to running on GitHub |

Features: scroll animations, glossary tooltips on every technical term, code ↔ plain English translations, group chat animations between components, data flow visualizations, and 18 interactive quiz questions.

## License

ISC
