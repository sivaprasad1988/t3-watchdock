# T3 Watchdock

Small self-hosted web app to start GitLab pipelines, watch their jobs and play manual jobs — plus:

- a **TYPO3 release watcher** that starts the staging pipelines automatically when a new TYPO3 version is published,
- **notifications** in Microsoft Teams (or by email) before and after these automatic runs,
- **TYPO3 status per project** (version, extensions, status checks and their history) read via the t3monitor extension,
- a **Scheduler** page to set when the automatic checks run.

Python web app ([Flask](https://flask.palletsprojects.com), served by [Gunicorn](https://gunicorn.org); `requirements.txt`). Uses the `openssl` command for t3monitor (built into macOS and the Docker image). Listens on `127.0.0.1` by default; for other hosts put your own reverse proxy in front.

## Features

- **Login** — named user accounts, managed on the command line (`bin/t3-watchdock add-user NAME`); every page and API call needs a session (see *Login*)
- **GitLab token per user** — only signed-in people use GitLab: everyone saves their own token in *Profile*, so GitLab shows who did what; automatic TYPO3 updates run with the token of the project's responsible person; no shared token; all tokens stored encrypted (see *GitLab tokens*)
- **Project list** — GitLab projects (path + branch) managed in the UI, stored in the SQLite database `watchdock.db`
- **Project form pre-fill** — new projects start with defaults (staging/production, `build:main`, TYPO3 13, `TARGET_TASK_NAME` from `WATCHDOCK_DEFAULT_TASK` (empty by default)); branch, production branch and TYPO3 major are select boxes; when GitLab is reachable, project path search plus name, branches, manual jobs (CI lint) and TYPO3 major are read from GitLab
- **Export / import projects** — *Settings → Export / import projects* writes all projects including their t3monitor keys and Basic auth passwords to one JSON file and reads such a file again (existing projects are skipped unless *Overwrite* is ticked). The GitLab token and Teams webhook URL are never exported (SMTP comes from `.env`)
- **Run pipelines** — the project page has one card for staging and one for production, each with its own ▶ button (*Run staging*, *Run production*) and its latest pipeline; plus the "TYPO3 update" run (header icon), each with its own CI variables
- **Run all** — ▶ on the Projects page starts the normal (non-production) pipeline of every project with CI/CD at once (one confirmation, failures reported per project)
- **Projects without CI/CD** — untick *Uses GitLab CI/CD* in the project form: no pipelines, no TYPO3 auto-update, no *Run all*; the project page shows only the TYPO3 status (t3monitor). Path and branch are optional; with a branch, extension update messages contain ready-to-run commands, without one they only list the updates
- **Production pipelines** — started directly from the production card, independent of staging (see below)
- **Pipeline progress** — one step per stage (✓ done, spinner running, ✕ failed, ▶ manual job waiting — click ▶ to play it); the job table is in the collapsible *Job details* (opens by itself when a job failed)
- **Auto-play** — listed manual jobs (e.g. `build:main`) are started automatically once they become playable (polled every 15 s, max. 2 h)
- **TYPO3 watcher** — checks `get.typo3.org` for the latest release of a major version on the schedule set in *Scheduler*; on a new version it announces the update in Teams, then triggers the pipeline of every project with `auto_typo3.enabled` (plus a macOS notification when not running in Docker)
  - First check only stores a baseline, it does not trigger
  - Failed triggers are retried on the next check
- **Notifications (Microsoft Teams, email)** — when a pipeline started by the TYPO3 watcher has finished (success, failed, canceled, skipped), a Teams message and/or email with status and link is sent; also when the auto-trigger could not start the pipeline. The TYPO3 health check sends a summary per scheduled run and alerts on new findings (see below). Set up in *Settings*
- **TYPO3 status (t3monitor)** — reads TYPO3 version, extensions and status checks from sites with the [t3monitor](https://github.com/BrainAppeal/t3monitor) extension, plus server info (PHP, database, web server, OS kernel without hostname), for the production and (optionally) the staging instance of a project; shown on the project page with a change history (see below)
- **Extension updates & changelogs** — newest compatible release per extension from Packagist (major updates marked separately); click an extension row to read the changelog of that release
- **Projects page** — switch between *grid* (project cards) and *list* (TYPO3 overview table), remembered per browser. A card shows the GitLab avatar, name, monitoring pills per environment (*Key missing* when no key is saved) and the latest CI/CD run with its status. Same layout in every style; the style only changes colours and fonts. Filter icon opens tabs per technology (TYPO3, PHP, Database, Web server, OS) with one chip per version and its project count (*All* = no filter; TYPO3 by major, shown as `v13`, the rest by product + major.minor; a project matches if production or staging matches); refresh icon re-checks the TYPO3 status of every monitored site (4 at a time)
- **Refresh progress** — every refresh icon fills from bottom to top while it works (finished sites plus an estimate for the ones in flight)
- **TYPO3 overview on the home page** — table (list view) with row numbers and a sort select (project order, name, newest check); per project and environment the TYPO3 version (↑ = update available), PHP / database / web server versions and icon chips with counts: errors (circle), warnings (triangle), security advisories (shield), PHP and nginx version check (clock), *OK* when there is nothing to report (tooltip = full text); *versions differ* / *PHP differs* markers and the oldest last check; data from the last TYPO3 health check
- **PHP, nginx & security advisories** — scheduled check of every instance: PHP version against the newest release on [php.net](https://www.php.net/releases/) and the support dates on [endoflife.date](https://endoflife.date/php) (*end of life*, *security fixes only*, newer patch release available, marked *security release*), nginx against the current mainline and stable release on [nginx.org](https://nginx.org/en/download.html) (*newer release of the branch*, *branch no longer supported*) and TYPO3 core (`typo3/cms-core`) plus public extensions against the [Packagist security advisories](https://packagist.org/apidoc#list-security-advisories) (FriendsOfPHP, GitHub). Uses the data of the last TYPO3 health check (no extra request to the sites). Results: *Security* section on the project page, shield / clock chips in the overview; Teams/email message only for findings not reported before
- **Versions page** (*Versions* in the menu) — the same version report in the app: stats, severity icons per TYPO3 / PHP / database / web server version, filter (all, needs action, security / end of life only), security advisories and newest releases; the refresh button computes it again from the last TYPO3 health check and the current release data
- **Daily version report** — email every day (default 07:30, also when everything is current): TYPO3, PHP, database (MySQL / MariaDB) and web server (nginx, Apache httpd incl. CVEs from httpd.apache.org) of every site against the newest releases (get.typo3.org, php.net, nginx.org, endoflife.date), a severity icon per version (red ! security issue / end of life, orange ↑ update, green ✓ current, grey – not checked), the known security advisories and the newest releases
- **PHP & nginx releases** — every 3 h php.net and nginx.org are checked for new releases; one Teams/email message per new version with the monitored sites still on an older version (the first run only stores the current versions)
- **Scheduler** — page to set when the TYPO3 release check, the TYPO3 health check and the security check run: every N hours or daily at a fixed time on chosen weekdays; shows last run, result and next run, with *Run now*
- **Run history & log** — kept in the SQLite database `watchdock.db` (all runs, newest 10 000 log entries)
- **Plugins page** — nav bar, after *Settings*: one row per plugin in `plugins/` with name and On/Off; click to open the description, the on/off switch and the plugin's settings (JSON). See *Plugins*
- **Save & close** — Scheduler and Settings forms have *Save* (stay on the page) and *Save & close* (back to Projects)
- **Flash messages** — results and errors appear top right (green ✓ / red ⚠; 6 s, errors 12 s; click to close)
- **Icon buttons** — actions are icons with a tooltip (also the accessible name); icon set: [Lucide](https://lucide.dev), see *Icons*
- **Dark / light theme** — *Profile → Appearance → Theme*: *Auto* (follows the system setting), *Light* or *Dark*; the choice is saved in the browser (`localStorage`) and applied before the page is drawn
- **Focus style** — choose *Focus* in *Profile → Appearance → Style* for a quieter look with less repeated copy (its projects page layout is now the layout of every style). It follows the Auto, Light, or Dark setting and is saved per browser.
- **Guided tour** — the ⓘ button in the header starts an 18-step tour across Projects, a project, Activity, Scheduler, Settings and Profile (spotlight + popup, → / ← / Esc, progress bar). Starts once by itself on the first visit per browser; an unfinished tour resumes after a reload. Steps whose element is missing (e.g. no projects) are skipped
- **Responsible person** — *Edit project → Basics → Responsible person* (a Watchdock user); the project card shows their GitLab picture (read with their own token; initials without one). Automatic TYPO3 update pipelines of the project run with this person's GitLab token
- **Profile picture** — the Profile page shows your GitLab picture when your own token is stored
- **Terminal style** — monospace font everywhere (system SF Mono/Menlo, no web fonts), square corners, outlined buttons, `$ ~/t3 watchdock` prompt with blinking cursor, `#`/`##` heading prefixes and `./` nav links; project cards of equal height with the CI/CD line at the bottom, environments as `PRD` / `STG`, a waiting manual job as an info icon with the message in a tooltip (hover, focus or click); *Dark* = phosphor green on black, *Light* = paper terminal; saved per browser
- **Turbo C++ style** — classic DOS IDE look in the 16-colour CGA palette — grey menu bar with red hotkey letters and green selection, windows with double borders and centered titles, green buttons with shadow, cyan input fields; *Dark* = blue editor screen, *Light* = grey dialog look

## Requirements

- Python 3 with the packages from `requirements.txt` (Flask, Gunicorn; installed in the Docker image automatically)
- `openssl` command (for t3monitor; present on macOS and in the Docker image)
- GitLab personal access token with `api` scope
- Docker (recommended) — or run directly with Python
- macOS for notifications (only when not running in Docker)

## Quick start

Two ways to run T3 Watchdock. Docker is recommended (one container, configured only by environment variables).

### A) Docker (recommended)

1. **Get the code and build the image**

   ```bash
   git clone <repository-url>
   cd t3-watchdock
   cp .env.example .env                 # compose reads this file, so create it first
   docker compose build
   ```

2. **Create the key and configure**

   ```bash
   docker run --rm t3-watchdock python app.py gen-secret-key     # prints a key
   ```

   Edit `.env` and set at least:
   - `WATCHDOCK_SECRET_KEY` — the key printed above. Keep it safe and unchanged: a new key makes stored GitLab tokens unreadable.
   - `WATCHDOCK_ADMIN_USER` and `WATCHDOCK_ADMIN_PASSWORD` — first login, password 12+ characters.
   - Optional: `WATCHDOCK_GITLAB_URL` (default `https://gitlab.com`), `WATCHDOCK_PUBLIC_URL`, SMTP / Teams. All variables are listed with comments in [`.env.example`](.env.example).

3. **Start**

   ```bash
   docker compose up -d
   docker compose logs -f        # check: no "Initial user not created" line
   ```

4. **First steps in the browser**
   1. Open <http://127.0.0.1:8787> and sign in with the admin user from `.env`.
   2. *Profile → GitLab token*: save your own GitLab personal access token (`api` scope). Every user has their own token; it is not an environment value.
   3. Add projects (UI), or import a JSON export (*Settings → Export / import projects*). Start from `config.example.json` if you want to see the layout.
   4. More users: `docker compose exec watchdock bin/t3-watchdock add-user NAME`.

5. **Later:** `docker compose up -d --build` after code changes. Optional HTTPS with your own hostname: see *Deploy with Docker*. Optional features: see *Plugins*.

A password under 12 characters is refused: the app starts, logs `Initial user not created`, and no account exists.

### B) Without Docker (runs only while the terminal is open)

```bash
git clone <repository-url>
cd t3-watchdock
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # once
.venv/bin/python app.py add-user NAME      # asks for a password (12+ characters)
.venv/bin/python app.py                    # Gunicorn on http://127.0.0.1:8787, with the TYPO3 watcher
```

- `--no-watch` after `app.py` starts with the TYPO3 release check paused (Scheduler).
- No key variable needed: the first start creates a secret key in `~/.t3-watchdock-secret-key` (mode 600). Back it up; without it stored GitLab tokens cannot be read.
- Then continue with step 4 above (sign in, save your GitLab token, add projects).
- `config …` and the account commands need no packages: plain `python3 app.py config get` works without the venv.

### App server (Gunicorn)

`app.py` (and `bin/t3-watchdock start`) replaces itself with Gunicorn, settings in `gunicorn.conf.py`:

- **Exactly one worker** (`workers = 1`), several threads (`threads`, default 16, env `WATCHDOCK_THREADS`). The scheduler and the pipeline mail watches run as threads inside the worker; a second worker would trigger every pipeline and notification twice. Do not raise `workers`.
- Worker timeout 300 s, graceful stop 10 s (`docker compose stop` / Ctrl+C).
- Request size max. 10 MB in the app as well (`413`).
- No access log (as before); errors go to stderr, app events to the Activity log.

## Login

Every page and every API call needs a signed-in session; without one, pages redirect to `/login` and API calls answer `401`. Accounts are created on the command line (never in the browser), plus one first admin from `WATCHDOCK_ADMIN_USER` / `_PASSWORD` at start.

```bash
bin/t3-watchdock add-user NAME        # new account, asks for the password twice
bin/t3-watchdock set-password NAME    # new password, signs the user out everywhere
bin/t3-watchdock remove-user NAME     # delete account and its sessions
bin/t3-watchdock unlock-user NAME     # unlock after 3 failed logins
bin/t3-watchdock list-users           # names, creation dates, own GitLab token, locked accounts
bin/t3-watchdock gen-secret-key       # print a new key for WATCHDOCK_SECRET_KEY
```

- **`bin/t3-watchdock`** without a command lists all commands. `bin/t3-watchdock start [--no-watch]` starts the app (same as `python3 app.py`); `config …` and the account commands work as with `app.py`. Works from any directory and through a symlink. When T3 Watchdock is installed with Composer, it is available as `vendor/bin/t3-watchdock` (needs `"bin": ["bin/t3-watchdock"]` in a `composer.json`; this repository has none yet).
- **Docker:** `docker compose exec watchdock bin/t3-watchdock add-user NAME`.
- **Portainer:** *Containers →* the Watchdock container *→ Console* (the *Exec console* icon). Command `/bin/bash`, **User `watchdock`** (not `root`, so the database file keeps its owner), *Connect*. In the terminal (working directory `/app`) run the account command, for example `bin/t3-watchdock add-user NAME`, and type the password twice yourself. Disconnect when done. Accounts live in the app database, so they survive a container restart; a Linux user added in the console does not create a Watchdock login and is lost when the container is recreated.
  - If `add-user` stops with `NameError: name 'getpass' is not defined` (a version where the password prompt is broken), use this in the same console: `python3 -c "import builtins,getpass,runpy,sys; builtins.getpass=getpass; sys.argv=['app.py','add-user','NAME']; runpy.run_path('/app/app.py', run_name='__main__')"`.
- **Names:** 1–64 characters, letters, digits and `. _ @ -`. **Passwords:** at least 12 characters.
- **Sessions:** 12 hours from sign-in (no extension on activity). *Sign out NAME* in the header ends the session.
- **Account lock:** 3 failed logins in a row lock the account; also the correct password is then refused. Only `unlock-user NAME` or `set-password NAME` on the command line unlock it. A successful login resets the count. Lock and unlock are written to the log.
- **Failed logins per address:** 5 failures per client address (any name) within 15 minutes block that address for the rest of the window (in memory, reset on restart). Behind a reverse proxy all requests come from the proxy address, so the limit then applies to everyone together.
- **Profile** (user icon in the header, `#/profile`): your GitLab picture (with your own token stored), full name and email (optional, stored with the account; login name read-only), *Appearance* (theme and style, saved per browser), your own GitLab token (see *GitLab tokens*), and change your own password in the browser. Needs the current password; your other sessions are signed out, the current one stays. A wrong current password counts as a failed login (3 lock the account).
- A locked account is also signed out everywhere.
- Logins and logouts are written to the log (*Activity*) with the user name.
- **After updating** an existing instance: the database gets the `users` and `sessions` tables automatically on start, but no account. Run `add-user` once, otherwise nobody can sign in. Since the per-user GitLab tokens (schema version 6): create the secret key first (see *Quick start*), let every user save their own token in *Profile*, and set a responsible person on every project with TYPO3 auto-update. Schema version 7 removes the shared service token and the admin flag again.

## Configuration

Projects and settings are stored in the SQLite database `watchdock.db` (gitignored, mode `600`). The layout is the same as the former `config.json` (see `config.example.json`):

- **First start:** an existing `config.json` (and `state.json`) is imported once and renamed to `config.json.imported-<time>` (backup). Editing `config.json` after that has no effect.
- **Projects:** add and edit them in the UI; move them between instances with *Export* / *Import* on the projects page (JSON file, includes keys and passwords).
- **Settings without a UI** (`port`, `plugins`, `t3monitor_local_vendors`, …): command line, also while the app runs:

```bash
python3 app.py config get                     # all settings
python3 app.py config set plugins '{"example": {}}'
python3 app.py config unset plugins
docker compose exec watchdock python app.py config get    # same in Docker
```


| Key | Description |
|---|---|
| `port` | HTTP port (default `8787`) |
| `scheduler.<task>` | Schedule per task (`typo3_release`, `t3monitor`): `enabled`, `mode` (`interval`/`daily`), `hours`, `time` (`HH:MM`), `days` (0 = Mon … 6 = Sun); set in the *Scheduler* page |
| `check_interval_hours` | Old setting: default interval of the TYPO3 release check until a schedule is saved |
| `projects[].id` | Stable ID, generated from `path` + `ref` |
| `projects[].name` | Display name |
| `projects[].gitlab_url` | GitLab base URL |
| `projects[].ci` | `false` = project without GitLab CI/CD (monitoring only); missing = `true` |
| `projects[].path` | Project path, e.g. `group/project` (optional when `ci` is `false`) |
| `projects[].ref` | Branch to run the pipeline on (optional when `ci` is `false`; used for update commands) |
| `projects[].variables` | CI variables for a normal run |
| `projects[].auto_play` | Manual jobs to auto-play after a normal run |
| `projects[].auto_typo3.enabled` | Enable TYPO3 auto-trigger for this project |
| `projects[].auto_typo3.major` | TYPO3 major version to watch, e.g. `13` |
| `projects[].auto_typo3.variables` | CI variables for a TYPO3 update run |
| `projects[].auto_typo3.auto_play` | Manual jobs to auto-play after a TYPO3 update run |
| `projects[].production.ref` | Production branch; empty = no production card |
| `projects[].production.variables` | CI variables for the production run |
| `projects[].production.auto_play` | Manual jobs to auto-play after the production run |
| `projects[].t3monitor.url` | Site URL with the t3monitor extension; key is stored in `<project-id>.t3monitor-key` |
| `projects[].t3monitor.auth_user` | HTTP Basic auth user for password-protected sites (empty = none); password in `<project-id>.t3monitor-auth` |
| `projects[].t3monitor_staging.url` / `.auth_user` | Same for the staging instance; key in `<project-id>.t3monitor-staging-key`, password in `<project-id>.t3monitor-staging-auth` |
| `teams.enabled` | Send Teams messages for TYPO3 auto-trigger runs; webhook URL is stored in `.teams-webhook` |
| `t3monitor_interval_hours` | Old setting: default interval of the TYPO3 health check until a schedule is saved |
| `t3monitor_local_vendors` | Composer vendors of own extensions, hidden and not tracked in history (default none, or `WATCHDOCK_LOCAL_VENDORS`; `dev-*` versions also count as local) |
| `plugins.<name>` | Switch on a plugin from `plugins/<name>/` and hold its settings (`false` or `{"enabled": false}` = off); see *Plugins* |

Changing a project's TYPO3 major resets its baseline (no immediate trigger).

## Scheduler

Page *Scheduler* (top menu) lists the automatic tasks:

| Task | Does |
|---|---|
| TYPO3 release check | Checks `get.typo3.org`; on a new release: Teams announcement, then the update pipelines on staging |
| TYPO3 health check (version, extensions, status) | Reads TYPO3 version, extensions and status checks of every instance (production, staging) with t3monitor URL and key |
| Daily version report | Email with TYPO3, PHP, database and web server (nginx, Apache) versions of every site, severity icons, advisories; sent every run |
| PHP & nginx releases | New PHP (php.net) and nginx (nginx.org) releases; one message per new version with the sites still on an older one |
| PHP, nginx & security advisories | For every instance with t3monitor data: PHP version against support dates and the newest release (end of life, newer patch release), nginx against the current mainline/stable release, TYPO3 core and public extensions against known security advisories; one message per run, only for new findings |
| TYPO3 security announcements | Reads the TYPO3 security feed (`news.typo3.com/security/rss-security`): core and extension advisories and public service announcements (e.g. security release pre-announcements). The first run stores the current entries; afterwards one message per run for new entries. The latest entries are listed on the *Activity* page |
| Upcoming security releases | Advance notice of security releases: PHP (news entry on `php.net`, e.g. "Upcoming Critical PHP Security Release") and the Oracle MySQL Critical Patch Update calendar (third Tuesday of Jan/Apr/Jul/Oct, announcement the Thursday before). nginx, Apache httpd and MariaDB publish no advance notice, so they are reported when the release is out. Per source the first run is a baseline (only items of the last 3 days are announced); then one message per run for new items, with the monitored instances running the product |

- Per task: on/off, *Every N hours* (0.25–168) or *Daily at a fixed time* on chosen weekdays; shows last run, result and next run; **▶ Run now**.
- Tasks run only while the launcher runs (checked every 30 s). A run missed while it was off starts right after the next start.
- Default until a schedule is saved: every 6 h (or the old `check_interval_hours` / `t3monitor_interval_hours`); PHP, nginx & security advisories: daily at 07:00; TYPO3 security announcements and PHP & nginx releases: every 3 h; upcoming security releases: every 1 h.
- `python3 app.py --no-watch` pauses the TYPO3 release check (shown as *paused*).

## TYPO3 status (t3monitor)

1. In the TYPO3 site: *Admin Tools → Settings → Extension Configuration → t3monitor → encryption_key* (64 characters).
2. In the launcher: project → **Edit** → *t3monitor – Production* and/or *t3monitor – Staging*: site URL and key → **Save changes**. Or use the pencil on the *Production* / *Staging* tile of the project page: a modal with the same fields for that instance only (saves only that instance). Each instance has its own key (the staging site has its own `encryption_key`).
3. The project page shows a *System overview* tile per instance (TYPO3, PHP, database, web server, error/warning badges, last check) with three icons: refresh (this instance now), pencil (monitoring settings of this instance) and expand. The expand icon (or a badge) opens the **TYPO3 status** modal: site, environment, check time and schedule; a banner (*N errors and M warnings need attention* / *All checks passing*, with *Review problems*); TYPO3, Security, Extensions, *Unchanged since*; server chips; and the expandable rows *Problems*, *Security* (only with findings), *All status checks*, *Extensions*, *Update history* and *Change history*. The refresh icon in the modal fetches that instance immediately, the one in the page header both instances; otherwise on the schedule of the *TYPO3 health check* task in *Scheduler*. After every finished pipeline (success or failed) the deployed instance is checked too (production branch → Production, other branches → Staging): right away when the pipeline view is open while it finishes (the tile's refresh icon fills, then the tile shows the new result), otherwise within about 2 minutes in the background.
4. The home page shows all projects in one table (production and staging side by side).

- Request: `?t3monitor=1&secret=<first 32 chars of the key>&reports=internal,security,installed_extensions,system`; the answer is AES-encrypted with the last 32 chars (never sent), decrypted with `openssl`.
- Only technical data is stored (version, extensions, status checks) — no backend users or paths.
- **Extension updates:** for every public extension the newest stable release on [Packagist](https://packagist.org) whose `typo3/cms-core` requirement fits the site's TYPO3 version is looked up (column *Latest*). Rows with an update are tinted; major updates (e.g. 7.x → 8.0, may contain breaking changes) get an amber tint and a *major* chip. Counts appear in the section header and the *Extensions* box. Local extensions are skipped; packages not on Packagist show *not on Packagist*. Package lists are cached for 1 h; if Packagist is unreachable the TYPO3 health check still succeeds (*unknown*).
- **Changelog:** click an extension row to show the changelog of the latest version (when an update is available) or of the installed version. Sources in this order: GitHub/GitLab release notes of the tag, then the changelog file at the tag (`CHANGELOG.md`, `ChangeLog`, … — the section of that version, or the per-version file it links to). Links to the source, the full compare view (installed → latest) and the repository. Only packages hosted on github.com or gitlab.com; results are cached until restart.
- History in `t3monitor/<project-id>.json` (production) and `t3monitor/staging/<project-id>.json` (staging): a new entry only when something changes (TYPO3 version, extension added/removed/updated, status severity); otherwise "seen until" is updated. Last 300 changes are kept.
- Key file: mode `600`, removed with the project. The edit form can reveal an individual saved key on demand over same-origin HTTPS or localhost.
- Password-protected site (HTTP Basic auth): set *Basic auth user* and *password* in the project's t3monitor settings. The user is stored in the database, the password in `<project-id>.t3monitor-auth` (mode `600`, never sent to the browser). Empty user = no basic auth.

## Notifications (Microsoft Teams, email)

Microsoft Teams (no mail server needed):

1. In Teams, open the channel → **⋯ → Workflows** → template **"Send webhook alerts to a channel"** (older name: "Post to a channel when a webhook request is received") → select team and channel → copy the webhook URL shown at the end.
2. *Settings → Microsoft Teams notifications*: paste the URL, tick *Send Teams messages*, **Save & send test message**.
3. To get a Teams alert for each message: channel → **⋯ → Channel notifications → Custom → All new posts: Banner and feed**.

Anyone who has the webhook URL can post into the channel — treat it like a password (never paste it into chats or tickets).

Email (optional, needs SMTP access): set through `WATCHDOCK_SMTP_*` in `.env` (host, port, security, user, password, sender, recipients, `WATCHDOCK_SMTP_ENABLED`) and/or in *Settings → Email*. Per field, a value saved in the UI wins; an empty field uses the `.env` value, and a note under each field shows the source. The UI password is stored encrypted in the database. **Send test email** saves, then sends.

- Before the staging pipelines of a new TYPO3 release start, one message "New TYPO3 x released: starting update on staging" lists all affected projects (sent once per project and version, not again on retries).
- Only pipelines started automatically by the TYPO3 watcher are watched (not manual runs, Run all or production runs).
- **TYPO3 health check, scheduled run** (also *Run now* in Scheduler): **one summary message per run** with every site (production and staging): TYPO3 version, errors, warnings, extension updates (`NEW` = first time reported, `MAJOR` = may contain breaking changes), new errors, and sites whose check failed.
- **t3monitor, refresh icon** on a project (modal, page header or Projects page): a message only when something is new for that site — the check failed (once per new error text), new errors appeared (the first check of a site is the baseline), or a new extension update was found. Each extension version is reported as new only once.
- Teams Workflow webhooks answer *accepted* (HTTP 202) before the message is posted. If the test message is accepted but does not appear, open the run history of the Workflow in Teams (**Workflows → the flow → Run history**) to see why it failed.
- The pipeline status is polled every 60 s; the message is sent once it has finished. After 24 h without a final status a "NOT FINISHED" message is sent.
- If the pipeline could not be started, a "NOT STARTED" message is sent (on every failed retry).
- Pending pipelines are kept in the database (`watchdock.db`) and watched again after a restart.
- Webhook URL (`.teams-webhook`) is stored with file mode `600` and never sent to the browser; leave the field empty to keep the stored value.
- Send errors are written to the Activity log.

## Production pipelines

1. Run the staging pipeline (▶ on the *Staging* card, or ▶ *Run all*) and check the result.
2. Merge `staging` into the production branch **in GitLab** — the launcher does not merge.
3. Click ▶ on the *Production* card (red) and confirm. A pipeline starts on the production branch with the production variables and auto-play jobs (API: `POST /api/run` with `"mode": "production"`).

Staging and production run independently: the launcher no longer requires a successful staging pipeline first, the confirmation dialog is the only safeguard. Runs started by the former *Promote to production* still show in *Recent runs* (as *from #…*, tagged `PROD`).

In the project form, the production branch is pre-filled from GitLab (`production` if it exists, otherwise the default branch) and the production auto-play jobs mirror the staging ones until edited. Run all and the TYPO3 auto-trigger never touch production.

## GitLab tokens

- **Personal token** — every user saves their own in *Profile → GitLab token*. Pipelines and jobs started in the browser (run, promote, production, play, auto-play of manual jobs) use it, so GitLab shows who started what. Without one, nothing that talks to GitLab works for that user (also read-only views such as pipeline status).
- **Automatic runs** — there is no shared token. The TYPO3 auto-update starts each project's pipeline (and plays its manual jobs and watches it for the result mail) with the token of the project's **responsible person**. No responsible person, or no token stored for them → the pipeline is not started, the reason is logged and sent via Teams / email, and it is retried on the next check. The other scheduled tasks (t3monitor, PHP / security, TYPO3 announcements) do not use GitLab.
- Tokens are stored encrypted (Fernet, package `cryptography`) in `watchdock.db`, read server-side only, never sent to the browser or exported. They can be tested and removed in the UI.
- **Key** — kept outside the database, so a copy of the database alone does not reveal the tokens. First match wins: `WATCHDOCK_SECRET_KEY` (the key; in Docker set it in `.env`), `WATCHDOCK_SECRET_KEY_FILE` (path to a file with the key), else `~/.t3-watchdock-secret-key` (created on first local start without Docker, mode `600`). The Docker image requires the variable and refuses to start without a key. A lost or changed key makes the stored tokens unreadable: save them again. Back up the key separately from the database.
- **Upgrade** — a former shared `.gitlab-token` (app folder or `~/.gitlab-token`) is no longer read; on start the log names it so it can be deleted.
- **Docker upgrade** — an older Docker setup read the key from the host file `~/.t3-watchdock-secret-key`. Copy its content into `WATCHDOCK_SECRET_KEY` in `.env`, otherwise the stored tokens become unreadable.

## Deploy with Docker

One image, configured **only through environment variables** (full list with comments: [`.env.example`](.env.example)). Data lives in the volume `/data`; the app speaks plain HTTP on port `8787`, TLS and the public hostname are done by your reverse proxy ([nginx example](docs/examples/nginx/watchdock.conf)).

```bash
cp .env.example .env     # set WATCHDOCK_SECRET_KEY (docker run --rm t3-watchdock python app.py gen-secret-key),
                         # WATCHDOCK_ADMIN_USER / _PASSWORD, WATCHDOCK_PUBLIC_URL, SMTP / Teams if wanted
docker compose up -d --build
```

Without compose:

```bash
docker build -t t3-watchdock .
docker run -d --name t3-watchdock --restart unless-stopped -p 127.0.0.1:8787:8787 \
  --env-file .env -v watchdock-data:/data t3-watchdock
```

| Variable | Meaning |
|---|---|
| `WATCHDOCK_SECRET_KEY` | **Required.** Encrypts the stored GitLab tokens; the container refuses to start without it. Keep it unchanged. The image sets `WATCHDOCK_REQUIRE_SECRET_KEY=1` (no key file inside the container); without Docker and without a key variable, one is created in `~/.t3-watchdock-secret-key` (mode 600). |
| `WATCHDOCK_ADMIN_USER`, `WATCHDOCK_ADMIN_PASSWORD` | First login, created at start if the user does not exist (existing accounts are never changed). Password: 12+ characters. |
| `WATCHDOCK_PORT` / `WATCHDOCK_HOST` | Listen port (default `8787`) / bind address (image: `0.0.0.0`). |
| `WATCHDOCK_PUBLIC_URL` | Address for links in mails/Teams; its host is accepted as Host header. *UI: Settings → Address.* |
| `WATCHDOCK_GITLAB_URL` | Default GitLab URL for new projects and Profile tokens (default `https://gitlab.com`). Known-host check also allows it. |
| `WATCHDOCK_DEFAULT_TASK`, `WATCHDOCK_DEFAULT_TYPO3_MAJOR` | Pre-filled `TARGET_TASK_NAME` (default empty) and TYPO3 major (default `13`) in the project form. |
| `WATCHDOCK_LOCAL_VENDORS` | Composer vendors of your own extensions, comma-separated (default none). A value saved with `config set t3monitor_local_vendors` wins. |
| `WATCHDOCK_ALLOWED_HOSTS` | Extra accepted Host values, comma-separated. |
| `WATCHDOCK_BEHIND_PROXY` | `1` = trust `X-Forwarded-Proto` / `-For` from your proxy (it must overwrite them). Never set without a proxy. |
| `WATCHDOCK_SMTP_HOST` `_PORT` `_SECURITY` `_USER` `_PASSWORD` `_FROM` `_TO` `_ENABLED` | Email notifications. Defaults: a value saved in *Settings → Email* wins per field, empty fields use these variables. |
| `WATCHDOCK_TEAMS_WEBHOOK_URL`, `WATCHDOCK_TEAMS_ENABLED` | Teams notifications. *UI: Settings → Teams.* |
| `WATCHDOCK_NO_WATCH` | `1` = start with the TYPO3 release watcher paused (same as `start --no-watch`). |
| `WATCHDOCK_BIND`, `WATCHDOCK_IMAGE` | Compose only: host address of the published port (default `127.0.0.1`) and image name (default `t3-watchdock:latest`, e.g. a registry path). |
| `COMPOSE_FILE`, `WATCHDOCK_TRAEFIK_DYNAMIC` | Compose only: files to combine (e.g. the Traefik add-on) and the folder with the Traefik routing file (default `docs/examples/traefik-local/dynamic`; point it to your own copy for another hostname). |
| `WATCHDOCK_PLUGINS` | Plugins on until saved in the UI, e.g. `example`. |
| `WATCHDOCK_THREADS`, `TZ`, `WATCHDOCK_DATA` | Request threads (16), time zone (`Europe/Berlin`), data folder (`/data`). |

- Every variable also accepts `NAME_FILE` (path of a file with the value), e.g. `WATCHDOCK_SECRET_KEY_FILE=/run/secrets/key`.
- Settings marked *UI* are **defaults**: once saved in the web UI, the saved value wins over the variable. Port, host, data folder, proxy mode and secret key are environment only.
- **Port trap:** the Host check includes the port. With `docker run -p 18787:8787` the browser sends `127.0.0.1:18787` and gets `403` unless you add it to `WATCHDOCK_ALLOWED_HOSTS`. Compose maps the same port on both sides, so it is fine there.
- The Host check applies to the published port: the hostname (and port) the browser uses must be `localhost`/`127.0.0.1` with port `WATCHDOCK_PORT`, or listed via `WATCHDOCK_PUBLIC_URL` / `WATCHDOCK_ALLOWED_HOSTS`. Do not map a different host port without a proxy that passes the right `Host`.
- The container runs as a non-root user (uid `10001`), has a health check and exactly one Gunicorn worker (scheduler threads run inside it).
- Back up the volume with SQLite's backup function, not a plain copy of a running `watchdock.db`; keep `WATCHDOCK_SECRET_KEY` separately.
- Reverse proxy checklist: only the proxy is reachable from outside; overwrite `X-Forwarded-*`; write timeout 300 s; request body up to 10 MB; rate limit and security headers as in the example. Outbound access is needed to GitLab, get.typo3.org, php.net, nginx.org, Docker Hub, packagist and the SMTP server.
- Local HTTPS with Traefik and an mkcert certificate as an add-on file: set `COMPOSE_FILE=compose.yaml:docs/examples/traefik-local/compose.yaml` in `.env`, then the usual `docker compose up -d --build` ([`docs/examples/traefik-local`](docs/examples/traefik-local/compose.yaml)); set `WATCHDOCK_PUBLIC_URL=https://watchdock.local` and `WATCHDOCK_BEHIND_PROXY=1` in `.env`. For your own hostname copy `docs/examples/traefik-local/dynamic/` to a folder of your own, replace `watchdock.local` (host rules, certificate file names in `certs/`), and set `WATCHDOCK_TRAEFIK_DYNAMIC=<that folder>` in `.env`.

| Task | Command |
|---|---|
| Update after code changes | `docker compose up -d --build` |
| Logs | `docker compose logs -f` |
| More users | `docker compose exec watchdock bin/t3-watchdock add-user NAME` |

## Icons

The UI uses [Lucide](https://lucide.dev) icons (ISC licence, copy in `static/icons-LICENSE.txt`), version **lucide-static 1.66.0**. There is no build step and no CDN: the icons used are copied as `<symbol id="i-<name>">` into one inline SVG sprite at the top of `static/index.html`.

| Name in the app | Lucide icon | Used for |
|---|---|---|
| `refresh` | `refresh-cw` | Refresh status |
| `play` | `play` | Run pipeline, play manual job |
| `update` | `circle-arrow-up` | Run TYPO3 update |
| `send` | `send` | Send update commands |
| `edit` | `pencil` | Edit project, edit monitoring settings of an instance |
| `ext` | `external-link` | External links |
| `details`, `close` | `maximize-2`, `x` | Open / close the status modal |
| `info` | `info` | Waiting manual job on a project card (Terminal style), guided tour button |
| `shield`, `clock` | `shield-alert`, `clock` | Security advisories / PHP check chips in the TYPO3 overview |
| `err`, `warn`, `ok` | `circle-alert`, `triangle-alert`, `circle-check` | Error / warning badges |
| `grid`, `list`, `filter`, `plus` | `layout-grid`, `list`, `list-filter`, `plus` | Projects page |
| `chev` | `chevron-down` | Expandable rows in the status modal |
| `logout` | `log-out` | Sign out (tooltip shows the signed-in name) |
| `user` | `user` | Profile page (account, password, GitLab token, appearance) |

Use in `static/app.js`: `ic("refresh")` returns the `<svg>`, `icBtn("refresh", "Tooltip text", 'data-act="…"')` an icon-only button (tooltip = accessible name). Plugins get the same helper as `watchdock.ic`.

Add an icon:

1. Find it on [lucide.dev/icons](https://lucide.dev/icons), e.g. [lucide.dev/icons/refresh-cw](https://lucide.dev/icons/refresh-cw).
2. Open the SVG of the pinned version, e.g. `https://unpkg.com/lucide-static@1.66.0/icons/refresh-cw.svg`.
3. Copy the elements inside `<svg>…</svg>` into a new `<symbol id="i-<name>" viewBox="0 0 24 24">…</symbol>` in the sprite. Stroke, width and caps come from the `.ic` class in `style.css`.
4. Use it with `ic("<name>")`. When updating the Lucide version, change the version in the sprite comment and here.

## Plugins

Optional, team-specific features live in `plugins/<name>/` and stay off until switched on on the **Plugins** page (nav bar, after *Settings*): it lists every plugin in `plugins/`, with an on/off switch and its settings as JSON. Saving reloads the page.

To add a plugin: copy its folder to `plugins/<name>/` (to write one, start from `plugins/example/`), rebuild (`docker compose up -d --build`), switch it on on the Plugins page. Plugins are Python code running inside the app, so there is no upload in the browser.

**Private plugins** (company-specific, not for the public repository): keep the source in its own folder or repository, copy it into `plugins/<name>/` on the machine that runs T3 Watchdock, add `plugins/<name>/` to `.gitignore`, and rebuild. Only the plugin API above is part of this project.

On the command line (same setting): `python3 app.py config set plugins '{"example": {}}'` (replaces the whole list).

A plugin is a folder with

- `plugin.py` — `GET = {"route": fn(query)}` and `POST = {"route": fn(body)}`, served at `/api/plugins/<name>/<route>` (same Host / Origin checks as the rest of the API)
- `static/*.js`, `static/*.css` — loaded by the web UI; a script calls `watchdock.register({projectPage(project, view), settingsPage(stack)})` to add to the project and settings pages

Switched off (or missing) plugins answer `404` and load nothing. Settings are read on every request: after switching a plugin on or off, reload the browser page. Docker copies `plugins/` into the image, so rebuild once after updating the code (`docker compose up -d --build`); Chrome extensions (`plugins/*/chrome-extension`) are not copied.

| Plugin | Purpose |
|---|---|
| [`example`](plugins/example/README.md) | Skeleton to copy for a new plugin: server routes, browser part, settings (off by default) |

## Security

- Binds to `127.0.0.1` only (Docker: only the Traefik proxy is published, on `127.0.0.1`; the app container has no published port)
- Traefik in front: HTTPS, timeouts, 10 MB request limit, rate limit per client address, security headers (see *Reverse proxy*)
- Login required for every page and API call. Passwords hashed with `scrypt` (random salt per user); the session cookie is a random token (`HttpOnly`, `SameSite=Strict`, `Secure` on HTTPS) and the database stores only its SHA-256 hash. Failed logins are rate limited; an unknown name takes as long to check as a wrong password
- Optional HTTPS with a local mkcert certificate
- `Host` header check against DNS rebinding
- `Origin` check and `application/json` requirement on POST against cross-site requests
- GitLab tokens are stored encrypted in the database, the key outside the data folder (see *GitLab tokens*). Every GitLab call uses one person's own token: the signed-in user, or the responsible person for automatic TYPO3 updates; there is no shared token; a user's GitLab picture is read with that user's own token only. Other secrets (Teams webhook URL, t3monitor keys and Basic auth passwords) are stored in separate files with mode `600`. Only t3monitor keys can be revealed from the project edit form; the project export file contains t3monitor keys and Basic auth passwords in plain text. Both work only on a same-origin HTTPS or localhost request
- Token, secrets, config, state, t3monitor history and logs are gitignored
- Outgoing connections: GitLab (only to the GitLab URLs of configured projects), `get.typo3.org`, `news.typo3.com` (security feed), the Teams webhook / SMTP server if enabled, the t3monitor site URLs, `repo.packagist.org` (only public Composer package names are sent), and — when a changelog is opened — `api.github.com`, `raw.githubusercontent.com` or `gitlab.com` (public repository paths and tags only)

## Files

| File | Purpose |
|---|---|
| `app.py` | Entry point (starts `watchdock.server.main`; `config …` and account commands) |
| `bin/t3-watchdock` | Command line wrapper for `app.py` (works from any directory, `vendor/bin` symlink) |
| `watchdock/auth.py` | Login: password hashing, accounts, sessions, failed-login limit |
| `watchdock/core.py` | Paths, settings, shared state, JSON storage |
| `watchdock/db.py` | SQLite storage: projects, settings, runs, log, scheduler results, TYPO3 baselines, pending notifications, users, sessions |
| `watchdock/alerts.py` | E-mail and Microsoft Teams notifications |
| `watchdock/gitlab.py` | GitLab API: tokens (one per user), pipelines, manual jobs, project lookup |
| `watchdock/crypto.py` | Encryption of the stored GitLab tokens (key outside the data folder) |
| `watchdock/extensions.py` | Extension update check (Packagist) and changelogs |
| `watchdock/t3monitor.py` | t3monitor client, history, change detection |
| `watchdock/watcher.py` | TYPO3 release watcher, pipeline result mails |
| `watchdock/projects.py` | Create / update project entries, export / import |
| `watchdock/scheduler.py` | Background scheduler |
| `watchdock/server.py` | Flask app: API routes, Host / Origin checks, login check |
| `gunicorn.conf.py` | Gunicorn settings (1 worker, threads, timeouts; starts the scheduler in the worker) |
| `requirements.txt` | Python packages (Flask, Gunicorn, cryptography), pinned |
| `watchdock/plugins.py` | Plugin loader (routes and browser files of enabled plugins) |
| `static/` | Web UI (`index.html` with the icon sprite, `login.html`, `style.css`, `app.js`, `icons-LICENSE.txt`) |
| `plugins/` | Optional plugins, off by default (see *Plugins*) |
| `config.example.json` | Example configuration (copy to `config.json` before the first start to import it) |
| `Dockerfile`, `compose.yaml`, `.env.example` | Docker setup (one container, configured by environment variables) |
| `docs/examples/` | Optional reverse-proxy examples (nginx, local Traefik with mkcert) |
| `watchdock.db` | SQLite database (stdlib `sqlite3`, mode `600`): projects, settings, runs, log, TYPO3 baselines, scheduler results, pending notifications, user accounts (password hashes, encrypted GitLab tokens) and sessions (gitignored). On first start an existing `config.json` / `state.json` is imported and renamed to `<name>.imported-<time>` (backup) |
| `.gitlab-token` | Legacy plaintext GitLab token: imported encrypted on start, then deleted (gitignored) |
| `.teams-webhook` | Teams webhook URL (gitignored) |
| `*.t3monitor-key` | t3monitor key per project (gitignored) |
| `*.t3monitor-auth` | Basic auth password per project for t3monitor (gitignored) |
| `*.t3monitor-staging-key`, `*.t3monitor-staging-auth` | Same for the staging instance (gitignored) |
| `t3monitor/` | t3monitor history per project (gitignored) |
