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

## Datenschutz & Schutz bei iPhone-Reset
Ohne Cloud liegen alle Daten **lokal auf deinem Gerät** (IndexedDB). Über **Mehr → Cloud-Sync** kannst du einmalig einen kostenlosen GitHub-Token (Scope `gist`) hinterlegen – dann sichert LiftBook alle Trainings, eigenen Übungen und Körpermaße automatisch in einem **privaten GitHub-Gist**, den du nach einem iPhone-Reset sofort wiederherstellen kannst. Alternativ speicherst du per 1-Klick ein JSON-Backup in **iCloud Drive**. Es gibt kein Pflicht-Konto, keine Tracker und keine externen CDNs.
