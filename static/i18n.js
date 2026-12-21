/* Interface language: English (default) or German, chosen in the Profile (stored per user, mirrored in localStorage).
   The English text is the key. A MutationObserver translates text nodes and title / aria-label / placeholder
   attributes in whatever the app draws, so views, plugins and toasts need no extra code; texts without an entry
   stay English. Keys with {} (any text), {n} (number) or {env} (Production / Staging) are patterns; the German
   value repeats the placeholders in the same order. */
(() => {
const LANG = (() => { try { return localStorage.getItem("lang") === "de" ? "de" : "en"; } catch (e) { return "en"; } })();
window.LANG = LANG;
window.LOCALE = LANG === "de" ? "de-DE" : "en-GB";
document.documentElement.lang = LANG;
if (LANG !== "de") { window.t = s => s; return; }

const DE = {
  /* header, navigation */
  "Projects": "Projekte", "Versions": "Versionen", "Activity": "Aktivität", "Scheduler": "Scheduler",
  "Settings": "Einstellungen", "Plugins": "Plugins", "Profile": "Profil",
  "Guided tour": "Geführte Tour", "Sign out": "Abmelden", "Sign out {}": "{} abmelden", "Profile: {}": "Profil: {}",
  "Token ✓": "Token ✓", "No token": "Kein Token", "Click to close": "Zum Schließen klicken",
  "Semantic version": "Semantische Version",
  "Your GitLab token is stored": "Ihr GitLab-Token ist gespeichert",
  "No personal GitLab token: add it in your Profile (needed for everything GitLab)": "Kein persönliches GitLab-Token: Hinterlegen Sie es in Ihrem Profil (für alles rund um GitLab nötig)",
  "Project not found.": "Projekt nicht gefunden.", "Page not found.": "Seite nicht gefunden.", "Back": "Zurück",
  "Loading…": "Lädt …", "Close": "Schließen", "Cancel": "Abbrechen", "Save": "Speichern", "Edit": "Bearbeiten",
  "Copy": "Kopieren", "Reveal": "Anzeigen", "Hide": "Verbergen", "Replace": "Ersetzen", "Saved": "Gespeichert",
  "Next": "Weiter", "Finish": "Fertig", "End tour": "Tour beenden", "On": "An", "Off": "Aus", "None": "Keine",
  "Error: {}": "Fehler: {}", "Error {}": "Fehler {}", "OK": "OK",

  /* sign in */
  "T3 Watchdock – Sign in": "T3 Watchdock – Anmelden", "Sign in to continue": "Zum Fortfahren anmelden",
  "Sign in": "Anmelden", "Signing in…": "Anmeldung läuft …", "Name": "Name", "Password": "Passwort",
  "Enter name and password.": "Name und Passwort eingeben.",

  /* appearance */
  "Auto (system)": "Automatisch (System)", "Light": "Hell", "Dark": "Dunkel", "Default": "Standard",
  "Focus": "Fokus", "Terminal": "Terminal", "Turbo C++": "Turbo C++",

  /* pipeline status */
  "Created": "Erstellt", "Waiting for runner": "Wartet auf Runner", "Preparing": "Wird vorbereitet", "Pending": "Ausstehend",
  "Running": "Läuft", "Waiting for manual job": "Wartet auf manuellen Job", "Scheduled": "Geplant", "Passed": "Erfolgreich",
  "Failed": "Fehlgeschlagen", "Canceled": "Abgebrochen", "Skipped": "Übersprungen", "status unknown": "Status unbekannt",
  "{n} min": "{n} Min.", "{n} h {n} min": "{n} Std. {n} Min.", "just now": "gerade eben", "{n} min ago": "vor {n} Min.",
  "{n} h ago": "vor {n} Std.", "yesterday": "gestern", "{n} days ago": "vor {n} Tagen",

  /* projects page */
  "Database": "Datenbank", "Web server": "Webserver", "(version hidden)": "(Version verborgen)", "All": "Alle",
  "All projects": "Alle Projekte", "No data": "Keine Daten", "No data yet": "Noch keine Daten", "no data yet": "noch keine Daten",
  "check failed": "Prüfung fehlgeschlagen", "{}: {n} projects": "{}: {n} Projekte", "{}: {n} project": "{}: {n} Projekt",
  "{n} of {n} projects": "{n} von {n} Projekten", "Refreshing… {n}/{n}": "Aktualisiere … {n}/{n}",
  "· Key missing": "· Schlüssel fehlt", "Key missing": "Schlüssel fehlt", "Key saved": "Schlüssel gespeichert",
  "Responsible: {}": "Verantwortlich: {}", "Monitoring not configured": "Monitoring nicht eingerichtet",
  "Pending updates": "Ausstehende Updates", "CI/CD · Disabled": "CI/CD · Deaktiviert", "CI/CD · No runs yet": "CI/CD · Noch keine Läufe",
  "Open latest CI/CD run #{n}": "Letzten CI/CD-Lauf #{n} öffnen", "TYPO3 monitoring": "TYPO3-Monitoring",
  "Grid view: project cards": "Rasteransicht: Projektkarten", "List view: TYPO3 status table": "Listenansicht: TYPO3-Statustabelle",
  "Projects view": "Projektansicht", "Filter by technology": "Nach Technologie filtern", "Filter projects by technology": "Projekte nach Technologie filtern",
  "Technology": "Technologie", "Version": "Version",
  "Refresh TYPO3 status of all monitored projects": "TYPO3-Status aller überwachten Projekte aktualisieren",
  "Run all: start the main pipeline (not production) of every CI/CD project": "Alle starten: Haupt-Pipeline (nicht Produktion) jedes CI/CD-Projekts starten",
  "New project": "Neues Projekt", "No projects yet.": "Noch keine Projekte.", "Create one": "Projekt anlegen",
  "{n} project(s) ·": "{n} Projekt(e) ·", "TYPO3 update available ·": "TYPO3-Update verfügbar ·",
  "staging differs from production": "Staging weicht von Produktion ab",
  "TYPO3 status – Production & Staging": "TYPO3-Status – Produktion & Staging", "TYPO3 status": "TYPO3-Status",
  "From the last TYPO3 health check ·": "Vom letzten TYPO3-Gesundheitscheck ·", "· “–” = not configured": "· „–“ = nicht eingerichtet",
  "Sort projects": "Projekte sortieren", "Project order": "Projektreihenfolge", "Project name": "Projektname", "Newest check": "Neueste Prüfung",
  "Row number": "Zeilennummer", "Project": "Projekt", "Last check": "Letzte Prüfung",
  "Oldest check of the configured instances": "Älteste Prüfung der eingerichteten Instanzen",
  "TYPO3 {} · update to {} available": "TYPO3 {} · Update auf {} verfügbar",
  "TYPO3 {} · update to {} ELTS available": "TYPO3 {} · Update auf {} ELTS verfügbar",
  "Up to date: no pending TYPO3, extension, PHP or nginx updates": "Aktuell: keine ausstehenden TYPO3-, Erweiterungs-, PHP- oder nginx-Updates",
  "{n} extension update pending": "{n} Erweiterungs-Update ausstehend", "{n} extension updates pending": "{n} Erweiterungs-Updates ausstehend",
  "{n} extension update pending ({n} major)": "{n} Erweiterungs-Update ausstehend ({n} Major)",
  "{n} extension updates pending ({n} major)": "{n} Erweiterungs-Updates ausstehend ({n} Major)",
  "(production: {})": "(Produktion: {})", "Latest: {}": "Neueste: {}", "Latest: {} ELTS": "Neueste: {} ELTS",
  "⚠ last check failed": "⚠ letzte Prüfung fehlgeschlagen",
  "No errors, warnings or security advisories": "Keine Fehler, Warnungen oder Sicherheitshinweise",
  "Production and staging run different TYPO3 versions": "Produktion und Staging nutzen unterschiedliche TYPO3-Versionen",
  "Production and staging run different PHP versions": "Produktion und Staging nutzen unterschiedliche PHP-Versionen",
  "versions differ": "Versionen weichen ab", "PHP differs": "PHP weicht ab",
  "{n} error": "{n} Fehler", "{n} errors": "{n} Fehler", "{n} warning": "{n} Warnung", "{n} warnings": "{n} Warnungen",
  "{n} security advisory affect this instance": "{n} Sicherheitshinweis betrifft diese Instanz",
  "{n} security advisories affect this instance": "{n} Sicherheitshinweise betreffen diese Instanz",
  "System overview": "Systemübersicht", "Production": "Produktion", "Staging": "Staging", "PROD": "PROD", "STG": "STG",
  "Refresh {env} status now": "Status {env} jetzt aktualisieren", "Edit {env} monitoring settings": "Monitoring-Einstellungen {env} bearbeiten",
  "{env}: TYPO3 status details": "{env}: TYPO3-Statusdetails", "TYPO3 status – {env}": "TYPO3-Status – {env}",
  "{env} monitoring settings": "Monitoring-Einstellungen {env}", "{env} monitoring saved": "Monitoring {env} gespeichert",

  /* schedules, runs */
  "Runs {}": "Läuft {}", "No schedule": "Kein Zeitplan", "Runs daily at {}": "Läuft täglich um {}", "Runs {} at {}": "Läuft {} um {}",
  "Mon": "Mo", "Tue": "Di", "Wed": "Mi", "Thu": "Do", "Fri": "Fr", "Sat": "Sa", "Sun": "So",
  "Recent runs": "Letzte Läufe", "from #{n}": "von #{n}", "Promoted from staging pipeline #{n}": "Von Staging-Pipeline #{n} übernommen",
  "Automatic TYPO3 update {} → {}": "Automatisches TYPO3-Update {} → {}",
  "manual": "manuell", "manual TYPO3 update": "manuelles TYPO3-Update", "TYPO3 update": "TYPO3-Update",
  "TYPO3 update, started by hand": "TYPO3-Update, von Hand gestartet", "Started by hand": "Von Hand gestartet",

  /* project page */
  "Refresh TYPO3 status of all monitored environments": "TYPO3-Status aller überwachten Umgebungen aktualisieren",
  "Run TYPO3 update (staging pipeline)": "TYPO3-Update ausführen (Staging-Pipeline)",
  "Send update commands: ready-to-run commands for pending extension updates via Teams / email": "Update-Befehle senden: fertige Befehle für ausstehende Erweiterungs-Updates per Teams / E-Mail",
  "Send update list: pending extension updates via Teams / email": "Update-Liste senden: ausstehende Erweiterungs-Updates per Teams / E-Mail",
  "(with ready-to-run commands)": "(mit fertigen Befehlen)",
  "Edit project": "Projekt bearbeiten", "Run {env}": "{env} ausführen", "Pipeline #": "Pipeline #", "Branch: {}": "Branch: {}",
  "No staging pipeline started from the launcher yet.": "Noch keine Staging-Pipeline aus dem Launcher gestartet.", "No production pipeline started from the launcher yet.": "Noch keine Produktions-Pipeline aus dem Launcher gestartet.", "No runs yet.": "Noch keine Läufe.",
  "Last seen": "Zuletzt gesehen", "Variables": "Variablen", "Major version": "Hauptversion", "GitLab {}": "GitLab {}",
  "Configuration": "Konfiguration", "Pipeline": "Pipeline", "Automatic TYPO3 updates": "Automatische TYPO3-Updates",
  "Danger zone": "Gefahrenbereich", "Removes the project from the launcher only. Nothing changes in GitLab.": "Entfernt das Projekt nur aus dem Launcher. In GitLab ändert sich nichts.",
  "Removes the project from the launcher only.": "Entfernt das Projekt nur aus dem Launcher.", "Remove project": "Projekt entfernen",
  "Auto-play": "Automatisch starten", "no CI/CD": "kein CI/CD", "Runs TYPO3 ELTS (extended long term support)": "Nutzt TYPO3 ELTS (Extended Long Term Support)",
  "Runs TYPO3 ELTS": "Nutzt TYPO3 ELTS", "ELTS": "ELTS", "PHP, nginx & security advisories": "PHP, nginx & Sicherheitshinweise",
  "PHP version unknown": "PHP-Version unbekannt", "No known security advisories for TYPO3 core and the public extensions.": "Keine bekannten Sicherheitshinweise für den TYPO3-Core und die öffentlichen Erweiterungen.",
  "Severity": "Schweregrad", "Package": "Paket", "Installed": "Installiert", "Advisory": "Hinweis", "Affected": "Betroffen",
  "{} status checked · {}": "{} Statusprüfung · {}", "Add the {} t3monitor URL and key under": "Hinterlegen Sie die t3monitor-URL und den Schlüssel für {} unter",
  "to see TYPO3 version, extensions, status checks and their history.": "ein, um TYPO3-Version, Erweiterungen, Statusprüfungen und deren Verlauf zu sehen.",
  "System status unavailable": "Systemstatus nicht verfügbar", "Status unavailable": "Status nicht verfügbar", "Checked {}, {}": "Geprüft {}, {}",
  "Not checked yet": "Noch nicht geprüft", "Not checked yet.": "Noch nicht geprüft.", "Last check failed": "Letzte Prüfung fehlgeschlagen",
  "No data yet. Click the refresh button.": "Noch keine Daten. Klicken Sie auf Aktualisieren.", "Update available: {}": "Update verfügbar: {}",
  "Update available: {} ELTS": "Update verfügbar: {} ELTS", "Latest version": "Neueste Version", "Latest unknown": "Neueste unbekannt",
  "Major update: may contain breaking changes": "Major-Update: kann inkompatible Änderungen enthalten",
  "Package not found on Packagist": "Paket auf Packagist nicht gefunden", "not on Packagist": "nicht auf Packagist",
  "no compatible release": "keine kompatible Version", "unknown": "unbekannt", "not checked yet": "noch nicht geprüft",
  "{n} update": "{n} Update", "{n} updates": "{n} Updates", "{n} need attention": "{n} benötigen Aufmerksamkeit", "{n} needs attention": "{n} benötigt Aufmerksamkeit",
  "{n} of {n} checks passing": "{n} von {n} Prüfungen bestanden", "Review problems": "Probleme prüfen", "All checks passing": "Alle Prüfungen bestanden",
  "At risk": "Gefährdet", "Clean": "Unauffällig", "No advisories": "Keine Hinweise", "Security": "Sicherheit", "Extensions": "Erweiterungen",
  "+ {} local, hidden": "+ {} lokal, ausgeblendet", "No updates": "Keine Updates", "Unchanged since": "Unverändert seit",
  "Problems": "Probleme", "No errors or warnings.": "Keine Fehler oder Warnungen.", "No errors or warnings": "Keine Fehler oder Warnungen",
  "All status checks": "Alle Statusprüfungen", "Area": "Bereich", "Check": "Prüfung", "Value": "Wert",
  "Show local extensions ({n}): {}": "Lokale Erweiterungen anzeigen ({n}): {}", "Extension": "Erweiterung", "Title": "Titel", "Latest": "Neueste",
  "Composer package": "Composer-Paket", "Update history": "Update-Verlauf", "None yet": "Noch keine", "Change history": "Änderungsverlauf",
  "– seen until {}": "– gesehen bis {}", "No checks yet": "Noch keine Prüfungen", "Checked {}": "Geprüft {}",
  "{n} change": "{n} Änderung", "{n} changes": "{n} Änderungen",
  "– show details": "– Details anzeigen", "{} – show details": "{} – Details anzeigen",
  "{n} security advisory – show details": "{n} Sicherheitshinweis – Details anzeigen", "{n} security advisories – show details": "{n} Sicherheitshinweise – Details anzeigen",
  "TYPO3 {} available (installed {})": "TYPO3 {} verfügbar (installiert {})",
  "No version changes recorded since the first check.": "Seit der ersten Prüfung wurden keine Versionsänderungen erfasst.",
  "Last change": "Letzte Änderung", "Old version": "Alte Version", "Inst. version": "Inst. Version", "Extension key": "Erweiterungsschlüssel",
  "Available since": "Verfügbar seit", "Description": "Beschreibung", "(rows up to {} and older: imported from the T3Monitor hub)": "(Zeilen bis {} und älter: aus dem T3Monitor-Hub importiert)",
  "Recorded from TYPO3 health checks. Available since = release date of the installed version (removed: of the old version) on Packagist; description = first changelog line (GitHub/GitLab).": "Aus TYPO3-Gesundheitschecks erfasst. Verfügbar seit = Veröffentlichungsdatum der installierten Version (entfernt: der alten Version) auf Packagist; Beschreibung = erste Changelog-Zeile (GitHub/GitLab).",
  "Loading changelog…": "Changelog wird geladen …", "Open source ↗": "Quelle öffnen ↗", "Repository ↗": "Repository ↗",
  "Full list of changes {} → {} ↗": "Vollständige Änderungsliste {} → {} ↗", "Changelog {} {}": "Changelog {} {}", "{} from {}": "{} von {}", "from {}": "von {}",
  "No changelog found for {} (no release notes, no CHANGELOG.md entry). Use the links above.": "Kein Changelog für {} gefunden (keine Release Notes, kein Eintrag in CHANGELOG.md). Nutzen Sie die Links oben.",
  "Changelog not available: {}": "Changelog nicht verfügbar: {}", "Play {}": "{} starten", "No jobs.": "Keine Jobs.",
  "Pipeline #{n} finished · {} status checked": "Pipeline #{n} abgeschlossen · {} Statusprüfung", "Open pipeline in GitLab": "Pipeline in GitLab öffnen",
  "Pipeline #{n} ·": "Pipeline #{n} ·", "Job details ({n})": "Jobdetails ({n})", "Stage": "Stage", "Job": "Job", "Status": "Status",
  "– none (no promote) –": "– keine (kein Promote) –", "– none –": "– keine –", "Click to show the changelog": "Klicken, um den Changelog anzuzeigen",
  "Click to show the changelog {}": "Klicken, um den Changelog anzuzeigen {}",

  /* project form */
  "Live TYPO3 site with the t3monitor extension installed.": "Live-TYPO3-Seite mit installierter t3monitor-Erweiterung.",
  "Staging instance with the t3monitor extension installed (own key).": "Staging-Instanz mit installierter t3monitor-Erweiterung (eigener Schlüssel).",
  "Site URL": "Seiten-URL", "Saved {env} key": "Gespeicherter {env}-Schlüssel", "Reveal saved key": "Gespeicherten Schlüssel anzeigen",
  "Hide saved key": "Gespeicherten Schlüssel verbergen", "Copy saved key": "Gespeicherten Schlüssel kopieren", "Replace key": "Schlüssel ersetzen",
  "Set up key": "Schlüssel einrichten", "Enter 64 characters without spaces": "64 Zeichen ohne Leerzeichen eingeben",
  "t3monitor key (64 characters)": "t3monitor-Schlüssel (64 Zeichen)", "Extension configuration → t3monitor → encryption_key.": "Erweiterungskonfiguration → t3monitor → encryption_key.",
  "Generate key": "Schlüssel erzeugen", "Remove stored key": "Gespeicherten Schlüssel entfernen",
  "Unsaved key. Set the same key on the {env} site before saving.": "Ungespeicherter Schlüssel. Hinterlegen Sie denselben Schlüssel auf der {env}-Seite, bevor Sie speichern.",
  "Site authentication": "Seiten-Authentifizierung", "Basic auth user (optional)": "Basic-Auth-Benutzer (optional)", "Empty = no basic auth.": "Leer = keine Basic-Auth.",
  "only if the site is password-protected": "nur wenn die Seite passwortgeschützt ist",
  "Basic auth password": "Basic-Auth-Passwort", "Remove stored password": "Gespeichertes Passwort entfernen", "Save changes": "Änderungen speichern",
  "Save & close": "Speichern & schließen", "Generate or enter a key first": "Erzeugen oder geben Sie zuerst einen Schlüssel ein",
  "Nothing to copy — generate or enter a key first": "Nichts zu kopieren – erzeugen oder geben Sie zuerst einen Schlüssel ein",
  "Clipboard unavailable": "Zwischenablage nicht verfügbar", "Key copied to clipboard": "Schlüssel in die Zwischenablage kopiert",
  "Copy failed. Reveal the key to copy it manually.": "Kopieren fehlgeschlagen. Zeigen Sie den Schlüssel an, um ihn manuell zu kopieren.",
  "Basics": "Grunddaten", "Responsible person": "Verantwortliche Person", "type to search GitLab…": "zum Suchen in GitLab tippen …",
  "Shown with their GitLab picture on the project card. Automatic TYPO3 updates run with their GitLab token.": "Wird mit dem GitLab-Bild auf der Projektkarte angezeigt. Automatische TYPO3-Updates laufen mit deren GitLab-Token.",
  "GitLab URL": "GitLab-URL", "Project path": "Projektpfad", "Branch": "Branch", "TYPO3 ELTS": "TYPO3 ELTS",
  "Off = ELTS releases are not shown as TYPO3 updates on the card, only as a note in the TYPO3 status, and no security advisories (TYPO3 core and extensions) are shown.": "Aus = ELTS-Versionen werden auf der Karte nicht als TYPO3-Updates angezeigt, nur als Hinweis im TYPO3-Status, und es werden keine Sicherheitshinweise (TYPO3-Core und Erweiterungen) angezeigt.",
  "GitLab pipelines": "GitLab-Pipelines", "Uses GitLab CI/CD (pipelines)": "Nutzt GitLab CI/CD (Pipelines)",
  "Off = TYPO3 monitoring only: no pipelines, no TYPO3 auto-update. Path and branch are optional (with a branch, extension update messages contain ready-to-run git/composer commands).": "Aus = nur TYPO3-Monitoring: keine Pipelines, kein automatisches TYPO3-Update. Pfad und Branch sind optional (mit Branch enthalten Nachrichten zu Erweiterungs-Updates fertige git/composer-Befehle).",
  "Run pipeline": "Pipeline ausführen", "Auto-play manual jobs": "Manuelle Jobs automatisch starten",
  "These manual jobs are started automatically when ready.": "Diese manuellen Jobs werden automatisch gestartet, sobald sie bereit sind.",
  "TYPO3 auto-update": "Automatisches TYPO3-Update", "Start update pipeline when a new TYPO3 release appears": "Update-Pipeline starten, wenn eine neue TYPO3-Version erscheint",
  "TYPO3 major": "TYPO3-Hauptversion", "Update variables": "Update-Variablen", "Auto-play jobs (update)": "Automatisch startende Jobs (Update)",
  "Production (promote)": "Produktion (Promote)", "Production branch": "Produktions-Branch",
  "Empty = no promote. Button appears after a successful pipeline on the branch above.": "Leer = kein Promote. Die Schaltfläche erscheint nach einer erfolgreichen Pipeline auf dem obigen Branch.",
  "Pre-filled from the jobs above; edit to differ.": "Aus den obigen Jobs vorbelegt; zum Abweichen bearbeiten.",
  "Unsaved changes": "Ungespeicherte Änderungen", "Reading project from GitLab…": "Projekt wird aus GitLab gelesen …",
  "Pre-filled from GitLab (default branch: {}, TYPO3 {})": "Aus GitLab vorbelegt (Standard-Branch: {}, TYPO3 {})",
  "Pre-filled from GitLab (default branch: {})": "Aus GitLab vorbelegt (Standard-Branch: {})",
  "GitLab lookup failed: {}": "GitLab-Abfrage fehlgeschlagen: {}", "Project saved": "Projekt gespeichert", "Project created": "Projekt angelegt",
  "Create project": "Projekt anlegen", "/ Edit": "/ Bearbeiten",

  /* activity */
  "TYPO3 security announcements": "TYPO3-Sicherheitsmitteilungen", "Source: news.typo3.com · last check: {} ·": "Quelle: news.typo3.com · letzte Prüfung: {} ·",
  "Pipeline runs": "Pipeline-Läufe", "Time": "Zeit", "Trigger": "Auslöser", "Log": "Protokoll", "Empty.": "Leer.",

  /* settings */
  "Address": "Adresse", "Where T3 Watchdock is reached. Used for the links in Teams and email messages.": "Unter welcher Adresse T3 Watchdock erreichbar ist. Wird für die Links in Teams- und E-Mail-Nachrichten verwendet.",
  "Public URL": "Öffentliche URL", "Empty: links point to http://127.0.0.1:8787 and only work on the computer running T3 Watchdock.": "Leer: Links zeigen auf http://127.0.0.1:8787 und funktionieren nur auf dem Rechner, auf dem T3 Watchdock läuft.",
  "Microsoft Teams": "Microsoft Teams", "Notifications via incoming webhook": "Benachrichtigungen über eingehenden Webhook",
  "Stored. Paste a new URL to replace it.": "Gespeichert. Fügen Sie zum Ersetzen eine neue URL ein.",
  "Create it in Teams: channel → ⋯ → Workflows → “Post to a channel when a webhook request is received”.": "In Teams erstellen: Kanal → ⋯ → Workflows → „In einem Kanal posten, wenn eine Webhook-Anforderung empfangen wird“.",
  "Remove URL": "URL entfernen", "Saves, then sends a test message": "Speichert und sendet dann eine Testnachricht", "Send Teams messages": "Teams-Nachrichten senden",
  "Webhook URL": "Webhook-URL", "Send test message": "Testnachricht senden", "Email": "E-Mail",
  "Notifications via your SMTP server. Values set here override .env (WATCHDOCK_SMTP_*)": "Benachrichtigungen über Ihren SMTP-Server. Hier gesetzte Werte überschreiben .env (WATCHDOCK_SMTP_*)",
  "Set here (.env: {})": "Hier gesetzt (.env: {})", "From .env ({})": "Aus .env ({})", "Default (STARTTLS)": "Standard (STARTTLS)", "Not set": "Nicht gesetzt",
  "Set here (encrypted). Leave empty to keep it.": "Hier gesetzt (verschlüsselt). Leer lassen, um es beizubehalten.",
  "From .env. Enter a value to override it.": "Aus .env. Geben Sie einen Wert ein, um ihn zu überschreiben.", "Not set here or in .env.": "Weder hier noch in .env gesetzt.",
  "Remove password": "Passwort entfernen", "Saves, then sends a test email": "Speichert und sendet dann eine Test-E-Mail", "Send email notifications": "E-Mail-Benachrichtigungen senden",
  "Server": "Server", "SMTP host": "SMTP-Host", "Port": "Port", "Username": "Benutzername", "Leave username empty if the server needs no login.": "Benutzername leer lassen, wenn der Server keine Anmeldung braucht.",
  "Messages": "Nachrichten", "Sender": "Absender", "Recipients": "Empfänger", "Separate addresses with commas.": "Adressen durch Kommas trennen.",
  "Empty fields use the .env value. A value entered here always wins over .env.": "Leere Felder verwenden den Wert aus .env. Ein hier eingegebener Wert hat immer Vorrang vor .env.",
  "Send test email": "Test-E-Mail senden", "Export and import all projects": "Alle Projekte exportieren und importieren", "Export": "Export",
  "Download every project as one file. It contains t3monitor keys and Basic auth passwords in plain text; the GitLab token, Teams webhook and SMTP password are never exported.": "Alle Projekte als eine Datei herunterladen. Sie enthält t3monitor-Schlüssel und Basic-Auth-Passwörter im Klartext; GitLab-Token, Teams-Webhook und SMTP-Passwort werden nie exportiert.",
  "Export projects": "Projekte exportieren", "Import": "Import", "Choose an export file": "Exportdatei wählen", "Click to choose another file": "Klicken, um eine andere Datei zu wählen",
  "Overwrite existing projects": "Vorhandene Projekte überschreiben", "(otherwise they are skipped)": "(sonst werden sie übersprungen)", "Import projects": "Projekte importieren",
  "Latest versions to compare against": "Neueste Versionen zum Vergleich", "No versions known yet.": "Noch keine Versionen bekannt.",
  "Change in Scheduler": "Im Scheduler ändern", "Check now": "Jetzt prüfen",
  "Teams settings saved": "Teams-Einstellungen gespeichert", "Address saved": "Adresse gespeichert", "Email settings saved": "E-Mail-Einstellungen gespeichert",
  "STARTTLS": "STARTTLS", "SSL/TLS": "SSL/TLS", "From .env": "Aus .env", "Default ({}), .env: not set": "Standard ({}), .env: nicht gesetzt", "Not set here or in .env": "Weder hier noch in .env gesetzt",

  /* profile */
  "Your name and email address.": "Ihr Name und Ihre E-Mail-Adresse.", "Your name, email address and interface language.": "Ihr Name, Ihre E-Mail-Adresse und die Sprache der Oberfläche.",
  "First and last name": "Vor- und Nachname", "Full name": "Vollständiger Name",
  "Member since {}": "Mitglied seit {}", "Appearance": "Darstellung", "How T3 Watchdock looks for you. Saved in this browser only.": "Wie T3 Watchdock für Sie aussieht. Nur in diesem Browser gespeichert.",
  "Theme": "Design", "Style": "Stil", "Language": "Sprache", "Saved in your profile.": "Wird in Ihrem Profil gespeichert.",
  "Enter your current password to set a new one. At least 12 characters; other sessions are signed out.": "Geben Sie Ihr aktuelles Passwort ein, um ein neues zu setzen. Mindestens 12 Zeichen; andere Sitzungen werden abgemeldet.",
  "Current password": "Aktuelles Passwort", "New password": "Neues Passwort", "Repeat new password": "Neues Passwort wiederholen", "Update password": "Passwort ändern",
  "Personal access token (scope: api) for your GitLab instance. GitLab actions here run as you.": "Persönliches Zugriffstoken (Scope: api) für Ihre GitLab-Instanz. GitLab-Aktionen laufen hier in Ihrem Namen.",
  "Token saved, hidden": "Token gespeichert, verborgen", "Remove token": "Token entfernen", "Personal access token": "Persönliches Zugriffstoken", "Test connection": "Verbindung testen",
  "Profile saved": "Profil gespeichert", "New passwords do not match": "Die neuen Passwörter stimmen nicht überein",
  "Password changed. Other sessions were signed out.": "Passwort geändert. Andere Sitzungen wurden abgemeldet.", "Language saved": "Sprache gespeichert",
  "Token removed": "Token entfernt",

  /* plugins */
  "· documentation in": "· Dokumentation in", "Folder:": "Ordner:", "Switched on": "Eingeschaltet", "Settings (JSON)": "Einstellungen (JSON)", "No plugins installed.": "Keine Plugins installiert.",
  "Optional features, off until switched on here. Saving reloads the page so the plugin's browser part loads.": "Optionale Funktionen, aus bis sie hier eingeschaltet werden. Beim Speichern wird die Seite neu geladen, damit der Browser-Teil des Plugins geladen wird.",
  "Add a plugin": "Plugin hinzufügen", "Copy the plugin folder to": "Kopieren Sie den Plugin-Ordner nach", "in the app folder (it contains": "im App-Ordner (er enthält",
  "Rebuild:": "Neu bauen:", "(without Docker: restart": "(ohne Docker: neu starten",
  "Reload this page and switch the plugin on.": "Laden Sie diese Seite neu und schalten Sie das Plugin ein.",
  "Plugins run as code inside the app, so they cannot be uploaded in the browser. Only install plugins you trust.": "Plugins laufen als Code innerhalb der App und können deshalb nicht im Browser hochgeladen werden. Installieren Sie nur Plugins, denen Sie vertrauen.",
  "Settings are not valid JSON: {}": "Einstellungen sind kein gültiges JSON: {}", "Settings must be a JSON object, e.g. {}": "Einstellungen müssen ein JSON-Objekt sein, z. B. {}",

  /* versions */
  "(HTML page instead of data)": "(HTML-Seite statt Daten)", "{n} of {n} projects OK": "{n} von {n} Projekten OK", "Security issue or end of life": "Sicherheitsproblem oder Support-Ende",
  "Update available": "Update verfügbar", "Current": "Aktuell", "Not checked": "Nicht geprüft", "Open {}": "{} öffnen", "read {}": "gelesen {}", "never read": "nie gelesen",
  "· last read failed": "· letztes Lesen fehlgeschlagen", "· outdated": "· veraltet", "Critical": "Kritisch", "High": "Hoch", "Important": "Wichtig", "Medium": "Mittel",
  "Moderate": "Mäßig", "Not rated": "Nicht bewertet", "Low": "Niedrig", "(oldest) to": "(älteste) bis", "(newest)": "(neueste)", "· releases checked {}": "· Versionen geprüft {}",
  "Refresh versions now": "Versionen jetzt aktualisieren", "Sites": "Seiten", "{} with outdated or failed data (see Environment column)": "{} mit veralteten oder fehlgeschlagenen Daten (siehe Spalte Umgebung)",
  "Production and staging counted separately": "Produktion und Staging werden getrennt gezählt", "Need security action": "Sicherheitsmaßnahme nötig",
  "At least one red version": "Mindestens eine rote Version", "Need an update": "Update nötig", "At least one orange version, no red": "Mindestens eine orange Version, keine rote",
  "Up to date": "Aktuell", "{} with parts not checked": "{} mit nicht geprüften Teilen", "Everything green, data current": "Alles grün, Daten aktuell",
  "Filter sites": "Seiten filtern", "All sites": "Alle Seiten", "Needs action": "Handlungsbedarf", "Security / end of life only": "Nur Sicherheit / Support-Ende",
  "Nothing to show for this filter.": "Für diesen Filter gibt es nichts anzuzeigen.", "No known security advisories.": "Keine bekannten Sicherheitshinweise.",
  "Site": "Seite", "Environment": "Umgebung", "Security advisories": "Sicherheitshinweise", "Newest releases": "Neueste Versionen",
  "TYPO3 core and public extensions (Packagist) and Apache httpd CVEs (httpd.apache.org) for the installed version. Click a site for the list.": "TYPO3-Core und öffentliche Erweiterungen (Packagist) sowie Apache-httpd-CVEs (httpd.apache.org) für die installierte Version. Klicken Sie auf eine Seite für die Liste.",

  /* scheduler */
  "Tasks run while the launcher runs. A run missed while it was off starts right after the next start.": "Aufgaben laufen, solange der Launcher läuft. Ein verpasster Lauf startet direkt nach dem nächsten Start.",
  "Paused (started with --no-watch)": "Pausiert (mit --no-watch gestartet)", "Never run": "Noch nie gelaufen", "Next {}": "Nächster Lauf {}", "Running…": "Läuft …",
  "{} Run now": "{} Jetzt ausführen", "Run now": "Jetzt ausführen", "Last result": "Letztes Ergebnis", "{} on/off": "{} an/aus", "Details and schedule": "Details und Zeitplan",
  "Schedule type": "Zeitplantyp", "Hours": "Stunden", "Weekdays": "Wochentage", "Schedule": "Zeitplan", "Every N hours": "Alle N Stunden", "Daily": "Täglich",
  "Task switched on": "Aufgabe eingeschaltet", "Task switched off": "Aufgabe ausgeschaltet", "Schedule saved": "Zeitplan gespeichert", "Schedule off": "Zeitplan aus",
  "TYPO3 update pipeline": "TYPO3-Update-Pipeline", "Production pipeline": "Produktions-Pipeline",

  /* confirmations, toasts */
  "To confirm, type": "Zur Bestätigung geben Sie", "below:": "unten ein:",
  "Remove {}?": "{} entfernen?", "Remove this project": "Dieses Projekt entfernen", "Project removed": "Projekt entfernt",
  "This removes the project from the launcher, including its stored t3monitor keys and Basic-auth passwords (production and staging).": "Dies entfernt das Projekt aus dem Launcher, einschließlich der gespeicherten t3monitor-Schlüssel und Basic-Auth-Passwörter (Produktion und Staging).",
  "This cannot be undone.": "Dies kann nicht rückgängig gemacht werden.", "GitLab and the website itself are not touched.": "GitLab und die Website selbst bleiben unberührt.",
  "TYPO3 check done": "TYPO3-Prüfung abgeschlossen", "Remove the stored Teams webhook URL? Teams messages are switched off.": "Gespeicherte Teams-Webhook-URL entfernen? Teams-Nachrichten werden ausgeschaltet.",
  "Webhook URL removed": "Webhook-URL entfernt", "Remove the password stored here? A password from .env (if any) applies again.": "Hier gespeichertes Passwort entfernen? Ein Passwort aus .env (falls vorhanden) gilt dann wieder.",
  "Stored SMTP password removed": "Gespeichertes SMTP-Passwort entfernt", "{n}/{n} site(s) refreshed": "{n}/{n} Seite(n) aktualisiert", "Status refreshed: {}": "Status aktualisiert: {}",
  "{n} projects exported (file contains keys and passwords)": "{n} Projekte exportiert (Datei enthält Schlüssel und Passwörter)", "Choose an export file first": "Wählen Sie zuerst eine Exportdatei",
  "The file is not valid JSON": "Die Datei ist kein gültiges JSON", "Import: {n} added, {n} updated, {n} skipped": "Import: {n} hinzugefügt, {n} aktualisiert, {n} übersprungen",
  "Start {} for {} ({})?": "{} für {} ({}) starten?", "{} #{n} started": "{} #{n} gestartet", "{n}/{n} started. Failed: {}": "{n}/{n} gestartet. Fehlgeschlagen: {}",
  "{n} pipeline(s) started": "{n} Pipeline(s) gestartet", "Production pipeline #{n} started": "Produktions-Pipeline #{n} gestartet",
  "Start manual job \"{}\"?": "Manuellen Job „{}“ starten?", "{} started": "{} gestartet",
  "PRODUCTION: start pipeline for {} on \"{}\"?\n\nThis runs independently of staging. Make sure \"{}\" contains the intended changes (merged in GitLab) — the launcher does not merge.": "PRODUKTION: Pipeline für {} auf „{}“ starten?\n\nDies läuft unabhängig von Staging. Stellen Sie sicher, dass „{}“ die vorgesehenen Änderungen enthält (in GitLab gemergt) – der Launcher mergt nicht.",
  "PRODUCTION: start pipeline for {} on \"{}\"?\n\nStaging pipeline #{n} succeeded.\nMake sure \"{}\" already contains the staging changes (merged in GitLab) — the launcher does not merge.": "PRODUKTION: Pipeline für {} auf „{}“ starten?\n\nStaging-Pipeline #{n} war erfolgreich.\nStellen Sie sicher, dass „{}“ die Staging-Änderungen bereits enthält (in GitLab gemergt) – der Launcher mergt nicht.",
  "Start pipelines for all {n} project(s) at once?\n\n": "Pipelines für alle {n} Projekt(e) gleichzeitig starten?\n\n",
  "Import {n} projects{}?\n\nGitLab hosts in this file (GitLab tokens are sent to them):\n{}": "{n} Projekte{} importieren?\n\nGitLab-Hosts in dieser Datei (GitLab-Tokens werden an diese gesendet):\n{}",
  "Remove your GitLab token? You cannot use GitLab in Watchdock until you save a new one, and automatic TYPO3 updates of projects you are responsible for stop.": "GitLab-Token entfernen? Sie können GitLab in Watchdock erst wieder nutzen, wenn Sie ein neues speichern, und automatische TYPO3-Updates der Projekte, für die Sie verantwortlich sind, stoppen.",
  "login required": "Anmeldung erforderlich", "Current password is wrong": "Das aktuelle Passwort ist falsch", "Email address is not valid": "Die E-Mail-Adresse ist ungültig",
  "Full name: at most 100 characters": "Vollständiger Name: höchstens 100 Zeichen", "Too many failed logins, try again later": "Zu viele fehlgeschlagene Anmeldungen, bitte später erneut versuchen",

  /* scheduler tasks (names and descriptions come from the server) */
  "TYPO3 release check": "TYPO3-Versionsprüfung",
  "Checks get.typo3.org for new TYPO3 releases; on a new version the update pipeline of every project with TYPO3 auto-update is started.": "Prüft get.typo3.org auf neue TYPO3-Versionen; bei einer neuen Version wird die Update-Pipeline jedes Projekts mit automatischem TYPO3-Update gestartet.",
  "TYPO3 health check (version, extensions, status)": "TYPO3-Gesundheitscheck (Version, Erweiterungen, Status)",
  "Reads TYPO3 version, extensions and status checks of every project with t3monitor URL and key, and records changes in the history.": "Liest TYPO3-Version, Erweiterungen und Statusprüfungen jedes Projekts mit t3monitor-URL und -Schlüssel und erfasst Änderungen im Verlauf.",
  "PHP & nginx releases": "PHP- & nginx-Versionen",
  "Checks php.net and nginx.org for new releases; one message per new version with the monitored sites that still run an older version.": "Prüft php.net und nginx.org auf neue Versionen; eine Nachricht pro neuer Version mit den überwachten Seiten, die noch eine ältere Version nutzen.",
  "Checks the PHP version of every site against the newest release (php.net) and support dates (endoflife.date), nginx against the current mainline and stable release (nginx.org), and TYPO3 core and extensions against known security advisories (Packagist). Uses the data of the last TYPO3 health check; messages only for new findings.": "Prüft die PHP-Version jeder Seite gegen die neueste Version (php.net) und Support-Zeiträume (endoflife.date), nginx gegen die aktuelle Mainline- und Stable-Version (nginx.org) sowie TYPO3-Core und Erweiterungen gegen bekannte Sicherheitshinweise (Packagist). Nutzt die Daten des letzten TYPO3-Gesundheitschecks; Nachrichten nur bei neuen Funden.",
  "Daily version report": "Täglicher Versionsbericht",
  "Email with TYPO3, PHP, database (MySQL / MariaDB) and web server (nginx / Apache) of every site compared with the newest releases, with a severity icon per version and the known security advisories. Sent every run, also when everything is current.": "E-Mail mit TYPO3, PHP, Datenbank (MySQL / MariaDB) und Webserver (nginx / Apache) jeder Seite im Vergleich zu den neuesten Versionen, mit Schweregrad-Symbol pro Version und den bekannten Sicherheitshinweisen. Wird bei jedem Lauf gesendet, auch wenn alles aktuell ist.",
  "Reads the TYPO3 security feed (news.typo3.com): core and extension advisories and public service announcements such as security release pre-announcements. Messages only for new entries; the list is on the Activity page.": "Liest den TYPO3-Sicherheits-Feed (news.typo3.com): Core- und Erweiterungs-Hinweise sowie öffentliche Mitteilungen wie Vorankündigungen von Sicherheits-Releases. Nachrichten nur bei neuen Einträgen; die Liste steht auf der Seite Aktivität.",
  "Upcoming security releases": "Anstehende Sicherheits-Releases",
  "Security release notices: PHP advance notice (php.net news) and the Oracle MySQL Critical Patch Update calendar before the release; nginx, Apache httpd and MariaDB when a release is out. One message per run for new items, with the monitored instances that run the product.": "Hinweise zu Sicherheits-Releases: PHP-Vorankündigung (php.net-News) und der Oracle-MySQL-Critical-Patch-Update-Kalender vor dem Release; nginx, Apache httpd und MariaDB, sobald ein Release erschienen ist. Eine Nachricht pro Lauf für neue Einträge, mit den überwachten Instanzen, die das Produkt nutzen.",
  "No project with t3monitor URL and key": "Kein Projekt mit t3monitor-URL und -Schlüssel", "No t3monitor data yet (run the TYPO3 health check first)": "Noch keine t3monitor-Daten (führen Sie zuerst den TYPO3-Gesundheitscheck aus)",
  "today {}": "heute {}", "yesterday {}": "gestern {}", "tomorrow {}": "morgen {}", "OK · {}": "OK · {}", "every": "alle",

  "{n} items · {n} new": "{n} Einträge · {n} neu", "or drop it here": "oder hier ablegen",
  "Skeleton to copy when writing a new plugin (does nothing useful).": "Vorlage zum Kopieren für ein neues Plugin (tut nichts Sinnvolles).",
  "Update history of a project for the Patchday protocol in OpenProject.": "Update-Verlauf eines Projekts für das Patchday-Protokoll in OpenProject.",
  "Gingco Patchday (Gingco Communication only)": "Gingco Patchday (nur Gingco Communication)",

  "Edit {}": "{} bearbeiten", "not stored": "nicht gespeichert", "64 characters": "64 Zeichen",
  "Unsaved key. Set the same key on the production site before saving.": "Ungespeicherter Schlüssel. Hinterlegen Sie denselben Schlüssel auf der Produktionsseite, bevor Sie speichern.",
  "Unsaved key. Set the same key on the staging site before saving.": "Ungespeicherter Schlüssel. Hinterlegen Sie denselben Schlüssel auf der Staging-Seite, bevor Sie speichern.",

  /* guided tour */
  "Welcome to T3 Watchdock": "Willkommen bei T3 Watchdock",
  "This tour shows the main parts in about a minute. Use the buttons or → / ←; Esc ends it. Restart it any time with the ⓘ button at the top.": "Diese Tour zeigt in etwa einer Minute die wichtigsten Bereiche. Nutzen Sie die Schaltflächen oder → / ←; Esc beendet sie. Sie können sie jederzeit über die ⓘ-Schaltfläche oben neu starten.",
  "Navigation": "Navigation", "Projects, Activity (runs and log), Scheduler (automatic tasks), Settings and Plugins.": "Projekte, Aktivität (Läufe und Protokoll), Scheduler (automatische Aufgaben), Einstellungen und Plugins.",
  "Your GitLab token": "Ihr GitLab-Token", "Shows ✓ when your own token is stored. Everything you do with GitLab here runs as you; without a token, GitLab features do not work.": "Zeigt ✓, wenn Ihr eigenes Token gespeichert ist. Alles, was Sie hier mit GitLab tun, läuft in Ihrem Namen; ohne Token funktionieren die GitLab-Funktionen nicht.",
  "Name, email, password, your GitLab token and the appearance (theme and style).": "Name, E-Mail, Sprache, Passwort, Ihr GitLab-Token und die Darstellung (Design und Stil).",
  "Project card": "Projektkarte", "Monitoring per environment, the last CI/CD pipeline and its result. The picture at the bottom right is the responsible person. Click the card for details.": "Monitoring pro Umgebung, die letzte CI/CD-Pipeline und ihr Ergebnis. Das Bild unten rechts zeigt die verantwortliche Person. Klicken Sie für Details auf die Karte.",
  "Cards or table": "Karten oder Tabelle", "Switch between project cards and the TYPO3 status table.": "Wechseln Sie zwischen Projektkarten und der TYPO3-Statustabelle.",
  "Filter": "Filter", "Filter the projects by technology and version.": "Projekte nach Technologie und Version filtern.", "Run all": "Alle starten",
  "Starts the main pipeline (not production) of every CI/CD project.": "Startet die Haupt-Pipeline (nicht Produktion) jedes CI/CD-Projekts.",
  "Add a GitLab project. Name, branches and manual jobs are pre-filled from GitLab.": "Ein GitLab-Projekt hinzufügen. Name, Branches und manuelle Jobs werden aus GitLab vorbelegt.",
  "TYPO3 version, errors and warnings of every monitored instance from the last TYPO3 health check. ↑ = TYPO3 update available, ≠ = staging differs from production.": "TYPO3-Version, Fehler und Warnungen jeder überwachten Instanz aus dem letzten TYPO3-Gesundheitscheck. ↑ = TYPO3-Update verfügbar, ≠ = Staging weicht von Produktion ab.",
  "Pipelines": "Pipelines", "Start a pipeline per environment with ▶. The current pipeline and its jobs appear here; production can be promoted after a successful staging pipeline.": "Starten Sie pro Umgebung mit ▶ eine Pipeline. Die aktuelle Pipeline und ihre Jobs erscheinen hier; Produktion kann nach einer erfolgreichen Staging-Pipeline übernommen werden.",
  "Branches, variables, auto-play jobs, TYPO3 auto-update, monitoring, and the responsible person shown on the card.": "Branches, Variablen, automatisch startende Jobs, automatisches TYPO3-Update, Monitoring und die auf der Karte angezeigte verantwortliche Person.",
  "All pipeline runs started from Watchdock and the activity log.": "Alle aus Watchdock gestarteten Pipeline-Läufe und das Aktivitätsprotokoll.",
  "Automatic tasks such as the TYPO3 release check: interval or daily time, or run now. Automatic TYPO3 update pipelines run with the token of each project's responsible person.": "Automatische Aufgaben wie die TYPO3-Versionsprüfung: Intervall oder tägliche Uhrzeit, oder sofort ausführen. Automatische TYPO3-Update-Pipelines laufen mit dem Token der jeweils verantwortlichen Person des Projekts.",
  "Teams and email notifications, project export / import and the TYPO3 release check.": "Teams- und E-Mail-Benachrichtigungen, Projektexport / -import und die TYPO3-Versionsprüfung.",
  "Save your personal access token (scope api) here. It is stored encrypted and never shown again.": "Speichern Sie hier Ihr persönliches Zugriffstoken (Scope api). Es wird verschlüsselt gespeichert und nie wieder angezeigt.",
  "Theme and style, saved in this browser.": "Design und Stil, in diesem Browser gespeichert.",
  "That's it": "Das war's", "Restart the tour any time with the ⓘ button at the top.": "Starten Sie die Tour jederzeit über die ⓘ-Schaltfläche oben neu.",
  "Example plugin": "Beispiel-Plugin", "Ping": "Ping", "Ping logged (see Activity)": "Ping protokolliert (siehe Aktivität)", "Example plugin: {}": "Beispiel-Plugin: {}",
  "Patchday: write the update history (production) into the Patchday protocol in OpenProject (Patchday extension)": "Patchday: Update-Verlauf (Produktion) in das Patchday-Protokoll in OpenProject schreiben (Patchday-Erweiterung)",
  "Patchday extension not found. Install it, save its options once (access to this address) and reload this page.": "Patchday-Erweiterung nicht gefunden. Installieren Sie sie, speichern Sie ihre Optionen einmal (Zugriff auf diese Adresse) und laden Sie diese Seite neu.",
  "Patchday: reading the site, then OpenProject opens…": "Patchday: Die Seite wird gelesen, dann öffnet sich OpenProject …",
};

/* ---- engine ---- */
const exact = new Map(), pats = [], cache = new Map();
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TOK = {"{}": "([\\s\\S]+?)", "{n}": "(\\d+)", "{env}": "(Production|Staging)"};
const norm = s => s.replace(/\s+/g, " ").trim();
for (const [k, v] of Object.entries(DE)) {
  const key = norm(k);
  if (!/\{(n|env)?\}/.test(key)) { exact.set(key, v); continue; }
  const parts = key.split(/(\{\}|\{n\}|\{env\})/);
  pats.push({re: new RegExp("^" + parts.map(p => TOK[p] || esc(p)).join("") + "$"), val: v.split(/\{(?:n|env)?\}/), len: key.replace(/\{\w*\}/g, "").length});
}
pats.sort((a, b) => b.len - a.len);
function core(s) {
  if (exact.has(s)) return exact.get(s);
  for (const p of pats) {
    const m = p.re.exec(s);
    if (m) return p.val.map((x, i) => i < m.length - 1 ? x + (/^\d+$/.test(m[i + 1]) ? m[i + 1] : tr(m[i + 1])) : x).join("");
  }
  return null;
}
function tr(s) {
  if (typeof s !== "string" || !s) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  if (!m[2]) return s;
  const k = norm(m[2]);
  let r = cache.get(k);
  if (r === undefined) { if (cache.size > 5000) cache.clear(); r = core(k); cache.set(k, r); }
  return r === null ? s : m[1] + r + m[3];
}
window.t = tr;
window.i18nMissing = new Set();             // untranslated texts seen (for finding gaps while testing)

const ATTRS = ["title", "aria-label", "placeholder", "alt", "data-tip"];
const SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/;
const seen = (v, r) => { if (r === v && /[A-Za-z]{3}/.test(v)) window.i18nMissing.add(norm(v)); };
const text = n => { const v = n.nodeValue, r = tr(v); if (r !== v) n.nodeValue = r; else seen(v, r); };
const attrs = el => { for (const a of ATTRS) { const v = el.getAttribute?.(a); if (v) { const r = tr(v); if (r !== v) el.setAttribute(a, r); else seen(v, r); } } };
function walk(root) {
  if (root.nodeType === 3) return root.parentNode && !SKIP.test(root.parentNode.nodeName) && text(root);
  if (root.nodeType !== 1 || SKIP.test(root.nodeName) || root.closest?.("[data-i18n-skip]")) return;
  attrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) { if (!SKIP.test(n.parentNode.nodeName) && !n.parentNode.closest("[data-i18n-skip]")) text(n); }
    else if (!SKIP.test(n.nodeName)) attrs(n);
  }
}
const nativeConfirm = window.confirm.bind(window), nativeAlert = window.alert.bind(window);
window.confirm = m => nativeConfirm(tr(m));
window.alert = m => nativeAlert(tr(m));
document.title = tr(document.title);
const obs = new MutationObserver(recs => {
  for (const r of recs) {
    if (r.type === "childList") r.addedNodes.forEach(walk);
    else if (r.type === "characterData") walk(r.target);
    else if (r.target.isConnected) attrs(r.target);
  }
  obs.takeRecords();                       // drop the changes made here
});
const start = () => { walk(document.body); obs.observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS}); };
document.body ? start() : document.addEventListener("DOMContentLoaded", start);
})();
