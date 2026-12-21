"""E-mail and Microsoft Teams notifications."""
import html
import json
import re
import smtplib
import ssl
import urllib.error
import urllib.request
from email.message import EmailMessage

from . import crypto, db
from .core import TEAMS_FILE, config, env, env_bool, lock, log, save_config, write_secret


# ---------------------------------------------------------------- email
_SECURITY = ("starttls", "ssl", "none")


def _split_to(v):
    return [a for a in re.split(r"[,;\s]+", v or "") if a]


def _email_env():
    """WATCHDOCK_SMTP_* as plain values ("" / None = not set)."""
    return {"host": env("WATCHDOCK_SMTP_HOST"), "port": env("WATCHDOCK_SMTP_PORT"),
            "security": env("WATCHDOCK_SMTP_SECURITY").lower(), "user": env("WATCHDOCK_SMTP_USER"),
            "from": env("WATCHDOCK_SMTP_FROM"), "to": env("WATCHDOCK_SMTP_TO"),
            "enabled": env_bool("WATCHDOCK_SMTP_ENABLED", True)}


def _email_override():
    """Values saved in the UI (database). A missing key or an empty value means: use .env."""
    return config().get("email") or {}


def _stored_password():
    enc = db.kv_get("smtp_password")
    if not enc:
        return ""
    try:
        return crypto.decrypt(enc)
    except RuntimeError:
        raise RuntimeError("The stored SMTP password cannot be decrypted: the secret key has changed. "
                           "Save the password again.") from None


def smtp_password():
    return _stored_password() or env("WATCHDOCK_SMTP_PASSWORD")      # UI value wins over .env


def email_view():
    """Effective email settings plus where each value comes from: src[field] = "ui" | "env" | "default" | "unset";
    env[field] = the .env value (for the hint under each field)."""
    e, o = _email_env(), _email_override()
    src, val = {}, {}
    for k in ("host", "port", "security", "user", "from", "to"):
        ui = o.get(k)
        ui = ", ".join(ui) if k == "to" and isinstance(ui, list) else ui
        if ui not in (None, "", []):
            val[k], src[k] = ui, "ui"
        elif e[k]:
            val[k], src[k] = e[k], "env"
        else:
            val[k], src[k] = "", "unset"
    sec = str(val["security"] or "starttls").lower()
    if sec not in _SECURITY:
        sec = "starttls"
    if src["security"] == "unset":
        src["security"] = "default"
    try:
        port = int(val["port"] or (465 if sec == "ssl" else 587))
    except ValueError:
        port = 465 if sec == "ssl" else 587
    if src["port"] == "unset":
        src["port"] = "default"
    flag = bool(o["enabled"]) if "enabled" in o else e["enabled"]
    src["enabled"] = "ui" if "enabled" in o else "env"
    pw = "ui" if db.kv_get("smtp_password") else ("env" if env("WATCHDOCK_SMTP_PASSWORD") else "unset")
    return {"enabled": flag and bool(val["host"]), "flag": flag, "host": val["host"], "port": port, "security": sec,
            "user": val["user"], "from": val["from"], "to": _split_to(val["to"]), "src": src, "password": pw,
            "env": {"host": e["host"], "port": e["port"], "security": e["security"], "user": e["user"],
                    "from": e["from"], "to": e["to"], "enabled": e["enabled"]}}


def email_cfg():
    v = email_view()
    return {k: v[k] for k in ("enabled", "host", "port", "security", "user", "from", "to")}


def save_email(b):
    """Save the UI values. A field left empty is removed, so the .env value applies again."""
    sec = (b.get("security") or "").strip().lower()
    if sec and sec not in _SECURITY:
        raise RuntimeError("Security must be starttls, ssl or none")
    port = str(b.get("port") or "").strip()
    if port and not (port.isdigit() and 1 <= int(port) <= 65535):
        raise RuntimeError("Port must be a number between 1 and 65535")
    o = {"host": (b.get("host") or "").strip(), "port": int(port) if port else "", "security": sec,
         "user": (b.get("user") or "").strip(), "from": (b.get("from") or "").strip(),
         "to": ", ".join(_split_to(b.get("to")))}
    o = {k: v for k, v in o.items() if v != ""}
    if bool(b.get("enabled")) != _email_env()["enabled"]:       # same as .env: keep following .env
        o["enabled"] = bool(b.get("enabled"))
    with lock:
        cfg = config()
        old = cfg.get("email")
        cfg["email"] = o
        save_config(cfg)
        v = email_view()
        if v["flag"] and not (v["host"] and v["from"] and v["to"]):
            cfg["email"] = old or {}               # roll back
            save_config(cfg)
            raise RuntimeError("SMTP host, sender and at least one recipient are required (UI or .env)")
        pw = b.get("password")
        if b.get("clear_password"):
            db.kv_set("smtp_password", "")
        elif pw:                                   # empty field = keep stored password
            db.kv_set("smtp_password", crypto.encrypt(pw))
    log("Email settings saved")
    return email_cfg()


def send_mail(subject, text, cfg=None, html_body=None):
    e = cfg or email_cfg()
    if not (e["host"] and e["from"] and e["to"]):
        raise RuntimeError("Email not configured (SMTP host, sender, recipients)")
    msg = EmailMessage()
    msg["Subject"], msg["From"], msg["To"] = subject, e["from"], ", ".join(e["to"])
    msg.set_content(text)
    # HTML copy of the same text: mail clients and relays (e.g. Brevo) render plain text as HTML,
    # which collapses the column spacing and swallows anything that looks like a tag
    msg.add_alternative(html_body or '<pre style="font-family:Consolas,Menlo,monospace;font-size:13px;'
                        'white-space:pre-wrap">' + html.escape(text) + "</pre>", subtype="html")
    ctx = ssl.create_default_context()
    if e["security"] == "ssl":
        s = smtplib.SMTP_SSL(e["host"], e["port"], timeout=30, context=ctx)
    else:
        s = smtplib.SMTP(e["host"], e["port"], timeout=30)
    with s:
        if e["security"] == "starttls":
            s.starttls(context=ctx)
        if e["user"]:
            s.login(e["user"], smtp_password())
        s.send_message(msg)


# ---------------------------------------------------------------- Microsoft Teams
def teams_url():
    return TEAMS_FILE.read_text(encoding="utf-8").strip() if TEAMS_FILE.exists() else env("WATCHDOCK_TEAMS_WEBHOOK_URL")


def teams_cfg():
    t = config().get("teams")
    if t is None:                              # not saved in the UI yet: on if the env webhook is set
        return {"enabled": bool(env("WATCHDOCK_TEAMS_WEBHOOK_URL")) and env_bool("WATCHDOCK_TEAMS_ENABLED", True)}
    return {"enabled": bool(t.get("enabled"))}


def save_teams(b):
    url = (b.get("url") or "").strip()
    if b.get("clear_url"):
        TEAMS_FILE.unlink(missing_ok=True)
    elif url:                                  # empty field = keep stored URL
        if not url.startswith("https://") or any(c.isspace() for c in url):
            raise RuntimeError("Webhook URL must start with https:// and contain no spaces")
        write_secret(TEAMS_FILE, url)
    enabled = bool(b.get("enabled"))
    if enabled and not teams_url():
        raise RuntimeError("Webhook URL is required")
    with lock:
        cfg = config()
        cfg["teams"] = {"enabled": enabled}
        save_config(cfg)
    log("Teams settings saved")
    return teams_cfg()


def send_teams(title, intro, facts, link=None, link_title="Open pipeline", code=None, sections=None):
    """Post an Adaptive Card (format accepted by Teams Workflows and legacy incoming webhooks)."""
    url = teams_url()
    if not url:
        raise RuntimeError("No Teams webhook URL stored")
    card = {"type": "AdaptiveCard", "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
            "version": "1.4", "body": [
                {"type": "TextBlock", "text": title, "weight": "Bolder", "size": "Medium", "wrap": True},
                {"type": "TextBlock", "text": intro, "wrap": True}]}
    for sec in _sections(facts, sections):
        card["body"] += _teams_section(sec)
    if code:                                   # monospace block to copy (e.g. update commands)
        card["body"].append({"type": "TextBlock", "text": code, "fontType": "Monospace", "wrap": True,
                             "separator": True})
    if link:
        card["actions"] = [{"type": "Action.OpenUrl", "title": link_title, "url": link}]
    body = json.dumps({"type": "message", "attachments": [
        {"contentType": "application/vnd.microsoft.card.adaptive", "contentUrl": None, "content": card}]}).encode()
    req = urllib.request.Request(url, data=body, method="POST", headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            r.read()
            return r.status
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Teams HTTP {e.code}: {e.read().decode(errors='replace')[:300]}") from None
    except urllib.error.URLError as e:
        raise RuntimeError(f"Teams not reachable: {e.reason}") from None


# ---------------------------------------------------------------- message layout
# A section is {"title", "note", "cols", "rows"}. A cell is text, (text, tone) or a dict:
#   {"text", "sub": grey second line, "tone": "bad"|"warn"|"ok"|"muted", "tag": small label, "num": right-aligned,
#    "mono": monospace}. Plain facts [(label, value), ...] become one section without title and header.
# Optional "widths" (e.g. ["30%", "16%"]) keeps the first columns aligned across sections.
# stats = [(label, value, tone)] for the number row at the top of the email.
INK, MUTED, LINE, BG = "#101828", "#667085", "#eaecf0", "#f5f6f8"
FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
MONO = "SFMono-Regular,Consolas,Menlo,monospace"
TONES = {"bad": ("#d92d20", "#fef3f2", "Attention"), "warn": ("#b54708", "#fffaeb", "Warning"),
         "ok": ("#067647", "#ecfdf3", "Good"), "muted": ("#98a2b3", "#f2f4f7", "Default")}


def _sections(facts, sections):
    out = [{"rows": [list(f) for f in facts]}] if facts else []
    return out + [x for x in (sections or []) if x.get("rows")]


def _cell(c):
    if isinstance(c, dict):
        return dict(c, text=str(c.get("text", "")))
    if isinstance(c, tuple):
        return {"text": str(c[0]), "tone": c[1]}
    return {"text": str(c)}


ICON_GLYPH = {"bad": "!", "warn": "↑", "ok": "✓", "muted": "–"}   # severity icon per tone (cell key "icon")


def _plain(c):
    c = _cell(c)
    icon = f"[{ICON_GLYPH[c['icon']]}] " if c.get("icon") else ""
    return icon + " – ".join(x for x in (c["text"], c.get("tag", ""), c.get("sub", "")) if x)


def icon_html(tone):
    """Round coloured severity icon with a white glyph (email safe: no images, no SVG)."""
    return (f'<span style="display:inline-block;width:18px;height:18px;line-height:18px;border-radius:9px;'
            f'background:{TONES[tone][0]};color:#ffffff;font-family:{FONT};font-size:12px;font-weight:700;'
            f'text-align:center;vertical-align:middle;margin-right:6px">{ICON_GLYPH[tone]}</span>')


def _mail_text(intro, facts, sections, link, code, stats=None):
    """Plain text: one block per section, columns padded so they line up."""
    parts = [intro]
    if stats:
        parts.append("   ".join(f"{label}: {value}" for label, value, *_ in stats))
    for sec in _sections(facts, sections):
        rows = ([sec["cols"]] if sec.get("cols") else []) + [[_plain(c) for c in r] for r in sec["rows"]]
        widths = [max(len(r[i]) for r in rows if i < len(r)) for i in range(len(rows[0]))]
        block = [sec["title"], "-" * len(sec["title"])] if sec.get("title") else []
        if sec.get("note"):
            block.append(sec["note"])
        if sec.get("legend"):
            block.append("   ".join(f"[{ICON_GLYPH[t]}] {m}" for t, m in sec["legend"]))
        block += ["  ".join(v.ljust(w) for v, w in zip(r, widths)).rstrip() for r in rows]
        parts.append("\n".join(block))
    if link:
        parts.append(f"Link: {link}")
    if code:
        parts.append(code)
    return "\n\n".join(parts) + "\n"


def _html_cell(c, first_plain):
    """One <td>. Inline styles only: Outlook ignores <style> blocks."""
    e, c = html.escape, _cell(c)
    fg = TONES[c["tone"]][0] if c.get("tone") else INK
    st = f"padding:10px 12px 10px 0;border-top:1px solid {LINE};vertical-align:top;color:{fg};"
    if c.get("num"):
        st += "text-align:right;font-variant-numeric:tabular-nums;"
    if c.get("mono"):
        st += f"font-family:{MONO};font-size:12px;"
    if first_plain:
        st += f"color:{MUTED};width:30%;"
    body = e(c["text"]) or ("" if c.get("tag") else "&nbsp;")
    if c.get("icon"):
        body = icon_html(c["icon"]) + f'<span style="vertical-align:middle">{body}</span>'

    if c.get("tag"):
        tfg, tbg, _ = TONES[c.get("tag_tone", "warn")]
        body += (f'{" " if body else ""}<span style="display:inline-block;white-space:nowrap;margin-left:{6 if body else 0}px;padding:1px 6px;border-radius:4px;'
                 f'font-family:{FONT};font-size:11px;font-weight:600;color:{tfg};background:{tbg}">{e(c["tag"])}</span>')
    if c.get("sub"):
        body += f'<div style="margin-top:2px;font-size:12px;color:{MUTED}">{e(c["sub"])}</div>'
    return f'<td style="{st}">{body}</td>'


def _mail_html(title, intro, facts, sections, link, link_title, code, stats=None, headline=None):
    """Email layout: 800px card on a grey page, built from tables so Outlook renders it too."""
    e = html.escape
    out = [f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="{BG}" '
           f'style="background:{BG};font-family:{FONT};color:{INK}"><tr><td align="center" style="padding:24px 12px">'
           f'<table role="presentation" width="800" cellpadding="0" cellspacing="0" '
           f'style="width:100%;max-width:800px;background:#ffffff;border:1px solid {LINE};border-radius:8px">'
           f'<tr><td style="padding:28px 32px 8px">'
           f'<div style="font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:{MUTED}">'
           f'T3 Watchdock</div>'
           f'<div style="margin-top:6px;font-size:22px;line-height:28px;font-weight:600">{e(headline or title)}</div>'
           f'<div style="margin-top:6px;font-size:14px;line-height:20px;color:{MUTED}">{e(intro)}</div></td></tr>']
    if stats:
        tds = "".join(
            f'<td width="{100 // len(stats)}%" style="padding:14px 16px;border-left:{"0" if i == 0 else "1px"} solid {LINE}">'
            f'<div style="font-size:24px;line-height:28px;font-weight:600;'
            f'color:{TONES[tone][0] if tone else INK}">{e(str(value))}</div>'
            f'<div style="margin-top:2px;font-size:12px;color:{MUTED}">{e(label)}</div></td>'
            for i, (label, value, tone) in enumerate(stats))
        out.append(f'<tr><td style="padding:16px 32px 0"><table role="presentation" width="100%" cellpadding="0" '
                   f'cellspacing="0" style="border:1px solid {LINE};border-radius:8px"><tr>{tds}</tr></table></td></tr>')
    for sec in _sections(facts, sections):
        part = ['<tr><td style="padding:24px 32px 0">']
        if sec.get("title"):
            part.append(f'<div style="font-size:15px;font-weight:600">{e(sec["title"])}</div>')
        if sec.get("note"):
            part.append(f'<div style="margin-top:2px;font-size:13px;color:{MUTED}">{e(sec["note"])}</div>')
        if sec.get("legend"):                       # [(tone, meaning), ...] -> icons with their meaning
            part.append(f'<div style="margin-top:8px;font-size:12px;color:{MUTED}">' + "".join(
                f'<span style="display:inline-block;margin:0 16px 4px 0">{icon_html(t)}'
                f'<span style="vertical-align:middle">{e(m)}</span></span>' for t, m in sec["legend"]) + "</div>")
        part.append('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
                    'style="margin-top:8px;font-size:13px;line-height:18px;border-collapse:collapse">')
        if sec.get("cols"):
            nums = [_cell(c).get("num") for c in sec["rows"][0]]
            widths = list(sec.get("widths") or []) + [""] * len(sec["cols"])
            part.append("<tr>" + "".join(
                f'<th{f" width={chr(34)}{w}{chr(34)}" if w else ""} style="padding:0 12px 6px 0;font-size:11px;'
                f'font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:{MUTED};'
                f'text-align:{"right" if n else "left"}">{e(c)}</th>'
                for c, n, w in zip(sec["cols"], nums, widths)) + "</tr>")
        for r in sec["rows"]:
            part.append("<tr>" + "".join(_html_cell(c, not sec.get("cols") and i == 0)
                                         for i, c in enumerate(r)) + "</tr>")
        part.append("</table></td></tr>")
        out.append("".join(part))
    if code:
        out.append(f'<tr><td style="padding:24px 32px 0"><pre style="margin:0;padding:12px;background:{BG};'
                   f'border-radius:6px;font-family:{MONO};font-size:12px;white-space:pre-wrap">{e(code)}</pre></td></tr>')
    if link:
        out.append(f'<tr><td style="padding:28px 32px 0"><a href="{e(link)}" style="display:inline-block;'
                   f'padding:10px 16px;background:{INK};color:#ffffff;border-radius:6px;font-size:14px;'
                   f'font-weight:600;text-decoration:none">{e(link_title)}</a></td></tr>')
    out.append(f'<tr><td style="padding:28px 32px 24px;font-size:12px;color:{MUTED}">'
               f'Sent automatically by T3 Watchdock.</td></tr></table></td></tr></table>')
    return "".join(out)


def _teams_section(sec):
    """Adaptive Card 1.4 has no table: one ColumnSet per row (header row bold)."""
    body = []
    if sec.get("title"):
        body.append({"type": "TextBlock", "text": sec["title"], "weight": "Bolder", "wrap": True,
                     "separator": True, "spacing": "Medium"})
    if sec.get("note"):
        body.append({"type": "TextBlock", "text": sec["note"], "isSubtle": True, "wrap": True, "spacing": "None"})
    if not sec.get("cols"):                    # label/value pairs
        return body + [{"type": "FactSet", "facts": [{"title": _plain(r[0]), "value": " · ".join(
            _plain(c) for c in r[1:])} for r in sec["rows"]]}]

    def row(cells, head=False):
        cols = []
        for c in cells:
            c = _cell(c)
            items = [{"type": "TextBlock", "text": (c["text"] + (f" ({c['tag']})" if c.get("tag") else "") if c["text"] else c.get("tag")) or " ",
                      "wrap": True, "size": "Small"}]
            if head:
                items[0].update(weight="Bolder", isSubtle=True)
            if c.get("tone"):
                items[0]["color"] = TONES[c["tone"]][2]
            if c.get("num"):
                items[0]["horizontalAlignment"] = "Right"
            if c.get("sub"):
                items.append({"type": "TextBlock", "text": c["sub"], "wrap": True, "size": "Small",
                              "isSubtle": True, "spacing": "None"})
            cols.append({"type": "Column", "width": "stretch", "items": items})
        return {"type": "ColumnSet", "columns": cols, "spacing": "Small"}
    nums = [_cell(c).get("num") for c in sec["rows"][0]]
    return body + [row([{"text": c, "num": n} for c, n in zip(sec["cols"], nums)], True)] + [row(r) for r in sec["rows"]]


def notify_event(title, intro, facts, link=None, link_title="Open pipeline", code=None, sections=None,
                 stats=None, headline=None):
    """Send to every enabled channel (Teams, email); errors only go to the log."""
    if teams_cfg()["enabled"]:
        try:
            send_teams(title, intro, facts, link, link_title, code, sections)
            log(f"Teams message sent: {title}")
        except Exception as e:
            log(f"Teams message failed ({title}): {e}")
    if email_cfg()["enabled"]:
        try:
            send_mail("[T3 Watchdock] " + title, _mail_text(intro, facts, sections, link, code, stats),
                      html_body=_mail_html(title, intro, facts, sections, link, link_title, code, stats, headline))
            log(f"Email sent: {title}")
        except Exception as e:
            log(f"Email failed ({title}): {e}")
