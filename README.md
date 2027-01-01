# Rino-Nettoyage Apps

Web-Apps für Rino-Nettoyage Sàrl, veröffentlicht über GitHub Pages: https://balmer12.github.io/rino-apps/

| App | Ordner | Zweck |
|---|---|---|
| Wohnungsabnahme | `abnahme/` | Mängelliste Ein-/Auszug, Unterschriften auf dem Tablet, PDF |
| Schlüsselquittung | `schluessel/` | Schlüssel-Übergabe und -Rückgabe mit Unterschriften, PDF, Archiv mit offenen Schlüsseln |
| Meldung | `meldung/` | Abweichungen im Objekt mit Fotos melden; Freigabe durch Vorgesetzte in der App (`#freigabe`), dann Versand an die Verwaltung |
| To-do | `todo/` | Eigene Aufgaben mit Fälligkeit und Erinnerung |

## Mitteilungen aufs Handy
`lib/mitteilung.js` meldet ein Gerät für Web Push an (Karte auf der Startseite, Menü → Mitteilungen) und legt die Anmeldung in `rino-daten`
unter `mitteilungen/geraete/` ab. Dort verschickt eine GitHub Action die Mitteilungen; `sw.js` zeigt sie an.
iPhone/iPad: nur als installierte App (Home-Bildschirm), ab iOS 16.4.

## Wie der Versand funktioniert
1. Die App erzeugt das PDF auf dem Gerät.
2. Sie legt es mit dem Versand-Zugang (GitHub-Token, nur für `rino-daten`) im privaten Repo `Balmer12/rino-daten` unter `archiv/` ab
   und schreibt einen Versandauftrag nach `versand/`.
3. Die GitHub Action in `rino-daten` verschickt die Mail über smtp.servicehoster.ch als info@rino-nettoyage.ch.

In diesem Repo liegen keine Passwörter und keine Kundendaten.

## Neue App hinzufügen
Neuer Ordner mit `index.html`, `manifest.webmanifest` und Icons; Kachel in `index.html` ergänzen; Dateien in `sw.js` (START) eintragen.
Für den Versand denselben Auftrag nach `versand/` schreiben (`app`, `to`, `cc`, `subject`, `body`, `pdf`, `filename`).
