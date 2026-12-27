# Tetroku 🍬

[Android-APK herunterladen](https://github.com/jeeickme1/Tetroku/raw/refs/heads/main/dist/Tetroku-1.5.apk)

Offline-Spiel für Android ab 8 mit aktueller Android System WebView. Die APK ist eine lokal signierte Testversion. Für Updates ohne Datenverlust muss derselbe Signaturschlüssel verwendet werden. Eine Deinstallation löscht den lokalen Rekord und die Partie.

[Roadmap – geplante Fähigkeiten für goldbraune Kekse](ROADMAP.md)

## Spielen

Ziehe ein Teil aufs Blech oder tippe erst das Teil und dann die Position der linken oberen Ecke seines umschließenden Rechtecks an. Die Orientierung ist vorgegeben. Wenn alle drei Teile verbraucht sind, kommen drei neue. Graue Teile passen momentan nicht und werden nach jedem Zug neu geprüft.

Aus 22 Formen werden pro Partie drei zufällig ausgeklammert. Je mehr Dreiersätze du verbaust und je mehr Gruppen du räumst, desto seltener kommen Einer und Zweier. Ab 5 Gruppen kommen unter anderem Winkel und Zickzackformen hinzu, ab 10 die ersten Sonderformen.

Im Startmenü kannst du die Partie fortsetzen oder die App mit „Ende“ schließen. Die lokale Bestenliste speichert bis zu 10 Ergebnisse. Nach Spielende kannst du bei einer Platzierung deinen Namen eintragen. Bei Gleichstand hat der ältere Eintrag Vorrang.

Volle Zeilen, Spalten und 3×3-Boxen verschwinden gleichzeitig. Jedes Teil zählt 5 Punkte plus 1 je Stein. Für n gleichzeitig geräumte Gruppen kommen 50 × n² × Serie dazu. Die Serie beginnt bei 1 und steigt mit jedem weiteren Zug mit Abräumer. Erst ein kompletter Dreiersatz ohne Räumung setzt sie zurück. Passt kein angebotenes Teil mehr, endet die Runde automatisch.

## Formtausch

Nach je 15 geräumten Gruppen wählst du eines von drei Paaren. Überzählige Gruppen zählen für den nächsten Tausch. Bereits ausgegebene und angekündigte Teile bleiben erhalten.

| Geräumte Gruppen | Kekse pro Paar | Auswahl |
| --- | --- | --- |
| 15 und 30 | 9 | 1 + 8, 2 + 7, 3 + 6 |
| 45 und 60 | 10 | 2 + 8, 3 + 7, 4 + 6 |
| Ab 75 | 11 | 3 + 8, 4 + 7, 5 + 6 |

Die Wahl holt auch ausgeklammerte Formen zurück. Bis zur nächsten Wahl haben beide Formen in ihrer jeweiligen Ziehung das dreifache Gewicht. Das Paar kommt einmal garantiert zusammen in einen Dreiersatz. Wählst du zum Beispiel den Einer, musst du auch die Krone oder den Ring mit acht Keksen unterbringen.

## Vorwarnung und Pflichtteile

- Eine Runde entspricht einem Dreiersatz. Die Vorschau zeigt die genaue Ausrichtung der normalen Sonderformen drei Runden im Voraus.
- Das schwere Teil des gewählten Paares wird zwei volle Dreiersätze vorher rot angekündigt. Gibt es schon eine rote Ankündigung, kommt diese zuerst. Alle drei Teile müssen aufs Blech, die Reihenfolge ist frei.
- Ab 30 geräumten Gruppen können zusätzlich zufällige Pflichtteile mit sieben oder acht Keksen erscheinen. Jeder neue Dreiersatz mit freier Pflichtvorschau hat zunächst 5 % Chance. Nach jedem Fehlversuch steigt sie um einen Prozentpunkt. Nach einem Treffer oder einem Versuch mit 10 % beginnt sie wieder bei 5 %. Auch diese Teile werden zwei Dreiersätze vorher angekündigt.
- Über „Vorschau“ im Startmenü kannst du die Anzeige aus- und einschalten. Die Einstellung bleibt auf dem Gerät gespeichert. Die Teilefolge bleibt gleich.

## Backen

- Alle Kekse starten als heller Teig. Jeder weitere gültige Legezug bräunt sie etwas. Nach fünf solchen Zügen markiert ein Stern die perfekte Bräunung. Für die nächsten fünf Züge zählt der Keks doppelt. Danach bleibt er dunkel und zählt wieder einfach.
- Die Räumpunkte jeder Gruppe verteilen sich gleichmäßig auf neun Kekse. Ein Stern verdoppelt den Anteil des Kekses in jeder geräumten Gruppe, zu der er gehört. Der gesamte Bonus wird einmal auf ganze Punkte gerundet. Die Legepunkte bleiben gleich.
- Version 1.4 speicherte keine Rundenzahl. Beim Update läuft der Fortschritt der geräumten Gruppen weiter, der Rundenzähler beginnt bei null.
- Bei Spielständen aus Version 1.3 starten bereits gelegte Kekse als Teig. Die alte Version hat nur gespeichert, ob schon ein Tausch stattfand. In diesem Fall übernimmt das Spiel einen Tausch plus den laufenden Fortschritt.

## Entwicklung

- Logik prüfen mit `node --test tests/game.test.js`.
- Browserfassung lokal mit `python3 -m http.server 8123 --directory assets --bind 127.0.0.1` starten.
- Für den Android-Build JDK 21, zip, Android SDK Platform 35 und Build Tools 35.0.0 installieren. ANDROID_HOME auf das SDK setzen und `./build.sh` ausführen. Alternativ BUILD_TOOLS und ANDROID_JAR direkt setzen.
- Das Skript erzeugt bei Bedarf einen lokalen Debug-Schlüssel und prüft die APK mit apksigner. Für eigene Signierung KEYSTORE auf den Pfad eines eigenen Schlüssels und STORE_PASS sicher als Umgebungsvariable setzen. Schlüssel nicht einchecken.
