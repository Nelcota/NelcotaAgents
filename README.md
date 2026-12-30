<h1 align="center">Nelcota Agents</h1>

<p align="center">
  Build personal AI agents that write in Brazilian Portuguese.<br>
  Give each one a task, a schedule and a mascot of its own.
</p>

<p align="center">
  <a href="#dashboard">Dashboard</a> ·
  <a href="#local-setup">Local setup</a> ·
  <a href="#your-first-agent">Your first agent</a> ·
  <a href="#development">Development</a> ·
  <a href="docs/operations.md">Operations</a>
</p>

![The first visit to Meus agentes, asking who will help first, with Nilo, Vega, VSL and Lume](docs/screenshots/templates.jpg)

## Dashboard

Start with **Nilo** for daily planning, **Vega** for short lessons, **VSL** for sales video scripts or **Lume** for content ideas. You can also start from scratch. Each account can save up to 12 private agents.

| Define the task                                                                                                                   | Edit the agent                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [![VSL workspace with options to draft or review a sales script](docs/screenshots/workspace.jpg)](docs/screenshots/workspace.jpg) | [![Vega in the editor, with the task, the answer style, the time and the weekdays](docs/screenshots/editor.jpg)](docs/screenshots/editor.jpg) |
| Save a default prompt, type or speak a different task for a single run.                                                           | Change the text in place, choose the days and the time, and try the agent before saving. **Mudar visual** picks the character, colors and accessories and exports a transparent PNG. |

Run a task on demand or on the weekdays you choose. The scheduler uses Brasília time. The mascot reacts to the run and shows the result below it. Open **Histórico** to read the last 20 results for an agent.

### Administration

Administrators can compare activity across 7, 14 or 30 days, inspect failed runs and export daily totals as CSV. They can also revoke sessions in the user directory and review account actions in the audit log.

![Admin dashboard comparing daily agent runs, new accounts, agents created, failures and quota usage](docs/screenshots/admin.jpg)

_The screenshots show the Brazilian Portuguese interface with fictional accounts and sample activity._

## Local setup

Use **Bun 1.5**, **Docker Compose** and a Resend API key. The app validates its email configuration at startup. The DeepSeek key is only required to run agents or use the administrator chat.

### 1. Install the project

```sh
git clone https://github.com/Nelcota/NelcotaAgents.git
cd NelcotaAgents
bun ci
cp .env.example .env
```

### 2. Configure the environment

Edit `.env` before starting PostgreSQL for the first time. Keep the local origin and database URLs from [`.env.example`](.env.example). Bun expands the database passwords in those URLs.

| Variable                                                   | Local value                                                                                                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                                       | A stable, random secret of 32–256 characters.                                                                                                   |
| `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `TEST_DB_PASSWORD` | Three distinct URL-safe passwords for PostgreSQL, the app and the test suite.                                                                   |
| `RESEND_API_KEY`, `RESEND_FROM`                            | A sending key and sender on the verified `nelcota.com` domain. The [auth configuration](src/auth/server/config.server.ts) enforces this domain. |
| `DEEPSEEK_API_KEY`                                         | A server-only key for text generation. DeepSeek bills the configured account.                                                                   |

Run this command four times to generate independent values for the auth secret and the three passwords.

```sh
bun -e 'console.log(crypto.randomUUID())'
```

### 3. Start the app

```sh
bun run db:up
bun run db:migrate
bun run dev
```

Open [localhost:3000](http://localhost:3000) and select **Criar conta**. The development command starts both the web server and the scheduler. Restart them after changing the environment.

## Your first agent

1. Open **Meus agentes** and select **Começar com Nilo**. With an agent already saved, find Nilo under **Modelos de agentes** in the menu.
2. Click the text under **O que faz** to change the task. For example, _Organize minha manhã em três blocos de foco com pausas de dez minutos._
3. Select **Testar agora** to read an answer before saving. Leave **Executar automaticamente** off to run Nilo only when you ask.
4. Select **Criar agente**. Open Nilo from the list and click the **Executar agora** arrow. The result appears below the mascot. You can revisit the result in **Histórico**.

Each run sends the agent’s name, instructions, date and task to DeepSeek. The app stores the resulting text in PostgreSQL. By default, manual and scheduled runs share a daily allowance of 10 requests per account and 100 across the project.

## Development

| Command                        | Purpose                                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| `bun run verify`               | Check formatting, lint, types and tests. Keep the separate test database running.  |
| `bun run build`                | Build the client and server.                                                       |
| `bun run preview`              | Preview the build with the scheduler. Stop the dev server first to free port 3000. |
| `bun run db:studio`            | Inspect the local database with Drizzle Studio.                                    |
| `docker compose stop postgres` | Stop PostgreSQL and keep the data volume.                                          |

The [TanStack Start routes](src/routes) connect the [React dashboard](src/panel) to [Better Auth](src/auth/server) and [PostgreSQL through Drizzle](src/database). The [agent worker](src/agents/worker.ts) runs independently of the web server and shares the [DeepSeek client](src/assistant/deepseek.server.ts) with the administrator chat.

See the [operations guide](docs/operations.md) for administrator setup, production scheduling, migrations, recovery and report definitions.
