# Gib Dir die Kugel – Analyse (GC53EEC)

Statische Webseite zur Analyse des Rätsel-GIFs von GC53EEC „Gib Dir die Kugel“.

## Inhalt

- `index.html`, `style.css`, `app.js` – die Seite
- `img/` – Original-GIFs der alten Kugel (2014) und der neuen Kugel (seit 06/2015) sowie einmalige Kopien `*-einmal.gif`
- `frames/` – die 20 Einzelbilder je GIF (`alt-01.webp` … `neu-20.webp`)
- `vendor/` – Three.js r128 und OrbitControls für die lokale 3D-Darstellung

## Lokal testen

Die Seite benötigt keinen Build-Schritt und keine Paketinstallation. Ein statischer Webserver ist ausreichend, da Browser Module oder externe CDNs nicht verwenden.

1. Python 3 installieren, falls es noch nicht verfügbar ist.
2. Im Projektordner diesen Befehl ausführen:

   ```sh
   python3 -m http.server 8000
   ```

3. `http://localhost:8000` im Browser öffnen.

Auf Windows kann gegebenenfalls `py -m http.server 8000` verwendet werden. Zum Beenden des Servers `Strg+C` drücken.

Für eine manuelle Prüfung:

- Kugelversionen wechseln und die Sequenz mit den Bedienelementen oder den Pfeiltasten testen.
- Original-GIF und Einzelbild anpassen.
- Das 3D-Modell ziehen, zoomen und mit den Darstellungseinstellungen ändern.
- Schriftgrößen und Layout mindestens in Desktop- und Mobilansicht prüfen.
- Die Browser-Konsole auf fehlende Dateien oder JavaScript-Fehler kontrollieren.

## Bedienung

- Sequenzleiste: ⏮ Anfang, ◀ zurück, ▶ vor, Abspielen; Sprungmarken 1–15; Pfeiltasten ←/→ und Pos1.
- Alle Kugelansichten, Einzelbilder, Farbmatrix und Kontaktabzug folgen der gewählten Sequenzposition.
- Kontaktabzug: grüner Rahmen = Start einer Drehrichtung, roter Rahmen = Stopp; Bilder 6, 10 und 13 sind beides.

## Abhängigkeiten und Nachweise

- [Three.js r128](https://github.com/mrdoob/three.js) – 3D-Rendering; lokal eingebunden als `vendor/three.min.js`. Copyright Three.js Authors 2010–2021, [MIT-Lizenz](https://github.com/mrdoob/three.js/blob/r128/LICENSE).
- [Three.js OrbitControls r128](https://github.com/mrdoob/three.js/tree/r128/examples/js/controls) – Kamerasteuerung; lokal eingebunden als `vendor/OrbitControls.js`. Teil des Three.js-Projekts und unter dessen MIT-Lizenz.
- Die beiden Original-GIFs der Kugel sowie die daraus entnommenen Einzelbilder stammen von Dr. Isidor, Owner des Geocaches [GC53EEC „Gib Dir die Kugel“](https://www.geocaching.com/geocache/GC53EEC_gib-dir-die-kugel). Sie werden hier ausschließlich zu Analysezwecken gezeigt; Bildrechte liegen beim jeweiligen Rechteinhaber.
- Die Kugelgrafik, Farbmatrix, Segmentdarstellung und übrigen UI-Motive werden durch das Projekt in HTML, CSS und JavaScript beziehungsweise aus den genannten Einzelbildern erzeugt. Es werden keine weiteren externen Grafikpakete verwendet.
- Es sind keine benutzerdefinierten oder extern heruntergeladenen Schriftarten eingebunden. Die Seite verwendet die lokale Systemschrift mit der in `style.css` festgelegten CSS-Schriftliste (`system-ui`, `-apple-system`, `"Segoe UI"`, `sans-serif`).
