# Plan: Selectable Database Engine, Separate Scheduler Container

Status: analysis only, nothing implemented yet.

## 1. Background

The IT department asked for an external database (MariaDB, in a separate container) and an external scheduler, so that components are separated and all data (users, projects, application settings) lives in one database. Decision: the engine is chosen at installation (SQLite, MySQL, MariaDB, PostgreSQL), so IT can decide.

## 2. Current state (verified in code)

- Users, sessions, projects, settings, runs and log are already stored in SQLite (`watchdock/db.py`, schema versions 1-8). The data model does not change; the engine and the process layout do.
- One container, one Gunicorn worker (`gunicorn.conf.py`). The scheduler thread and the `watch_pipelines` thread run inside the web process (`watchdock/server.py` `start_background()`). This is why only one worker is allowed.
- All other modules use `db.*` functions; no private connection access outside `db.py` (grep).
- `db.py` is SQLite-specific: `?` placeholders, `AUTOINCREMENT`, `sqlite3.Row`, `ALTER TABLE ... DROP COLUMN`, WAL mode, TEXT primary keys, one shared connection behind a lock.

## 3. Target

- One setting selects the engine: `WATCHDOCK_DB_URL` (password via `_FILE` secret, like the other secrets).
  - `sqlite:////data/watchdock.db` (default, existing installs keep working)
  - `mysql://...`, `mariadb://...` (one driver)
  - `postgresql://...`
- Compose profiles: the `db` service only starts for the chosen engine (`--profile mariadb`, `--profile postgres`).
- A second container from the same image runs the scheduler and the pipeline watches (`python -m watchdock.worker`). The web container no longer starts these threads.

## 4. Decision: how to support several engines

- Option A (recommended): SQLAlchemy Core + Alembic. Handles dialect differences and migrations, drivers for all engines. Adds dependencies (the project is stdlib-only today: policy change).
- Option B: keep `db.py` hand-written with a small dialect layer. No framework, but upserts, `DROP COLUMN`, key types and migrations are maintained by hand for three backends.

Open: decide A or B before phase 1.

## 5. Phases (one PR per phase, each targeting `main`)

1. DB layer: engine selection, schema port, connection pool (no process-wide lock), one-time import from an existing SQLite file into any target engine (renamed to `.imported-<time>` afterwards, as `db.py` does today), compose profiles with healthchecks.
2. Worker container: `watchdock.worker` entrypoint, remove the threads from the web process, database-based request for "run now" (`/api/scheduler/run`).
3. Optional: more than one Gunicorn worker. Documentation (EN/DE, ops notes).

## 6. Validation matrix

- BELEGT: all DB access goes through `db.py` functions.
- BELEGT: scheduler is a standalone loop (`watchdock/scheduler.py` `scheduler()`), easy to move to its own process.
- OFFEN: `/api/scheduler/run` runs tasks in the web process; needs a trigger path to the worker.
- OFFEN: `watcher.py` and the threads in `gitlab.py` (`auto_play`, `scan_after_pipeline`) use in-memory state (`_scanned`, caches); decide which container owns them.
- OFFEN: `crypto.py` with a shared `WATCHDOCK_SECRET_KEY` in both containers.
- OFFEN: whether `db.py` uses SQLite-only SQL beyond what was reviewed (only the schema and function list were checked, not every query).
- OFFEN: tests against all engines (CI matrix with service containers). The repository has no automated tests today.

## 7. Assumptions to confirm

- "External scheduler" means an own worker container, not Celery or cron.
- MariaDB/PostgreSQL run as containers in our compose file (the engine URL also allows an external host).
- Install-time engine selection means `.env` plus compose profile, not an interactive installer.
