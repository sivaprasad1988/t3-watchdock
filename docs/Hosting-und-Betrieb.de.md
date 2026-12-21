# T3 Watchdock: Hosting- und Betriebshandbuch
Zweck: T3 Watchdock auf einem gemeinsamen Server betreiben, absichern, sichern und aktualisieren.

Kennzeichnung der Aussagen in diesem Dokument:

- **GEPRÜFT**: am 18.12.2026 an der laufenden Instanz oder im Quellcode nachgewiesen.
- **ANNAHME**: nicht nachgewiesen, bitte vor dem Produktivbetrieb bestätigen oder testen.

## 1. Überblick

T3 Watchdock ist eine selbst gehostete Web-Anwendung für das TYPO3-Team. Sie

- startet GitLab-Pipelines (Staging, Produktion) und überwacht sie,
- erkennt neue TYPO3-Releases und stößt die Update-Pipelines an,
- liest über die TYPO3-Erweiterung *t3monitor* Version, Erweiterungen und Statusmeldungen der Kundenseiten (Produktion und Staging),
- prüft PHP, nginx, Apache, MySQL, MariaDB und Sicherheitshinweise gegen die aktuellen Releases,
- meldet Ergebnisse per E-Mail und/oder Microsoft Teams.

Die Anwendung fragt alle Gegenstellen selbst ab (GitLab, t3monitor-Seiten, Release-Quellen). Sie braucht **keine eingehenden Verbindungen** von diesen Systemen (**GEPRÜFT**: Quellcode und README beschreiben nur Abfragen und Polling, keinen Webhook-Empfänger).

## 2. Architektur

Datenfluss von oben nach unten:

1. **Browser der Mitarbeitenden**: HTTPS auf Port 443 zu Ihrem Reverse-Proxy (nginx-Beispiel: `docs/examples/nginx/watchdock.conf`; Traefik-Zusatz für lokale Tests: `docs/examples/traefik-local/`).
2. **Reverse-Proxy**: TLS, Sicherheits-Header, leitet an `127.0.0.1:8787` weiter.
3. **Container `watchdock`** (Flask + Gunicorn, reines HTTP auf Port 8787): 1 Worker mit 16 Threads, der Scheduler läuft als Thread im Worker.
4. **Docker-Volume `watchdock-data`**, eingebunden als `/data`: `watchdock.db` (SQLite), `t3monitor/` und die Secret-Dateien.

Die mitgelieferte `compose.yaml` startet nur den Anwendungs-Container und veröffentlicht Port 8787 auf `127.0.0.1` (Variable `WATCHDOCK_BIND`). TLS gehört nicht dazu. **GEPRÜFT** (compose.yaml, Dockerfile, gunicorn.conf.py, `docker inspect`):

| Komponente | Details |
|---|---|
| `watchdock` (Compose-Dienst) | Anwendung, Image `python:3.13-slim`, Start mit `python app.py`, läuft als unprivilegierter Benutzer `watchdock` (uid 10001). Veröffentlicht als `${WATCHDOCK_BIND:-127.0.0.1}:${WATCHDOCK_PORT:-8787}` |
| Reverse-Proxy | nicht im Standard enthalten, eigener (nginx-Beispiel vorhanden). Optionaler Zusatz `docs/examples/traefik-local/compose.yaml`: Container `t3-watchdock-proxy` (Traefik v3.7.13), Routen in `docs/examples/traefik-local/dynamic/dynamic.yml` |
| Datenhaltung | SQLite-Datei `watchdock.db` plus Dateien im Volume `watchdock-data` (voller Name `<Projektordner>_watchdock-data`, hier `t3-watchdock_watchdock-data`), eingebunden als `/data` |
| Konfiguration | nur über Umgebungsvariablen aus der Datei `.env` (Vorlage: `.env.example`) plus die Einstellungen in der Weboberfläche |
| Neustart | `restart: unless-stopped` (**GEPRÜFT** mit `docker inspect`) |
| Zeitzone | `TZ=Europe/Berlin` im Image. Alle Uhrzeiten im Scheduler gelten in dieser Zeitzone |

**Wichtige Einschränkung: genau ein Worker.** Scheduler und Pipeline-Überwachung laufen als Threads im Gunicorn-Worker. Ein zweiter Worker oder eine zweite Instanz würde jede Benachrichtigung und jeden Pipeline-Start doppelt auslösen. `workers = 1` in `gunicorn.conf.py` nicht ändern, den Dienst nicht skalieren oder redundant (aktiv/aktiv) betreiben.

## 3. Voraussetzungen

### 3.1 Server

- Linux-Server oder VM mit **Docker Engine** und **Docker Compose v2** (Befehl `docker compose`), dazu `git`. **ANNAHME**: Die Anwendung wurde bisher nur auf macOS mit Docker Desktop betrieben, nicht auf einem Linux-Server.
- Beobachteter Ressourcenbedarf der Bestandsinstanz (Docker Desktop, Ruhezustand, 17.12.2026): Anwendung 0,03 % CPU und 122 MiB RAM, Traefik-Zusatz 0 % CPU und 186 MiB RAM. Datenbank 640 KB, `t3monitor/` 9,5 MB. **ANNAHME**: Für den Server genügen wenige CPU-Kerne und ca. 1 GB RAM. Eine Dimensionierung wurde nicht gemessen.
- Datenträger: Der Datenordner wächst langsam (Historie der Prüfungen, Log begrenzt auf die letzten 10 000 Einträge, je Projekt die letzten 300 Änderungen). Plattenplatz für Sicherungen separat einplanen.
- Docker so einrichten, dass der Dienst beim Systemstart startet (unter Linux üblicherweise `systemctl enable docker`). **ANNAHME**: Standardverhalten von Docker, auf dem Zielsystem nicht getestet.

### 3.2 DNS und Zertifikat

- Ein DNS-Name für den Dienst, z. B. `watchdock.<ihre-domain>`.
- Ein TLS-Zertifikat samt privatem Schlüssel für diesen Namen (Firmen-CA oder öffentliche CA), als PEM-Dateien.

### 3.3 Netzwerk

**Eingehend** (Clients im internen Netz zum Server):

- TCP 443 (HTTPS), TCP 80 (nur Umleitung auf HTTPS), beide am Reverse-Proxy.
- Port 8787 (HTTP ohne TLS) ist standardmäßig **nur** an `127.0.0.1` gebunden (`WATCHDOCK_BIND`) und darf nicht nach außen veröffentlicht werden.

**Ausgehend** (Server zu Internet bzw. Zielsystemen), alle über HTTPS 443, soweit nicht anders angegeben. **GEPRÜFT** im Quellcode (`watchdock/*.py`):

| Ziel | Zweck |
|---|---|
| GitLab-Instanz(en) der Projekte, Standard `gitlab.com` (`WATCHDOCK_GITLAB_URL`) | Pipelines, Jobs, Projektsuche, Profilbild |
| Kundenseiten mit t3monitor (je Projekt Produktion/Staging) | Abruf von Version, Erweiterungen, Status |
| `get.typo3.org` | neue TYPO3-Releases |
| `news.typo3.com` | TYPO3-Sicherheitsmeldungen |
| `extensions.typo3.org`, `repo.packagist.org`, `packagist.org` | Erweiterungs-Updates, Sicherheitshinweise (es werden nur öffentliche Paketnamen gesendet) |
| `api.github.com`, `raw.githubusercontent.com`, `gitlab.com` | Changelogs öffentlicher Erweiterungen |
| `www.php.net`, `endoflife.date` | PHP-Releases, Support-Zeiträume, Vorab-Hinweise auf Sicherheitsreleases |
| `nginx.org`, `httpd.apache.org`, `downloads.mariadb.org` | nginx-, Apache-, MariaDB-Releases und Sicherheitsmeldungen |
| SMTP-Server (Host und Port frei konfigurierbar) | E-Mail-Versand |
| Host der Teams-Webhook-URL | Teams-Nachrichten |

Auf `www.oracle.com`, `mariadb.org` und `www.cve.org` wird nur verlinkt (Links in Nachrichten), die Anwendung ruft sie nicht ab. Falls eine Firewall oder ein Proxy ausgehenden Verkehr einschränkt, genügt diese Liste. **ANNAHME**: Die Anwendung nutzt Pythons `urllib` ohne eigene Proxy-Einstellung. `compose.yaml` setzt keine Proxy-Variablen. Ob ein Firmen-Proxy über die Umgebungsvariablen `HTTPS_PROXY`/`NO_PROXY` im Container funktioniert, wurde nicht getestet. Bevorzugt direkte Freigaben nach der Liste einrichten.

## 4. Installation

Alle Befehle im Projektordner (Beispiel `/opt/t3-watchdock`), als Benutzer mit Docker-Rechten.

### 4.1 Code holen

```bash
git clone <repository-url> /opt/t3-watchdock
cd /opt/t3-watchdock
```

### 4.2 `.env` und Schlüssel für die GitLab-Tokens erzeugen (einmalig)

Die persönlichen GitLab-Tokens liegen verschlüsselt in der Datenbank. Der Schlüssel liegt nicht im Daten-Volume, sondern kommt aus der Variable `WATCHDOCK_SECRET_KEY`. Ohne ihn startet der Container nicht (**GEPRÜFT**: `WATCHDOCK_REQUIRE_SECRET_KEY=1` im Dockerfile, `watchdock/crypto.py`).

```bash
cp .env.example .env
chmod 600 .env
docker compose build
docker run --rm t3-watchdock python app.py gen-secret-key      # gibt einen Schlüssel aus
```

`.env` bearbeiten und mindestens setzen:

- `WATCHDOCK_SECRET_KEY`: der oben ausgegebene Schlüssel.
- `WATCHDOCK_ADMIN_USER` und `WATCHDOCK_ADMIN_PASSWORD`: erstes Konto, Passwort mindestens 12 Zeichen (siehe 4.6).
- `WATCHDOCK_PUBLIC_URL`: die öffentliche Adresse, z. B. `https://watchdock.<ihre-domain>`.
- `WATCHDOCK_BEHIND_PROXY=1`: nur wenn ein Reverse-Proxy davorsteht (siehe 4.3).

Der Schlüssel muss getrennt von der Datenbank gesichert werden (siehe Abschnitt 9). Geht er verloren oder wird er geändert, sind die gespeicherten Tokens unbrauchbar und jede Person muss ihr Token im Profil neu speichern. `.env` enthält Schlüssel und Passwörter: Zugriff beschränken, nie einchecken (steht in `.gitignore`).

### 4.3 Hostname, TLS und Reverse-Proxy

Die Standardinstallation spricht reines HTTP auf `127.0.0.1:8787`. Für Zugriff aus dem Netz einen Reverse-Proxy davorsetzen. **ANNAHME**: Die folgenden Schritte sind aus Konfiguration und Beispielen abgeleitet, aber nicht auf einem Server getestet.

**Variante A, eigener nginx (empfohlen):**

1. `docs/examples/nginx/watchdock.conf` auf den nginx-Server kopieren, `watchdock.example.com` und die Zertifikatspfade ersetzen.
2. In `.env` `WATCHDOCK_PUBLIC_URL=https://<ihr-dns-name>` und `WATCHDOCK_BEHIND_PROXY=1` setzen. Der Host der öffentlichen URL wird automatisch als Host-Header akzeptiert; weitere Namen gehören in `WATCHDOCK_ALLOWED_HOSTS`. Ohne passenden Host lehnt die Anwendung die Anfrage ab (**GEPRÜFT** am 18.12.2026: eine Anfrage mit fremdem `Host`-Header liefert HTTP 403 von der Anwendung, `watchdock/server.py`; hinter dem Traefik-Zusatz liefert stattdessen Traefik 404, wenn keine `Host(...)`-Regel passt).
3. Der Proxy muss `X-Forwarded-Proto` und `X-Forwarded-For` überschreiben (das Beispiel tut es) und der einzige Weg zu Port 8787 sein. `WATCHDOCK_BEHIND_PROXY=1` nie ohne Proxy setzen.
4. Läuft nginx auf einem anderen Rechner, `WATCHDOCK_BIND` auf eine nur von dort erreichbare Adresse setzen und per Firewall einschränken.

**Variante B, Traefik-Zusatz aus dem Repository** (gedacht für lokale Tests mit einem Namen wie `watchdock.local`):

1. In `.env`: `COMPOSE_FILE=compose.yaml:docs/examples/traefik-local/compose.yaml`, `WATCHDOCK_PUBLIC_URL=https://<name>`, `WATCHDOCK_BEHIND_PROXY=1`.
2. `docs/examples/traefik-local/dynamic/` in einen eigenen Ordner kopieren, in den `Host(...)`-Regeln und den Zertifikat-Dateinamen `watchdock.local` ersetzen, `WATCHDOCK_TRAEFIK_DYNAMIC=<dieser Ordner>` in `.env` setzen.
3. Zertifikat und Schlüssel in `certs/` legen (Ordner ist von Git ausgeschlossen), `chmod 600` auf den Schlüssel.
4. Der Zusatz veröffentlicht `127.0.0.1:80`, `127.0.0.1:443` und `127.0.0.1:8787`. Für Zugriff aus dem Netz die `ports`-Einträge in `docs/examples/traefik-local/compose.yaml` ändern (`127.0.0.1:8787:8787` beibehalten).

Let's Encrypt/ACME ist in keiner der Varianten eingerichtet und wurde nicht getestet.

### 4.4 Optional: vorhandene Konfiguration übernehmen

Eine vorhandene `config.json` (und `state.json`) im Datenordner wird beim ersten Start einmalig in die Datenbank importiert und in `config.json.imported-<Zeit>` umbenannt. Alternativ Projekte in der Oberfläche anlegen oder über *Settings → Export / Import* von einer anderen Instanz übernehmen. Die Exportdatei enthält t3monitor-Schlüssel und Basic-Auth-Passwörter im Klartext und ist wie ein Passwort zu behandeln.

### 4.5 Starten

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f        # erwartet: keine Zeile "Initial user not created"
```

Erwartet: Container `watchdock` mit Status *Up (healthy)* (das Image hat einen Docker-Health-Check, siehe 7.5). Mit dem Traefik-Zusatz zusätzlich `t3-watchdock-proxy`.

### 4.6 Erstes Benutzerkonto anlegen

Ohne Konto kann sich niemand anmelden. Zwei Wege, beide nicht im Browser:

- Beim Start: `WATCHDOCK_ADMIN_USER` und `WATCHDOCK_ADMIN_PASSWORD` in `.env`. Das Konto wird nur angelegt, wenn der Benutzer nicht existiert; bestehende Konten werden nie geändert. Ein Passwort unter 12 Zeichen wird abgelehnt: die App startet, schreibt `Initial user not created` ins Log, und es gibt kein Konto.
- Auf der Kommandozeile:

```bash
docker compose exec watchdock bin/t3-watchdock add-user NAME
```

Der Befehl fragt zweimal nach dem Passwort. Namen: 1 bis 64 Zeichen (Buchstaben, Ziffern, `. _ @ -`), Passwort mindestens 12 Zeichen. Nach der ersten Anmeldung `WATCHDOCK_ADMIN_PASSWORD` aus `.env` entfernen (**ANNAHME**: empfohlene Praxis; der Wert wird nur beim Start verwendet).

### 4.7 Funktionstest nach der Installation

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8787/login          # erwartet 200
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8787/api/state       # erwartet 401 (nicht angemeldet)
curl -sk -o /dev/null -w "%{http_code}\n" https://<ihr-dns-name>/login         # erwartet 200
```

**GEPRÜFT** am 18.12.2026 an der vorhandenen Instanz: `/login` liefert 200, `/api/state` ohne Anmeldung liefert 401. Danach im Browser anmelden, im Profil das eigene GitLab-Token (Scope `api`) speichern und Projekte anlegen.

## 5. Benutzer und Sicherheit

### 5.1 Benutzerverwaltung (nur Kommandozeile)

```bash
docker compose exec watchdock bin/t3-watchdock list-users       # Namen, Erstelldatum, GitLab-Token vorhanden, gesperrt
docker compose exec watchdock bin/t3-watchdock set-password NAME # neues Passwort, meldet Person überall ab
docker compose exec watchdock bin/t3-watchdock unlock-user NAME  # Sperre aufheben
docker compose exec watchdock bin/t3-watchdock remove-user NAME  # Konto und Sitzungen löschen
```

### 5.2 Anmelde-Regeln (**GEPRÜFT** im README und Quellcode)

- Jede Seite und jeder API-Aufruf verlangt eine angemeldete Sitzung, sonst Weiterleitung auf `/login` bzw. HTTP 401.
- Sitzungsdauer 12 Stunden ab Anmeldung, keine Verlängerung bei Aktivität.
- **3 fehlgeschlagene Anmeldungen in Folge sperren das Konto**, auch das richtige Passwort wird dann abgelehnt. Entsperren nur per `unlock-user` oder `set-password` auf der Kommandozeile.
- Zusätzlich: 5 Fehlversuche pro Client-Adresse in 15 Minuten blockieren diese Adresse. Hinter dem Proxy kommen alle Anfragen von der Proxy-Adresse. Das Limit gilt dann für alle Nutzer gemeinsam (Zähler im Speicher, nach Neustart zurückgesetzt).
- Passwörter: `scrypt` mit zufälligem Salz je Benutzer. Sitzungs-Cookie: zufälliges Token, `HttpOnly`, `SameSite=Strict`, `Secure` bei HTTPS; in der Datenbank nur der SHA-256-Hash.
- Es gibt **keine Rollen**: alle angemeldeten Personen haben dieselben Rechte in der Anwendung (**GEPRÜFT**: kein Rollenmodell im README, Schema Version 7 entfernte das Admin-Flag).

### 5.3 GitLab-Tokens

- Jede Person speichert ihr eigenes Token im Profil. Aktionen im Browser laufen mit diesem Token, GitLab zeigt daher, wer was gestartet hat.
- Automatische TYPO3-Updates laufen mit dem Token der **verantwortlichen Person** des Projekts (Projekt bearbeiten → Basics). Ohne Person oder ohne Token wird die Pipeline nicht gestartet; der Grund wird protokolliert und per Teams/E-Mail gemeldet.
- Tokens liegen verschlüsselt (Fernet) in `watchdock.db`, werden nur serverseitig gelesen und nie an den Browser gesendet oder exportiert.
- Empfehlung: Token mit Ablaufdatum anlegen und regelmäßig erneuern (Vorschlag aus `docs/plan-db-login-token.md`).

### 5.4 Weitere Schutzmaßnahmen (**GEPRÜFT**)

- Host-Header-Prüfung (Schutz gegen DNS-Rebinding), Origin-Prüfung und `application/json`-Pflicht bei POST.
- Anfragegröße max. 10 MB in der Anwendung (danach 413).
- Reverse-Proxy (nginx-Beispiel und Traefik-Zusatz): Anfragegröße max. 10 MB, Header `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`. Der Traefik-Zusatz hat zusätzlich ein Rate-Limit (HTTP 429); das nginx-Beispiel hat keines: bei Bedarf ergänzen (**ANNAHME**: nicht Teil des Beispiels).
- Der Container läuft als unprivilegierter Benutzer `watchdock` (uid 10001, **GEPRÜFT** mit `id`).
- Geheimnisse außerhalb der Datenbank (Teams-Webhook `.teams-webhook`, t3monitor-Schlüssel `*.t3monitor-key` und weitere) liegen mit Dateirechten `600` im Datenordner und werden nie an den Browser gesendet.
- Wer die Webhook-URL von Teams kennt, kann in den Kanal posten: wie ein Passwort behandeln.

## 6. Konfiguration

### 6.1 In der Oberfläche (Menü *Settings*)

- **Address → Public URL**: die Adresse, unter der Nutzer die Anwendung erreichen, z. B. `https://watchdock.<ihre-domain>`. Wird für die Links in Teams- und E-Mail-Nachrichten benutzt. Alternativ `WATCHDOCK_PUBLIC_URL` in `.env` setzen. Ist sie leer, zeigen die Links auf `http://127.0.0.1:8787`. Im Serverbetrieb ist sie Pflicht.
- **E-Mail**: Host, Port, Sicherheit (`starttls`/`ssl`/`none`), Zugangsdaten, Absender, Empfänger, Ein/Aus. Vorgabe über `WATCHDOCK_SMTP_*` in `.env`; ein in der Oberfläche gespeicherter Wert gewinnt je Feld. Ein leeres Feld nutzt wieder den `.env`-Wert; unter jedem Feld steht, woher der Wert kommt. Das Passwort aus der Oberfläche liegt verschlüsselt in der Datenbank. Testversand speichert zuerst.
- **Microsoft Teams**: Webhook-URL eines Workflows ("Send webhook alerts to a channel"), Testnachricht. Eine Annahme durch Teams (HTTP 202) heißt nicht, dass die Nachricht erscheint: dann den Ablauf in Teams unter *Workflows → Ausführungsverlauf* prüfen.
- Zeitplan je Aufgabe: Menü *Scheduler*.

In der Oberfläche gespeicherte Einstellungen haben Vorrang vor den Variablen aus `.env`; das gilt je Feld auch für E-Mail (`WATCHDOCK_SMTP_*`). Teams lässt sich auch über `WATCHDOCK_TEAMS_*` vorgeben (volle Liste: `.env.example`).

### 6.2 Auf der Kommandozeile

```bash
docker compose exec watchdock python app.py config get            # alle Einstellungen
docker compose exec watchdock python app.py config get port
docker compose exec watchdock python app.py config set KEY 'JSON'
docker compose exec watchdock python app.py config unset KEY
```

Wichtige Schlüssel: `port` (Standard 8787, muss zum veröffentlichten Port 8787 passen, sonst lehnt die Host-Prüfung Anfragen ab), `public_url`, `scheduler.<aufgabe>`, `teams.enabled`, `plugins`, `t3monitor_local_vendors` (Standard leer, oder `WATCHDOCK_LOCAL_VENDORS`).

### 6.3 Umgebungsvariablen (`.env`)

Vollständige Liste mit Kommentaren: `.env.example` und README-Abschnitt "Deploy with Docker". Die wichtigsten:

| Variable | Bedeutung |
|---|---|
| `WATCHDOCK_SECRET_KEY` | **Pflicht**: Schlüssel für die gespeicherten GitLab-Tokens. Alternativ `WATCHDOCK_SECRET_KEY_FILE` (Pfad einer Datei mit dem Schlüssel). Unverändert lassen |
| `WATCHDOCK_ADMIN_USER`, `WATCHDOCK_ADMIN_PASSWORD` | erstes Konto beim Start (Passwort 12+ Zeichen) |
| `WATCHDOCK_PUBLIC_URL` | öffentliche Adresse; ihr Host wird als Host-Header akzeptiert |
| `WATCHDOCK_ALLOWED_HOSTS` | zusätzlich akzeptierte Hostnamen (kommagetrennt) |
| `WATCHDOCK_BEHIND_PROXY` | `1`: Schema und Client-Adresse aus `X-Forwarded-Proto` / `X-Forwarded-For` übernehmen. Nie setzen, wenn der App-Port ohne Proxy erreichbar ist |
| `WATCHDOCK_PORT`, `WATCHDOCK_BIND` | Listen-Port im Container und Host-Adresse des veröffentlichten Ports (Standard `127.0.0.1`) |
| `WATCHDOCK_GITLAB_URL` | Standard-GitLab-URL (Standard `https://gitlab.com`) |
| `WATCHDOCK_THREADS` | Threads des Workers (Standard 16) |
| `TZ` | Zeitzone, Standard `Europe/Berlin` |
| `COMPOSE_FILE`, `WATCHDOCK_TRAEFIK_DYNAMIC` | nur für den Traefik-Zusatz (siehe 4.3) |

Die alten Namen `LAUNCHER_*` werden weiter als Ersatz gelesen (**GEPRÜFT**: `watchdock/core.py`); für neue Installationen `WATCHDOCK_*` verwenden.

## 7. Betrieb

### 7.1 Tägliche Befehle (im Projektordner)

| Aufgabe | Befehl |
|---|---|
| Status | `docker compose ps` (Status *Up (healthy)*) |
| Logs ansehen | `docker compose logs -f` (nur Fehler, Meldungen der Anwendung und Warnungen; Zugriffe werden nicht protokolliert) |
| Neustart | `docker compose restart` |
| Stoppen / Starten | `docker compose down` / `docker compose up -d` |
| Update nach Code-Änderung | `docker compose up -d --build` (Änderungen an `.env` brauchen `docker compose up -d`) |

Ereignisse der Anwendung (Anmeldungen, Abmeldungen, Sperren, Läufe, Fehler) stehen zusätzlich im Menü *Activity* (Datenbank, die letzten 10 000 Einträge).

### 7.2 Automatische Aufgaben (Menü *Scheduler*)

Aufgaben laufen nur, solange der Container läuft (Prüfung alle 30 Sekunden). Ein verpasster Lauf startet direkt nach dem nächsten Start. **GEPRÜFT** (README, `scheduler.py`):

| Aufgabe | Standard bis zur Speicherung eines Zeitplans |
|---|---|
| TYPO3 release check | alle 6 h |
| TYPO3 health check (t3monitor) | alle 6 h |
| Daily version report (E-Mail) | täglich 07:30 |
| PHP, nginx & security advisories | täglich 07:00 |
| PHP & nginx releases | alle 3 h |
| TYPO3 security announcements | alle 3 h |
| Upcoming security releases (PHP, MySQL, nginx, Apache, MariaDB) | alle 1 h |

Hinweis: Nach einem Neustart oder Rebuild laufen fällige Aufgaben sofort an. Pro Aufgabe lassen sich Zeitplan und Ein/Aus im Menü *Scheduler* ändern, dort auch **Run now**.

### 7.3 Aufgabe "Upcoming security releases"

- **PHP**: Vorab-Hinweis aus dem News-Feed von php.net (Eintrag "Upcoming … Security Release"). **MySQL**: Terminregel der Oracle Critical Patch Updates (dritter Dienstag im Januar, April, Juli, Oktober, Ankündigung am Donnerstag davor), berechnet, kein Feed.
- **nginx, Apache httpd, MariaDB** veröffentlichen keinen Vorab-Hinweis (**GEPRÜFT** bei der Quellenprüfung am 17.12.2026), sie werden gemeldet, sobald das Release erschienen ist.
- Pro Quelle gilt beim ersten Lauf eine Ausgangsbasis: nur Meldungen der letzten 3 Tage werden gesendet. Danach eine Nachricht je Lauf für neue Einträge, mit den betroffenen Seiten und Versionen.
- Die Nachricht enthält bei Stufe CRITICAL "CRITICAL" im Betreff und in der Überschrift.

### 7.4 Update der Anwendung und Rollback

```bash
cd /opt/t3-watchdock
# 1. Sicherung (Abschnitt 9) vor jedem Update
git pull
docker compose up -d --build
docker compose logs --since 2m | grep -iE "error|traceback"
```

- Das Datenbankschema wird beim Start automatisch migriert (**GEPRÜFT** im README: neue Tabellen entstehen beim Start). Aktuelle Schema-Version der Bestandsinstanz: 8.
- **ANNAHME**: Migrationen sind nur vorwärts gerichtet. Für einen Rollback auf eine ältere Programmversion daher die Sicherung der Datenbank zurückspielen (Abschnitt 9.3), nicht nur den Code zurücksetzen.
- Bestehende Instanzen: nach dem Update prüfen, ob alle Nutzer weiterhin ein Konto haben und ihr GitLab-Token gespeichert ist.

### 7.5 Überwachung des Dienstes

Das Image enthält einen Docker-`HEALTHCHECK` (Anfrage an `/login` alle 30 s, **GEPRÜFT** im Dockerfile; die Instanz zeigt *healthy*). Empfohlen für die Überwachung:

- Container-Status (`docker compose ps`, *Up (healthy)*).
- HTTP-Check auf `https://<ihr-dns-name>/login` mit Erwartung 200.
- Menü *Scheduler*: Spalte "letzter Lauf" und Ergebnis der Aufgaben. Eine Aufgabe, die seit Stunden nicht lief oder mit Fehler endet, zeigt ein Problem (z. B. Netz zu einer Quelle).

## 8. Datenablage

Alle Anwendungsdaten liegen im Docker-Volume `watchdock-data` (eingebunden als `/data`). **GEPRÜFT** (README, `core.py`, `.gitignore`, `ls /data` im Container am 18.12.2026):

| Datei / Ordner in `/data` | Inhalt | Sicherung nötig |
|---|---|---|
| `watchdock.db`, `watchdock.db-wal`, `watchdock.db-shm` | SQLite: Projekte, Einstellungen, Läufe, Log, Scheduler-Ergebnisse, Konten (Passwort-Hashes, verschlüsselte GitLab-Tokens), Sitzungen. 13 Tabellen | ja |
| `t3monitor/` | Änderungsverlauf je Projekt (Produktion, Staging) | ja |
| `*.t3monitor-key`, `*.t3monitor-auth`, `*.t3monitor-staging-key`, `*.t3monitor-staging-auth` | Schlüssel und Basic-Auth-Passwörter je Projekt, Rechte `600` | ja |
| `.teams-webhook` | Teams-Webhook, Rechte `600` | ja |

Außerhalb des Volumes, auf dem Server im Projektordner:

| Datei / Ordner | Inhalt | Sicherung nötig |
|---|---|---|
| `.env` | Konfiguration inklusive `WATCHDOCK_SECRET_KEY` und Admin-Passwort | ja, getrennt aufbewahren |
| `certs/` | Zertifikat und Schlüssel (nur mit Traefik-Zusatz; bei nginx liegen sie auf dem nginx-Server) | ja |

Der Code ist ein Git-Checkout und kann neu geklont werden; die Dateien oben nicht. Das Volume bleibt bestehen, solange niemand `docker compose down -v` oder `docker volume rm` ausführt: nie `-v` verwenden.

## 9. Sicherung und Wiederherstellung

Volume-Name einmalig ermitteln: `docker volume ls | grep watchdock-data` (hier `t3-watchdock_watchdock-data`; das Präfix ist der Name des Projektordners).

### 9.1 Konsistente Sicherung der Datenbank im laufenden Betrieb

Die Datenbank nutzt den WAL-Modus (Dateien `-wal` und `-shm`). Ein einfaches Kopieren von `watchdock.db` im Betrieb kann inkonsistent sein. Die Backup-Funktion von SQLite erzeugt im Container eine konsistente Kopie, die anschließend herauskopiert wird:

```bash
mkdir -p backup && chmod 700 backup
docker compose exec -T watchdock python -c "
import sqlite3
s = sqlite3.connect('/data/watchdock.db'); d = sqlite3.connect('/tmp/watchdock-backup.db')
s.backup(d); d.close(); s.close()"
docker compose cp watchdock:/tmp/watchdock-backup.db backup/watchdock-$(date +%F).db
docker compose exec -T watchdock rm -f /tmp/watchdock-backup.db
chmod 600 backup/*.db
```

**GEPRÜFT** am 18.12.2026: Die Befehle erzeugten eine Kopie, `pragma integrity_check` lieferte `ok`, Schema-Version 8. Der Ordner `backup/` steht nicht in `.gitignore`: nie einchecken.

### 9.2 Vollständige Sicherung

1. Datenbankkopie wie in 9.1 erzeugen.
2. Übrige Dateien des Volumes kopieren (schreibgeschützt eingebunden, als tar-Archiv; **GEPRÜFT** am 18.12.2026, dass sich das Archiv erzeugen und auflisten lässt):

```bash
docker run --rm -v <volume-name>:/data:ro t3-watchdock tar -cf - -C /data . > backup/watchdock-data-$(date +%F).tar
chmod 600 backup/*.tar
```

3. Zusätzlich `.env` und, mit dem Traefik-Zusatz, `certs/` sichern.
4. Den Schlüssel (`WATCHDOCK_SECRET_KEY` in `.env`) getrennt von der Datenbanksicherung aufbewahren (z. B. im Passwort-Tresor). Wer Datenbank und Schlüssel hat, kann die GitLab-Tokens entschlüsseln.
5. Sicherungen verschlüsselt und mit beschränktem Zugriff ablegen: sie enthalten Passwort-Hashes, verschlüsselte Tokens und die Klartext-Schlüssel der Kundenseiten.

Empfehlung: täglich per Cron des Servers, Aufbewahrung nach Ihrer Backup-Richtlinie. **ANNAHME**: Eine Wiederherstellung als Ganzes wurde bisher nicht getestet; bitte einmal auf einer Testinstanz durchspielen.

### 9.3 Wiederherstellung

**ANNAHME**: aus dem Sicherungsverfahren abgeleitet, nicht getestet.

```bash
cd /opt/t3-watchdock
docker compose down                                 # ohne -v
docker run --rm -u 10001 -v <volume-name>:/data -v "$PWD/backup":/backup:ro t3-watchdock \
  sh -c 'rm -f /data/watchdock.db-wal /data/watchdock.db-shm && tar -xf /backup/watchdock-data-JJJJ-MM-TT.tar -C /data'
docker run --rm -u 10001 -v <volume-name>:/data -v "$PWD/backup":/backup:ro t3-watchdock \
  cp /backup/watchdock-JJJJ-MM-TT.db /data/watchdock.db    # neuere Datenbankkopie aus 9.1 (optional)
# .env zurücklegen (mit dem ursprünglichen WATCHDOCK_SECRET_KEY), chmod 600
docker compose up -d
```

Danach den Funktionstest (4.7) und die Anmeldung prüfen. Ohne `WATCHDOCK_SECRET_KEY` startet der Container nicht. Mit einem anderen Schlüssel startet er, aber die GitLab-Tokens sind unbrauchbar und müssen neu gespeichert werden.

## 10. Bekannte Einschränkungen und offene Punkte für den Produktivbetrieb

Aus `docs/plan-db-login-token.md` (Abschnitt 7) und der Prüfung am 18.12.2026:

1. Keine Rollen (alle angemeldeten Personen haben dieselben Rechte).
2. Sperre nur per Kommandozeile: ein gesperrtes Konto braucht eine Admin-Aktion.
3. Das Limit für Fehlversuche je Adresse gilt hinter dem Proxy für alle zusammen (siehe 5.2).
4. Nur eine Instanz möglich (Abschnitt 2): keine Hochverfügbarkeit durch Parallelbetrieb. Ausfallschutz durch Sicherung und schnelle Wiederherstellung.
5. SQLite-Datenbank: gedacht für eine Instanz mit wenigen Benutzern, kein Multi-Server-Betrieb.
6. TLS gehört nicht zur Standardinstallation: für Zugriff aus dem Netz ist ein Reverse-Proxy nötig (siehe 4.3). Die Beispiele wurden nicht auf einem Server getestet.
7. macOS-Benachrichtigungen funktionieren im Container nicht; Teams, E-Mail und das Aktivitätslog nutzen.
8. Das Admin-Passwort bleibt nach dem ersten Start in `.env`, solange es nicht entfernt wird (siehe 4.6).

## 11. Fehlersuche

| Symptom | Ursache und Maßnahme |
|---|---|
| HTTP 403 (nginx) oder 404 (Traefik-Zusatz) beim Aufruf über den DNS-Namen | Host wird nicht akzeptiert (die Anwendung antwortet 403; Traefik antwortet 404, wenn keine `Host(...)`-Regel passt): `WATCHDOCK_PUBLIC_URL` setzen oder den Namen in `WATCHDOCK_ALLOWED_HOSTS` ergänzen; der Proxy muss den ursprünglichen `Host`-Header durchreichen. Beim Traefik-Zusatz zusätzlich die `Host(...)`-Regeln prüfen. Dann `docker compose up -d` |
| Browser-Warnung zum Zertifikat | Zertifikat nicht auf dem Proxy eingebunden, oder Name passt nicht. nginx: Pfade bei `ssl_certificate` prüfen. Traefik-Zusatz: nutzt dann ein eigenes selbstsigniertes, Dateinamen in Ihrer Kopie von `dynamic.yml` prüfen |
| HTTP 401 auf Seiten und API | nicht angemeldet. Konto anlegen (4.6) |
| HTTP 429 | Rate-Limit des Proxys (Traefik-Zusatz: 50/s je Client) |
| HTTP 413 | Anfrage größer als 10 MB (nur beim Projekt-Import zu erwarten) |
| Anmeldung wird mit richtigem Passwort abgelehnt | Konto nach 3 Fehlversuchen gesperrt: `unlock-user NAME` |
| Alle Nutzer können sich zeitweise nicht anmelden | Adress-Limit hinter dem Proxy greift für alle (5 Fehlversuche in 15 min). Ein Neustart setzt den Zähler zurück |
| Links in E-Mails/Teams zeigen auf `127.0.0.1` | Public URL nicht gesetzt (6.1) |
| Container stoppt direkt nach dem Start | kein `WATCHDOCK_SECRET_KEY` in `.env`: `docker compose logs watchdock` zeigt "No secret key" |
| Nach Neuinstallation kann sich niemand anmelden | Log zeigt `Initial user not created` (Passwort unter 12 Zeichen oder Variablen leer): `.env` korrigieren, `docker compose up -d`, oder `add-user` (4.6) |
| Teams-Nachricht "akzeptiert", aber nichts im Kanal | Ablauf in Teams prüfen (*Workflows → Ausführungsverlauf*) |
| Jede Meldung kommt doppelt | zweite Instanz oder zweiter Worker läuft. Auf demselben Server `docker compose ps` prüfen, lokal gestartete Kopie von `app.py` beenden |
| GitLab-Aktionen schlagen fehl | Person hat kein Token im Profil gespeichert, oder Token abgelaufen |
| Automatisches TYPO3-Update startet nicht | keine verantwortliche Person am Projekt oder ohne Token. Details in *Activity* und in der Teams/E-Mail-Meldung |
| Nach Wiederherstellung sind GitLab-Tokens ungültig | Schlüsseldatei fehlt oder ist neu erzeugt: Tokens neu speichern |
| Aufgabe im Scheduler mit Fehler | Meldung im Scheduler lesen (z. B. Quelle nicht erreichbar): Firewall-Freigaben aus 3.3 prüfen |

## 12. Abnahme-Checkliste

- [ ] DNS-Name, Zertifikat und Schlüssel auf dem Reverse-Proxy eingerichtet, keine Zertifikatswarnung im Browser
- [ ] Ports 80/443 aus dem Firmennetz erreichbar, Port 8787 nicht erreichbar
- [ ] Ausgehende Freigaben aus 3.3 eingerichtet
- [ ] `.env` angelegt (`chmod 600`), `WATCHDOCK_SECRET_KEY` gesetzt und getrennt gesichert
- [ ] `WATCHDOCK_PUBLIC_URL` und `WATCHDOCK_BEHIND_PROXY=1` gesetzt, Proxy überschreibt `X-Forwarded-*`
- [ ] `docker compose ps`: Container *Up (healthy)*
- [ ] Funktionstest 4.7 erfolgreich (200 / 401 / 200)
- [ ] Erstes Konto angelegt, Anmelden und Abmelden getestet, Admin-Passwort aus `.env` entfernt
- [ ] E-Mail (und/oder Teams) eingerichtet, Testnachricht erhalten
- [ ] GitLab-Token im Profil gespeichert, Pipeline-Status eines Projekts sichtbar
- [ ] Scheduler: Aufgabe "TYPO3 health check" mit *Run now* erfolgreich
- [ ] Sicherung (9.1, 9.2) eingerichtet, Wiederherstellung auf einer Testinstanz getestet
- [ ] Überwachung auf `/login` und Container-Status eingerichtet
- [ ] Docker startet beim Systemstart, Neustart-Test des Servers durchgeführt

## 13. Anhang: Quellen im Repository

- `README.md`: Funktionen, Befehle, Konfiguration, Sicherheit (englisch)
- `compose.yaml`, `Dockerfile`, `gunicorn.conf.py`, `.env.example`: Betriebskonfiguration
- `docs/examples/nginx/watchdock.conf`, `docs/examples/traefik-local/`: Reverse-Proxy-Beispiele
- `docs/plan-db-login-token.md`: Entscheidungen zu Login, Datenbank, Tokenverschlüsselung und Produktivbetrieb
- `config.example.json`: Beispielkonfiguration

---

