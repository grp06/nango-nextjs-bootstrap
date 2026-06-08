# Nango Next.js Bootstrap Skill

Codex skill for creating a minimal Next.js app that connects a user to GitHub
through Nango Connect UI and then displays safe connection details.

It is modeled after a small, practical demo workflow: create a fresh app,
configure Nango in the dashboard with Chrome, install the official SDKs, write
the local app files, and validate the flow end to end.

## What It Builds

- A fresh Next.js App Router project named `nango-demo`.
- A single page with one button: `connect to github`.
- A server route that creates a short-lived Nango Connect session.
- A server route that fetches and sanitizes Nango connection details.
- A local `.env.local` containing the Nango secret key, ignored by git, plus a
  commit-safe `.env.example`.

The app does not expose OAuth access tokens to the browser.

## Requirements

- Codex with Agent Skills support.
- Node.js and npm.
- Chrome plugin / `chrome:control-chrome` enabled for dashboard setup.
- A Nango Cloud account with an accessible dev environment.
- A signed-in browser session for Nango, and GitHub when testing the auth flow.

For GitHub quickstarts, Nango currently provides the pre-created
`github-getting-started` integration. Custom GitHub integrations may require
provider OAuth app credentials in the Nango dashboard.

## Install

Clone this repository into your local skills folder:

```bash
mkdir -p ~/.agents/skills
git clone https://github.com/grp06/nango-nextjs-bootstrap.git ~/.agents/skills/nango-nextjs-bootstrap
```

Then invoke it from Codex:

```text
Use $nango-nextjs-bootstrap to create a minimal Next.js Nango GitHub connection demo end to end.
```

## How It Works

The skill instructs Codex to:

1. Create a minimal Next.js app.
2. Install `@nangohq/frontend` and `@nangohq/node`.
3. Use Chrome to open `https://app.nango.dev/dev/`.
4. Verify or create a GitHub integration and dev API key.
5. Run `scripts/apply-nango-next-app.mjs` with the captured secret key and
   integration ID.
6. Run `npm run lint` and `npm run build`.
7. Start the local app and test `connect to github`.
8. Confirm the new connection appears in the Nango dashboard.

## Script Usage

The bundled script can be run directly inside a Next.js App Router project after
installing the Nango SDK packages:

```bash
node path/to/scripts/apply-nango-next-app.mjs \
  --project-dir . \
  --secret-key "<NANGO_SECRET_KEY>" \
  --integration-id "github-getting-started"
```

Optional flags:

```bash
--demo-user-id "local-nango-demo-user"
--demo-user-email "local-nango-demo@example.com"
--demo-user-display-name "Local Nango Demo"
```

## Security Notes

- Never commit `.env.local`.
- Do not paste Nango secret keys into chat responses, issues, pull requests, or
  README files.
- The generated UI intentionally displays only safe connection metadata.

## References

- [Nango auth guide](https://nango.dev/docs/guides/auth/auth-guide)
- [Nango frontend SDK](https://nango.dev/docs/reference/frontend/frontend-sdk)
- [Nango Node SDK](https://nango.dev/docs/reference/backend/backend-sdk/node)
- [Nango API keys](https://nango.dev/docs/reference/backend/http-api/api-keys)

## License

MIT
