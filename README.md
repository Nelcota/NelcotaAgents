# Nelcota Agents

Use Bun 1.5 from the project root. Install the pinned dependencies with `bun ci`.

Use the latest stable releases for new dependencies and upgrades. Preview updates with `bun update --latest --exact --dry-run`. Check for prereleases and compatibility changes before applying the update without `--dry-run`. Review overrides separately, then run `bun audit` and `bun run verify`.

For a fresh checkout, copy `.env.example` to `.env` and set `BETTER_AUTH_SECRET` to a unique random value. Generate it locally with `bun -e 'console.log(crypto.randomUUID())'`. Keep it stable between runs. Leave the origin set to `http://localhost:3000` for local development.

Set the Resend values as described under Password recovery. Generate separate random values for `POSTGRES_PASSWORD`, `APP_DB_PASSWORD` and `TEST_DB_PASSWORD` before starting Docker for the first time. The local URLs in the example expand those variables in Bun. Use URL-safe passwords such as UUIDs.

## PostgreSQL

- `bun run db:up` starts PostgreSQL 19.0 on `127.0.0.1:5457` with the persistent `nelcota-agents_postgres19-data` Docker volume. Initialization creates separate non-superuser owners for `agents` and `agents_test`. Changing the environment later does not rotate their passwords.
- `bun run db:migrate` applies pending SQL migrations to `DATABASE_URL`. Run this before the first start and once per deployment. The web server never runs migrations.
- `bun run db:generate --name=change_name` generates SQL after editing `src/database/schema/`. Review the SQL and commit it with its metadata in `src/database/migrations/`. Keep references within the current schema so tests can use the same SQL. Never edit an applied migration.
- `bun run db:studio` starts Drizzle Studio on loopback for local inspection. It can edit data. Stop it when finished.
- `docker compose stop postgres` stops the local server while keeping the volume.

PostgreSQL 18.7 used the separate `nelcota-agents_postgres-data` volume. When upgrading another installation, pause writes, back up both databases with `pg_dump -Fc`, and restore them into empty databases on the new volume using `pg_restore --single-transaction --no-owner --no-privileges` as each database owner. Verify records and the Drizzle migration history before switching traffic. Keep the old volume for rollback. If new writes have occurred, reconcile them before reverting.

For a managed PostgreSQL server, provide a complete `DATABASE_URL` with credentials, database name and `?sslmode=verify-full`. Keep the Docker and test credentials out of production. The test suite requires an independent `TEST_DATABASE_URL` whose database name ends in `_test`. Each auth test creates a unique schema, runs the real migrations there and removes only that schema.

Reserve `.local/` for database backups under `.local/backups/`. Git ignores this directory. Only files in `src/database/migrations/` belong to the active Drizzle migration history.

## Application

- `bun run dev` starts TanStack Start at [localhost:3000](http://localhost:3000).
- `bun run verify` checks formatting, lint, types and tests with the test database running.
- `bun run build` builds the client and server. Stop the development server before running `bun run preview` on the same port.

The esbuild override pins the transitive version used by Drizzle Kit's legacy loader to a patched release for GHSA-67mh-4wv8-2f99. Recheck it when updating Drizzle Kit.

## Accounts

Select **Criar conta** to register with an email and a password of 8–128 characters. Registration is open and signs the user in immediately. Email ownership is unverified. Do not grant access to private organization resources based on the email or its domain alone.

Better Auth manages the browser session cookie and uses Bun's Argon2id implementation. Registration and sign-in issue session cookies even if the caller omits `rememberMe`. The server rejects `rememberMe: true` and unsupported fields. It checks the session before returning the account email. There is no second factor.

## Account dashboard

Sign-in and registration open `/painel`. The server redirects guests to the login screen. The sidebar, breadcrumbs and page search (Ctrl+K or Cmd+K) share the same section list. The browser remembers the desktop sidebar width through the `nelcota_menu` preference cookie.

Users can edit their display name in **Configurações**. The email address is read-only. **Segurança** requires the current password and signs out other sessions after a successful password change. **Sessões** lets users close all other sessions after confirmation. Browser and operating system labels are estimates based on the user agent. Dates use São Paulo time.

## Personal agents

Open **Meus agentes** at `/painel?aba=agentes` with any active account. Each person can create up to 12 private agents. Mascots come from a cast of five plush characters (Flora, Bento, Nino, Tico and Caco) with a tool, headwear, a detail and one accent color. Flowers saved before the cast keep their look until the person changes it in the editor. Saving an agent defaults to manual execution. Choosing a schedule enables recurring tasks in the America/Sao_Paulo time zone.

Run `bun run db:migrate` before starting. Both `bun run dev` and `bun run preview` start the web app and scheduler. In production, run `bun run agents:worker` as a persistent process alongside the web server with the same PostgreSQL database, limits and server-only DeepSeek key. It checks for due jobs every 15 seconds after the previous batch completes. After downtime, it runs each overdue routine once and schedules the next future slot. A paused routine skips missed slots. Already claimed runs can finish after pausing.

`AGENT_DAILY_LIMIT` (default 10 per account) and `AGENT_PROJECT_LIMIT` (default 100 across accounts) count manual and scheduled agent requests together. They reset at midnight in Brasília. Zero disables execution. Attempts count even if the provider fails. These are request limits, not a billing cap. The separate administrator chat has its own rate limit.

The provider receives the agent name, instructions, date and current task. Agents produce text only. PostgreSQL stores the agent definition and run history until deletion. The interface shows the last 20 results. After a manual run, the mascot reacts once and the result appears below it. Deleting an agent keeps its daily usage counts.

## DeepSeek assistant

Set `DEEPSEEK_API_KEY` in the server environment or the ignored local `.env.local` file, then restart the server. Personal agents also use this key for execution. Never prefix it with `VITE_`.

Administrators can open **Assistente** at `/painel?aba=assistente`. Each submission sends the prompt and up to four previous exchanges to DeepSeek Flash through a same-origin server function. DeepSeek bills the configured account. Messages stay in component memory until navigation or **Nova conversa**. The app does not store them in PostgreSQL or send account records. The provider processes the submitted text under its own terms.

The limit is ten submissions per minute per administrator per server process. Each prompt accepts up to 4,000 characters. Responses are limited to 2,048 tokens and a 60-second timeout. Tests use a fake transport.

## User administration

The **Uso hoje** directory filter ranks accounts that consumed agent quota today by reserved requests, including provider failures. The **Copiar para planilha** action transfers the aggregate daily report as tab-separated columns.

Administrators can open **Painel admin** at `/painel?aba=admin`. Run `bun run db:migrate` before upgrading. The 7, 14 and 30 calendar day views include today in São Paulo time and compare with the preceding full period. Select a metric to change the daily chart. CSV downloads contain only aggregate daily counts, including days with no activity. Refresh to update the snapshot. A configured key is not a provider health check. An overdue routine is an enabled schedule for a non-blocked account more than two minutes past its next slot.

**Execuções** shows retained run metadata with status and trigger filters. Success is completed runs divided by completed plus failed runs. Runs still marked as running after two minutes count as failures, matching the personal history. Deleting an agent removes its creation and execution history from reports. The quota meter counts reserved requests, including deleted agents and provider failures. Scheduled jobs refused for lack of quota can appear as failed without consuming another request. The separate assistant is excluded.

**Auditoria** shows successful block, unblock and session revocation actions taken through this panel after the migration. Each event stores its time, action and account references. Deleted accounts leave null references. The log does not store email copies, IPs, prompts or session tokens. The report covers up to the last 30 days. Records remain in the database until purged by the operator.

Run `bun run db:migrate` before starting the updated app. Registration always creates ordinary users. To bootstrap a new installation, verify the owner's identity independently, then grant the `admin` role to that specific user ID through a trusted database connection. No email address or domain grants privileges automatically.

Only administrators can open `/painel?aba=usuarios`. Search matches literal email fragments, ignoring case. Results are paginated in groups of 25. The unconfirmed filter excludes blocked users. Email verification remains optional. Search terms appear in the address bar and may appear in access logs.

Blocking a user ends their sessions and prevents sign-in until unblocked. Session revocation alone allows sign-in again. Administrators cannot block themselves. The public auth handler does not expose the Better Auth admin routes. The server checks permissions for each directory request and action.

## Project layout

- `src/routes/` connects TanStack Start to the access screen, protected dashboard and auth API.
- `src/admin/` contains the directory, administrative actions, confirmation dialogs and project reports.
- `src/agents/` contains the mascot editor, private routines, quotas and worker. In `cast/`, `layout.ts` places every piece in one frame, `paint.ts` draws it for still portraits and PNG files, and `cast.css` holds all motion, chosen by `data-mood`.
- `src/assistant/` contains the chat UI, input validation, authorization and server-side DeepSeek client.
- `src/panel/` contains the dashboard navigation, account views and update handlers. `src/auth/server/panel.server.ts` selects the session details the browser can display.
- `src/auth/access.tsx` keeps the brand and artwork outside the transitioning panel. `credentials.ts` defines the validation rules shared by the browser and server.
- `src/auth/form/` contains the form, notices and navigation. `submission.ts` validates the fields and `actions.ts` calls the Better Auth client.
- `src/auth/server/` configures Better Auth, the allowed endpoints, rate limits and reset email delivery. `instance.server.ts` wires these dependencies together.
- `src/database/` owns PostgreSQL connections, the Drizzle schema, migrations and test database isolation.
- `design/` holds shared styles and contrast tests. `lint/` reads project files for the style checks.
- `src/dev/` provides development-only layout checks. Open `/?data=worst&zoom=2` to check long addresses at double text size.

## Password recovery

Set `RESEND_API_KEY` in the server environment to a sending-only key restricted to the verified domain `nelcota.com`. Set `RESEND_FROM` to the sender address on that domain. Keep both secrets in the server environment or the ignored local `.env` file. Restart the server after changing the environment.

Select **Esqueci minha senha** and submit the account email. The response is the same for registered and unknown addresses. Better Auth sends a single-use link valid for 15 minutes to a registered address through Resend. The token travels in the URL fragment and is submitted in the reset request body. Keep link tracking off. A successful reset revokes existing sessions and requires a new login.

Links use `BETTER_AUTH_URL`. A localhost link works only on the computer running the app. Set the public HTTPS origin before sending links to remote users.

For non-local hosting, configure a dedicated secret, an HTTPS origin without a trailing slash, persistent storage and a trusted client address source. The in-memory limiter is per process. Clients share a bucket if the runtime cannot provide distinct addresses.

## UI components

Use the local shadcn/ui components in `src/components/ui`. The registry sources are part of this repository. The project uses the Radix style, its own glyphs in `src/glyphs.tsx` the cast in `src/agents/cast` and the original Flor renderer in `src/agents/flower`, kept for saved flowers. Button variants reuse existing CSS classes. `design/ui.css` loads Tailwind utilities without Preflight so screen styles and Geist typography stay in control.

- [ReUI](https://reui.io) supplies the Data Grid in `src/components/reui/data-grid`. Keep filtering and pagination on the server. The pagination links preserve search parameters and browser history.
- [Dice UI](https://diceui.com) supplies the color picker. Its controlled value is a six-digit hex color used for the mascot and its accessories.

Preview registry updates before merging. Review glyphs, local classes and the server pagination adapter before replacing files.

```sh
bunx --bun shadcn add button @reui/data-grid @diceui/color-picker --dry-run
bun run verify
bun run build
```
