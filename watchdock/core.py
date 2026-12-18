"""Paths, settings, shared state and JSON storage."""
import datetime
import json
import os
import subprocess
import threading
from pathlib import Path


def env(name, default="", legacy=None):
    """Setting from the environment: NAME, else the file named by NAME_FILE (Docker/Compose secrets),
    else the old LAUNCHER_* name `legacy`, else `default`. Values are stripped."""
    for n in (name, legacy):
        if n and os.environ.get(n, "").strip():
            return os.environ[n].strip()
    path = os.environ.get(name + "_FILE", "").strip()
    if path:
        try:
            return Path(path).read_text(encoding="utf-8").strip()
        except OSError as e:
            raise RuntimeError(f"{name}_FILE: cannot read {path} ({e.strerror})") from None
    return default


def env_bool(name, default=False):
    v = env(name)
    return default if not v else v.lower() in ("1", "true", "yes", "on")


BASE = Path(__file__).resolve().parent.parent  # repo root (app.py)
DATA = Path(env("WATCHDOCK_DATA", str(BASE), "LAUNCHER_DATA"))  # config/state/token location (Docker: /data)
CONFIG = DATA / "config.json"                   # legacy: imported into watchdock.db on first start
STATE = DATA / "state.json"                     # legacy: imported into watchdock.db on first start
TOKEN_FILE = DATA / ".gitlab-token"              # legacy shared token: no longer read (logged if present)
TOKEN_FALLBACK = Path.home() / ".gitlab-token"     # legacy shared token: no longer read (logged if present)
SMTP_PASSWORD_FILE = DATA / ".smtp-password"        # stored by the app (chmod 600)
TEAMS_FILE = DATA / ".teams-webhook"                # Teams webhook URL, a secret (chmod 600)
T3M_DIR = DATA / "t3monitor"                        # t3monitor history per project
T3M_REPORTS = "internal,security,installed_extensions,system"   # system: PHP, database, OS, web server
T3M_KEEP = 300                                      # snapshots (= changes) kept per project
PACKAGIST = "https://repo.packagist.org/p2/"         # extension update check (public package metadata only)
PKG_TTL = 3600                                       # seconds a package's version list is cached
SEVERITY = {-2: "notice", -1: "info", 0: "ok", 1: "warning", 2: "error"}
HOST = env("WATCHDOCK_HOST", "127.0.0.1", "LAUNCHER_HOST")  # image default: 0.0.0.0 (container network)
# Defaults for settings that can also be changed in the UI: a value saved in the UI wins, else the env variable.
ENV_PORT = env("WATCHDOCK_PORT")                     # listen port (restart needed); default 8787
GITLAB_URL = env("WATCHDOCK_GITLAB_URL", "https://gitlab.com").rstrip("/")   # default GitLab for new projects and Profile tokens
DEFAULT_TASK = env("WATCHDOCK_DEFAULT_TASK")                 # TARGET_TASK_NAME pre-filled in the TYPO3 update form ("" = none)
DEFAULT_TYPO3_MAJOR = env("WATCHDOCK_DEFAULT_TYPO3_MAJOR", "13")
LOCAL_VENDORS = [v.strip() for v in env("WATCHDOCK_LOCAL_VENDORS").split(",") if v.strip()]   # own composer vendors
ENV_PUBLIC_URL = env("WATCHDOCK_PUBLIC_URL").rstrip("/")   # e.g. https://watchdock.example.com (links in mails/Teams)
ENV_PLUGINS = [n.strip() for n in env("WATCHDOCK_PLUGINS").split(",") if n.strip()]   # e.g. example
# extra Host header values (comma-separated); the host of WATCHDOCK_PUBLIC_URL is always accepted
ALLOWED_HOSTS = {h.strip() for h in env("WATCHDOCK_ALLOWED_HOSTS", "", "LAUNCHER_ALLOWED_HOSTS").split(",") if h.strip()}
if ENV_PUBLIC_URL:
    ALLOWED_HOSTS.add(ENV_PUBLIC_URL.split("://", 1)[-1].split("/", 1)[0])
# behind a reverse proxy: take scheme and client address from X-Forwarded-Proto / -For.
# Only safe while the app port is not reachable except through the proxy, and the proxy overwrites these headers.
BEHIND_PROXY = env_bool("WATCHDOCK_BEHIND_PROXY") or os.environ.get("LAUNCHER_BEHIND_PROXY") == "1"


TYPO3_API = "https://get.typo3.org/api/v1/major/{major}/release/latest"
TYPO3_RELEASES = "https://get.typo3.org/api/v1/major/{major}/release/"   # all releases of a major, newest first, with 'elts'
FINAL_STATUSES = ("success", "failed", "canceled", "skipped")
MAIL_WATCH_TIMEOUT = 24 * 3600   # stop waiting for a pipeline to finish after 24 h
MAIL_WATCH_POLL = 60

lock = threading.RLock()
stop_event = threading.Event()


# ---------------------------------------------------------------- storage
def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


def now():
    return datetime.datetime.now().isoformat(timespec="seconds")


def config():
    """Projects and settings (from watchdock.db; same shape as the former config.json)."""
    from .db import load_config             # late import: db imports core
    return load_config()


def save_config(cfg):
    from .db import save_config as _save
    _save(cfg)


def port():
    """Listen port: WATCHDOCK_PORT, else setting "port" (default 8787)."""
    return int(ENV_PORT or config().get("port", 8787))


def public_url():
    """Address for links in Teams/email messages: UI setting, else WATCHDOCK_PUBLIC_URL, else ""."""
    return (config().get("public_url") or "").strip() or ENV_PUBLIC_URL


def app_url(path=""):
    """Address of T3 Watchdock for links in Teams/email messages: public URL, else localhost."""
    base = public_url() or f"http://127.0.0.1:{port()}"
    return base.rstrip("/") + "/" + path.lstrip("/")


def log(msg):
    t = now()
    print(f"[{t}] {msg}", flush=True)
    from .db import log_add                 # late import: db imports core
    log_add(t, msg)


def notify(title, msg):
    """macOS notification; text passed as argv (no script injection)."""
    try:
        subprocess.run(
            ["osascript", "-e", "on run argv", "-e",
             "display notification (item 1 of argv) with title (item 2 of argv)",
             "-e", "end run", msg, title],
            check=False, timeout=10, capture_output=True)
    except Exception:
        pass


def write_secret(path, value):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        fh.write(value)
    os.chmod(path, 0o600)
