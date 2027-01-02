# Operations and maintenance

[Back to the README](../README.md) · [Local setup](../README.md#local-setup) · [Database](#postgresql) · [Accounts](#accounts) · [Scheduling](#scheduling) · [Reports](#reports) · [Maintenance](#maintenance)

## Deployment checklist

1. Set `BETTER_AUTH_URL` to the public HTTPS origin without a trailing slash. Use a dedicated `BETTER_AUTH_SECRET`, configure [password recovery](#password-recovery) and connect to persistent [PostgreSQL](#postgresql) storage.
2. Run `bun run db:migrate` once per deployment before starting the updated application. The web process never applies migrations.
3. Build the app with `bun run build`. Run `bun run agents:worker` as a persistent process alongside the web server. Both processes need the same database, quota settings and server-only DeepSeek key.
4. Configure a trusted client address source. The in-memory rate limiter runs per process. Clients share a bucket if the runtime cannot distinguish their addresses.
5. Limit request bodies to 1 MB at the reverse proxy. The app checks each recording, but only after the body has been read.
6. On the first deployment, [assign the administrator role](#first-administrator) to a verified owner.

## PostgreSQL

- `bun run db:up` starts PostgreSQL 19.0 on `127.0.0.1:5457` with the persistent `nelcota-agents_postgres19-data` Docker volume. Initialization creates separate non-superuser owners for `agents` and `agents_test`. Changing the environment later does not rotate their passwords.
- `bun run db:migrate` applies pending SQL migrations to `DATABASE_URL`. Run this before the first start and once per deployment. The web server never runs migrations.
- `bun run db:generate --name=change_name` generates SQL after editing `src/database/schema/`. Review the SQL and commit it with its metadata in `src/database/migrations/`. Keep references within the current schema so tests can use the same SQL. Never edit an applied migration.
- `bun run db:studio` starts Drizzle Studio on loopback for local inspection. It can edit data. Stop it when finished.
- `docker compose stop postgres` stops the local server while keeping the volume.

For a managed PostgreSQL server, provide a complete `DATABASE_URL` with credentials, database name and `?sslmode=verify-full`. Keep the Docker and test credentials out of production. The test suite requires an independent `TEST_DATABASE_URL` whose database name ends in `_test`. Each auth test creates a unique schema, runs the real migrations there and removes only that schema.

Reserve `.local/` for database backups under `.local/backups/`. Git ignores this directory. Only files in `src/database/migrations/` belong to the active Drizzle migration history.

### Upgrading from PostgreSQL 18.7

PostgreSQL 18.7 used the separate `nelcota-agents_postgres-data` volume. When upgrading another installation, pause writes, back up both databases with `pg_dump -Fc`, and restore them into empty databases on the new volume using `pg_restore --single-transaction --no-owner --no-privileges` as each database owner. Verify records and the Drizzle migration history before switching traffic. Keep the old volume for rollback. If new writes have occurred, reconcile them before reverting.

## Accounts

Select **Criar conta** to register with an email and a password of 8–128 characters. Registration is open and sends a confirmation link valid for 60 minutes. The link asks for the password of the account, then confirms the address and signs in. The mailbox alone or the password alone is not enough, so nobody can register another person's address and wait for them to confirm it. Resetting the password through the emailed link also confirms the address. Each sign-in attempt with the right password sends a new link, and **Enviar de novo** asks for another, at most three times a minute. Registration has the same limit, because it also sends a message. The screen gives the same answer for a new and a known address; the owner of an existing account receives a message instead. Do not grant access to private organization resources based on the email or its domain alone.

Accounts created before this requirement confirm the address at their next sign-in. Sessions already open keep working. Before releasing, check that Resend delivers messages and that the administrator can read the mailbox of their account, or nobody new can sign in.

Better Auth manages the browser session cookie and uses Bun's Argon2id implementation. Sign-in issues session cookies even if the caller omits `rememberMe`. The server rejects `rememberMe: true` and unsupported fields. It checks the session before returning the account email. There is no second factor.

### First administrator

Registration assigns the `user` role to every new account. Verify the owner’s identity independently. Through a trusted database connection, set `role` to `admin` on the exact row in the `"user"` table identified by that account’s `id`. Email addresses and domains never grant privileges automatically.

### Account dashboard

Sign-in opens `/painel`. The server redirects guests to the login screen. The sidebar, breadcrumbs and page search (Ctrl+K or Cmd+K) share the same section list. The browser remembers the desktop sidebar width through the `nelcota_menu` preference cookie.

Users can edit their display name in **Configurações**. The email address is read-only. **Segurança** requires the current password and signs out other sessions after a successful password change. **Sessões** lets users close all other sessions after confirmation. Browser and operating system labels are estimates based on the user agent. Dates use São Paulo time.

### Password recovery

Set `RESEND_API_KEY` in the server environment to a sending-only key restricted to the verified domain `nelcota.com`. Set `RESEND_FROM` to the sender address on that domain. Keep both values in the server environment or the ignored local `.env` file. Restart the server after changing the environment.

Select **Esqueci minha senha** and submit the account email. The response is the same for registered and unknown addresses. Better Auth sends a single-use link valid for 15 minutes to a registered address through Resend. The token travels in the URL fragment and is submitted in the request body. The page checks it before asking for a password and the server checks it again when saving. Keep link tracking off. A successful reset revokes existing sessions and requires a new login.

Links use `BETTER_AUTH_URL`. A localhost link works only on the computer running the app. Set the public HTTPS origin before sending links to remote users.

### Directory and access controls

Only administrators can open `/painel?aba=usuarios`. Search matches literal email fragments, ignoring case. Results are paginated in groups of 25. The unconfirmed filter excludes blocked users. The unconfirmed accounts cannot sign in until they open their link. Search terms appear in the address bar and may appear in access logs.

Blocking a user ends their sessions and prevents sign-in until unblocked. Session revocation alone allows sign-in again. Administrators cannot block themselves. The public auth handler does not expose the Better Auth admin routes. The server checks permissions for each directory request and action.

The **Uso hoje** directory filter ranks accounts by the agent quota they used today. Attempts that failed are given back and do not count.

## Scheduling

Open **Meus agentes** at `/painel?aba=agentes`. New agents default to manual execution. A routine runs on any set of weekdays, stored in `days` as ISO numbers from Monday (1) to Sunday (7), and follows the `America/Sao_Paulo` time zone. The old `rhythm` column is no longer read. Remove it in a later migration, once no running version depends on it.

Restart the web server and the worker together after migrating. An older worker ignores `days` and would stop a routine created by the new version after its first run.

Both `bun run dev` and `bun run preview` include the scheduler. The [worker](../src/agents/worker.ts) checks for due jobs 15 seconds after each batch completes. After downtime, it runs each overdue routine once and schedules the next future slot. Paused routines skip missed slots. A run that the worker has already claimed can finish after a pause.

### Quotas and retention

`AGENT_DAILY_LIMIT` (default 10 per account) and `AGENT_PROJECT_LIMIT` (default 100 across accounts) count manual and scheduled agent requests together. They reset at midnight in Brasília. Zero disables execution. **Testar agora** in the editor also uses one request and stores neither the draft nor the answer. An attempt is reserved before the request and given back when the provider fails or takes too long, so only answers count. A run interrupted by a restart stays charged, and trying it again is free. The limits count requests. Provider charges still depend on usage. The separate administrator chat has its own rate limit.

The provider receives the agent name, instructions, date and current task. Agents produce text only. PostgreSQL stores the agent definition and run history until deletion. The interface shows the last 20 results. Deleting an agent keeps its daily usage counts.

### Conversations

Opening an agent opens its conversation. The first message to a model creates the agent in the same transaction that reserves the quota, so a refusal leaves nothing behind. Each message is one execution and spends one unit of `AGENT_DAILY_LIMIT`. The browser gives each message an ID, unique per agent in `agent_execution.message_id`. When the connection drops and the same text is sent again from the open page, the server returns the existing run and charges nothing. **Tentar de novo** runs a failed message again in its place. A message that could not be sent waits in the conversation when the person has already written something else.

The provider receives up to six previous exchanges of the current conversation. Scheduled reports are left out. **Nova conversa** starts a new context and keeps the earlier runs in the history.

The answer arrives little by little. Whoever closes the page does not stop it: the server finishes and saves the answer. **Parar** ends it, keeps what was written and spends the message. One web process can stop only the answers that it writes; for another process, the run is closed and the text in progress is discarded. Keep one web process, or send each person to the same one.

#### Photos and files

Each message takes up to three photos or documents. The browser prepares them: a photo becomes a JPEG of up to 1,568 pixels without its location, and a PDF or a text file (`.txt`, `.md`, `.csv`, `.json`) is sent as text, up to 40,000 characters. A PDF made only of images and Word files are refused with an explanation. The content goes to the AI together with the message and with the next questions, up to four photos and 80,000 characters, and stays in `agent_attachment` until the agent is deleted. After ten failed messages with files in a day, new files are refused until the next day.

### Voice input

The microphone in the message box records in the browser and never sends a message by itself. Speech is cut at the pauses, converted to 16 kHz WAV and sent to the DeepSeek speech to text endpoint through a same-origin server function. The current stretch is sent again while it grows, so the text can follow the voice. A recording lasts up to two minutes.

`VOICE_DAILY_SECONDS` (default 3600 per account) and `VOICE_PROJECT_SECONDS` (default 18000 across accounts) limit the audio sent each day, repeated stretches included. They reset at midnight in Brasília. Zero disables voice input. The app does not store the audio. The provider's documentation does not say how long it keeps it.

The first use on each browser shows a notice before recording. A recording is canceled when another panel covers the message box, and the text understood so far stays in the field.

Browsers offer the microphone only on HTTPS or on the local computer.

The interface calls the service **IA da Nelcota** and never names the provider. Publish a privacy policy that says who processes messages and audio before opening the product to the public.

### Administrator chat

Set `DEEPSEEK_API_KEY` in the server environment or the ignored local `.env.local` file, then restart the server. Personal agents also use this key for execution. Never prefix it with `VITE_`.

Administrators can open **Assistente** at `/painel?aba=assistente`. Each submission sends the prompt and up to four previous exchanges to DeepSeek Flash through a same-origin server function. DeepSeek bills the configured account. Messages stay in component memory until navigation or **Recomeçar**. The app does not store them in PostgreSQL or send account records. The provider processes the submitted text under its own terms.

The limit is ten submissions per minute per administrator per server process. Each prompt accepts up to 4,000 characters. Responses are limited to 2,048 tokens and a 60-second timeout. Tests use a fake transport.

## Reports

Administrators can open **Painel admin** at `/painel?aba=admin`. The 7, 14 and 30 calendar day views include today in São Paulo time and compare with the preceding full period. Select a metric to change the daily chart. CSV downloads contain only aggregate daily counts, including days with no activity. Use **Copiar para planilha** to copy tab-separated daily totals. Refresh to update the snapshot. The key indicator only checks that a value is configured. An overdue routine is an enabled schedule for a non-blocked account more than two minutes past its next slot.

### Run history and quota differences

**Execuções** shows retained run metadata with status and trigger filters. Success is completed runs divided by completed plus failed runs. Runs still marked as running after two minutes count as failures, matching the personal history. Deleting an agent removes its creation and execution history from reports. The quota meter counts reserved requests, including deleted agents and provider failures. Scheduled jobs refused for lack of quota can appear as failed without consuming another request. The separate assistant is excluded.

### Audit log

**Auditoria** shows successful block, unblock and session revocation actions taken through this panel after the migration. Each event stores its time, action and account references. Deleted accounts leave null references. The log does not store email copies, IPs, prompts or session tokens. The report covers up to the last 30 days. Records remain in the database until purged by the operator.

## Maintenance

### Dependency updates

Use the latest stable releases for new dependencies and upgrades. Preview updates with `bun update --latest --exact --dry-run`. Check for prereleases and compatibility changes before applying the update without `--dry-run`. Review overrides separately, then run `bun audit` and `bun run verify`.

The esbuild override pins the transitive version used by Drizzle Kit's legacy loader to a patched release for GHSA-67mh-4wv8-2f99. Recheck it when updating Drizzle Kit.

### Continuous integration

The [CI workflow](../.github/workflows/ci.yml) runs `bun ci`, `bun run verify` and `bun run build` on every pull request and on `main`, with a PostgreSQL that only lives during the job. It uses no repository secret, so it also works for forks. When updating, keep its Bun and PostgreSQL versions equal to the local ones, and pin each action to the full commit of a release.

### Project layout

- `src/routes/` connects TanStack Start to the access screen, protected dashboard and auth API.
- `src/admin/` contains the directory, administrative actions, confirmation dialogs and project reports.
- `src/agents/` contains private agents, routines, quotas and the worker. `home/` holds the list and the first visit, and `editor/` the page that creates and edits, where `drum.ts` moves the time wheel. In `cast/`, `layout.ts` places every piece in one frame, `paint.ts` draws it for still portraits and PNG files, and `cast.css` holds all motion, chosen by `data-mood`. While an agent works, `scenes/` plays the story of its tool, or a thinking one when it has none. `flower/` still draws the flowers saved before the cast. They keep their look until the person changes it in the editor.
- `src/assistant/` contains the chat UI, input validation, authorization and server-side DeepSeek client.
- `src/panel/` contains the dashboard navigation, account views and update handlers. `src/auth/server/panel.server.ts` selects the session details the browser can display. `motion.css` holds the movement of the sidebar, sections, menus and dialogs. The search opens from the keyboard and stays instant.
- `src/auth/access.tsx` keeps the brand and artwork outside the transitioning panel. `credentials.ts` defines the validation rules shared by the browser and server.
- `src/auth/form/` contains the form, notices and navigation. `submission.ts` validates the fields and `actions.ts` calls the Better Auth client.
- `src/auth/server/` configures Better Auth, the allowed endpoints, rate limits and reset email delivery. `instance.server.ts` wires these dependencies together.
- `src/database/` owns PostgreSQL connections, the Drizzle schema, migrations and test database isolation.
- `design/` holds shared styles and contrast tests. `lint/` reads project files for the style checks.
- `src/dev/` provides development-only layout checks. Open `/?data=worst&zoom=2` to check long addresses at double text size.

### UI components

Use the local shadcn/ui components in `src/components/ui`. The registry sources are part of this repository. The project uses the Radix style, its own icons in `src/icons`, where a solid stitch taken from the mascots' eyes marks each drawing and moves on hover (`icons.css`), and the [mascot renderer](../src/agents/cast/paint.ts) that combines local WebP layers. Button variants reuse existing CSS classes. `design/ui.css` loads Tailwind utilities without Preflight so screen styles and Geist typography stay in control.

- [ReUI](https://reui.io) supplies the Data Grid in `src/components/reui/data-grid`. Keep filtering and pagination on the server. The pagination links preserve search parameters and browser history.
- [Dice UI](https://diceui.com) supplies the color picker. Its controlled value is a six-digit hex color used for the mascot and its accessories.

Preview registry updates before merging. Review icons, local classes and the server pagination adapter before replacing files.

```sh
bunx --bun shadcn add button @reui/data-grid @diceui/color-picker --dry-run
bun run verify
bun run build
```
