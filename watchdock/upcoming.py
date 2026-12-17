"""Security release notices of PHP, nginx, Apache httpd, MySQL and MariaDB.

Only PHP (news entry on php.net) and MySQL (Oracle Critical Patch Update calendar) announce security releases
in advance ('upcoming'). nginx, Apache httpd and MariaDB publish at release time ('released').
Every item: {id, source, product, kind, title, link, date, when, severity}."""
import datetime
import re
import urllib.request
import xml.etree.ElementTree as ET

from .security import _json
from .versions import apache_vulns

PHP_FEED = "https://www.php.net/feed.atom"           # Atom, newest first, about 1.5 MB
NGINX_FEED = "https://nginx.org/index.rss"
NGINX_ADVISORIES = "https://nginx.org/en/security_advisories.html"
APACHE_PAGE = "https://httpd.apache.org/security/vulnerabilities_24.html"
MARIADB_API = "https://downloads.mariadb.org/rest-api/mariadb/"
MARIADB_PAGE = "https://mariadb.org/mariadb/all-releases/"
ORACLE_ALERTS = "https://www.oracle.com/security-alerts/"
ATOM = "{http://www.w3.org/2005/Atom}"
PHP_READ = 600_000                                   # newest entries only; the cut feed is closed again in parse_php_atom
CPU_MONTHS = (1, 4, 7, 10)                           # Oracle CPU: third Tuesday of Jan, Apr, Jul, Oct
SOURCES = ("php", "nginx", "apache", "mysql", "mariadb")


def _get(url, limit):
    req = urllib.request.Request(url, headers={"User-Agent": "t3-watchdock"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read(limit)


def _xml(raw):
    if b"<!DOCTYPE" in raw or b"<!ENTITY" in raw:       # plain feeds need neither; no entity expansion
        raise RuntimeError("unexpected document type")
    return ET.fromstring(raw)


def _item(source, product, kind, id_, title, link, date="", when="", severity=""):
    return {"id": id_[:300], "source": source, "product": product, "kind": kind, "title": " ".join(title.split())[:300],
            "link": link[:500], "date": date, "when": when, "severity": severity}


def parse_php_atom(raw):
    """Advance notices of the php.net news feed (category 'security'), e.g. 'Upcoming Critical PHP Security Release'."""
    end = raw.rfind(b"</entry>")
    if end < 0:
        raise RuntimeError("no entries in the PHP feed")
    root = _xml(raw[:end + len(b"</entry>")] + b"</feed>")
    out = []
    for e in root.iter(ATOM + "entry"):
        if "security" not in [c.get("term") for c in e.findall(ATOM + "category")] \
                or not re.search(r"upcoming", e.findtext(ATOM + "title") or "", re.I):
            continue                                    # released versions are reported by the 'PHP & nginx releases' task
        link = next((x.get("href") for x in e.findall(ATOM + "link") if x.get("rel") == "alternate"), "")
        if not link.startswith("https://"):
            continue
        text = " ".join(" ".join(e.find(ATOM + "content").itertext()).split()) if e.find(ATOM + "content") is not None else ""
        when = re.search(r"scheduled for (.+?UTC)", text)
        sev = re.search(r"highest severity is (\w+)", text, re.I)
        out.append(_item("php", "PHP", "upcoming", (e.findtext(ATOM + "id") or link).strip(), e.findtext(ATOM + "title") or "",
                         link, (e.findtext(ATOM + "published") or "")[:10], when.group(1) if when else "",
                         sev.group(1).upper() if sev else ""))
    return out


def parse_nginx_rss(raw):
    """Releases with vulnerability fixes (CVE in the news text)."""
    out = []
    for it in _xml(raw).iter("item"):
        title = " ".join((it.findtext("title") or "").split())
        guid = (it.findtext("guid") or "").strip()
        if not title or not re.search(r"CVE-\d{4}-\d+|vulnerab", title, re.I):
            continue
        d = re.search(r"#(\d{4}-\d{2}-\d{2})$", guid)
        out.append(_item("nginx", "nginx", "released", guid or title, title, NGINX_ADVISORIES, d.group(1) if d else ""))
    return out


def apache_items(vulns):
    """One item per Apache 2.4 release that fixes CVEs; severity = worst Apache rating."""
    order = ["critical", "important", "moderate", "low"]
    by = {}
    for v in vulns:
        by.setdefault(v["fixed"], []).append(v)
    return [_item("apache", "Apache", "released", f"apache:{fixed}",
                  f"Apache httpd {fixed} fixes {len(vs)} CVE{'s' if len(vs) > 1 else ''}: "
                  + ", ".join(v["cve"] for v in vs[:6]) + (" …" if len(vs) > 6 else ""), APACHE_PAGE,
                  severity=min((v["rating"] for v in vs), key=lambda r: order.index(r) if r in order else 9).upper())
            for fixed, vs in by.items()]


def cpu_dates(year):
    """[(pre-release Thursday, CPU Tuesday)] of a year: third Tuesday of Jan/Apr/Jul/Oct, announcement 5 days before."""
    out = []
    for m in CPU_MONTHS:
        d = datetime.date(year, m, 1)
        d += datetime.timedelta(days=(1 - d.weekday()) % 7 + 14)
        out.append((d - datetime.timedelta(days=5), d))
    return out


def mysql_items(today):
    """Oracle CPU calendar (a rule published at oracle.com/security-alerts, no feed): the pre-release announcement
    is due from the Thursday before the CPU, the CPU itself on the Tuesday (due for 2 days)."""
    out = []
    for y in (today.year - 1, today.year, today.year + 1):
        for pre, cpu in cpu_dates(y):
            if pre <= today < cpu:
                out.append(_item("mysql", "MySQL", "upcoming", f"mysql:pre:{cpu}",
                                 f"Oracle Critical Patch Update: pre-release announcement due {pre}, CPU on {cpu}. "
                                 "MySQL Server is part of every CPU", ORACLE_ALERTS, str(pre), str(cpu)))
            elif cpu <= today <= cpu + datetime.timedelta(days=2):
                out.append(_item("mysql", "MySQL", "released", f"mysql:cpu:{cpu}",
                                 f"Oracle Critical Patch Update of {cpu} is out; check the MySQL Server section",
                                 ORACLE_ALERTS, str(cpu)))
    return out


def mariadb_items():
    """Newest release of every stable MariaDB branch. The API has no security flag: see the release notes."""
    out = []
    for b in _json(MARIADB_API)["major_releases"]:
        if b.get("release_status") != "Stable":
            continue
        rels = _json(f"{MARIADB_API}{b['release_id']}/")["releases"]
        rid, r = max(rels.items(), key=lambda kv: kv[1].get("date_of_release") or "")
        out.append(_item("mariadb", "MariaDB", "released", f"mariadb:{rid}",
                         f"MariaDB {rid} released (check the release notes for security fixes)", MARIADB_PAGE,
                         r.get("date_of_release") or ""))
    return out


def collect(today=None):
    """(items, errors): every source on its own, a failing source does not stop the others."""
    today = today or datetime.date.today()
    jobs = {"php": lambda: parse_php_atom(_get(PHP_FEED, PHP_READ)),
            "nginx": lambda: parse_nginx_rss(_get(NGINX_FEED, 500_000)),
            "apache": lambda: apache_items(apache_vulns()),
            "mysql": lambda: mysql_items(today),
            "mariadb": mariadb_items}
    items, errors = [], {}
    for name, fn in jobs.items():
        try:
            items += fn()
        except Exception as e:
            errors[name] = str(e)[:200]
    return items, errors
