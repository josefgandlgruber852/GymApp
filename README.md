# LiftBook – Gym Tracker (iOS PWA)

Eine kostenlose, 100 % offline-fähige **iOS Progressive Web App**, inspiriert von **GymBook Pro/Platinum** – inklusive deutlich größerer vorinstallierter Übungsbibliothek (**186 Übungen**) und **unbegrenzt vielen eigenen Übungen** ohne Abo oder Paywall.

## Live-App (GitHub Pages)

Nach dem Aktivieren von GitHub Pages erreichbar unter:
`https://josefgandlgruber852.github.io/GymApp/`

### Auf dem iPhone installieren (dauerhaft kostenlos)
1. Öffne den Link oben auf deinem iPhone in **Safari**.
2. Tippe unten auf das **Teilen-Symbol** (Quadrat mit Pfeil nach oben).
3. Wähle **„Zum Home-Bildschirm“** → tippe auf **Hinzufügen**.
4. Fertig! **LiftBook** erscheint als eigenes App-Icon, startet im Vollbild ohne Safari-Leiste und funktioniert komplett offline im Fitnessstudio.

## Features
- **Workouts & Routine Builder:** Unbegrenzte Trainingspläne, Supersätze, frei sortierbar, Routine-Export/-Import (`.json`), freies Training.
- **Aktives Training (Workout Matrix):** Fortschrittsbalken, Matrix-Leiste zum schnellen Springen zwischen Übungen, Satz-Typen (`W` Aufwärmsatz, `#` Arbeitssatz, `D` Drop-Set, `F` Failure), Anzeige der **letzten Leistung** mit 1-Klick-Übernahme, **Scheibenrechner** für Langhanteln, **PR-Erkennung**, assistierter Modus & Post-Workout-Zusammenfassung mit **Radar-Chart** und **Heatmap**.
- **Timer+:** Konfigurierbarer Pausentimer pro Übung mit aufklappbarem SVG-Ring, `-15s / +15s`, Presets, Signalton (Web Audio) & Vibration.
- **186+ Übungen + unbegrenzt eigene:** Deutsch/Englisch durchsuchbar, Filter nach Region & Equipment, **2-Bilder-Ausführungsvorschau (Start & Endposition + Animation)** für jede Übung, interaktive **anatomische Muskelkarte (Vorder-/Rückseite)**, bis zu 2 eigene Fotos pro Übung (komprimiert gespeichert), Notizen, Verlauf & e1RM-/Volumen-Charts.
- **Verlauf & Statistik:** Kalenderansicht, Protokoll, Muskel-Heatmap, Muskelgruppen-Radar-Chart, Wochenvolumen-Balkendiagramm & Top-PRs.
- **Körpermaße:** Gewicht, KFA % und Umfänge mit Verlaufs-Diagrammen.
- **Cloud-Sync (kostenlos) & Backup:** Optional automatische Sicherung in deinem **privaten GitHub-Gist** (schützt bei iPhone-Reset oder Gerätewechsel), iOS-Teilen-Backup direkt in **iCloud Drive / Dateien**, komplettes **JSON-Backup/Restore** und **CSV-Export** (Excel/Numbers).

## Datenschutz, Cloud-Datenbank & Schutz bei iPhone-Reset
Ohne Cloud liegen alle Daten **lokal auf deinem Gerät** (IndexedDB). Damit nach einem iPhone-Reset nichts verloren geht, unterstützt LiftBook **kostenlos**:
1. **Supabase PostgreSQL (Empfohlen, E-Mail + Passwort Login):**
   - Erstelle ein kostenloses Projekt auf [supabase.com](https://supabase.com) (z. B. Region **Frankfurt / EU** für DSGVO).
   - Öffne den **SQL Editor** und führe einmalig den Inhalt von `supabase/schema.sql` aus (erstellt alle Tabellen mit strikter **Row Level Security**, sodass niemand fremde Daten sehen oder ändern kann).
   - Kopiere unter **Settings → API** die **Project URL** und den **anon / publishable Key** in die App unter **Mehr → Cloud-Datenbank · Supabase** und melde dich mit E-Mail + Passwort an.
   - *(Es liegen niemals Secrets oder Passwörter im GitHub-Repository!)*
2. **iCloud Drive / Dateien-Backup** (1-Klick JSON-Sicherung über das iOS Teilen-Menü).
3. **Optional: Privater GitHub-Gist Cloud-Sync** (als Alternative unter *Mehr* einklappbar).
