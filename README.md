# Gib Dir die Kugel – Analyse (GC53EEC)

Statische Webseite zur Analyse des Rätsel-GIFs von GC53EEC „Gib Dir die Kugel“.

## Inhalt

- `index.html`, `style.css`, `app.js` – die Seite
- `img/` – Original-GIFs (alte Kugel 2014, neue Kugel seit 06/2015) sowie Kopien `*-einmal.gif` ohne Endlosschleife (für das einmalige Abspielen per Klick)
- `frames/` – alle 20 Einzelbilder je GIF (`alt-01.webp` … `neu-20.webp`)
- `vendor/` – three.js r128 und OrbitControls (lokal, keine CDN-Abhängigkeit)

## Veröffentlichen mit GitHub Pages

1. Neues Repository anlegen und den Inhalt dieses Ordners ins Hauptverzeichnis hochladen.
2. Im Repository: *Settings → Pages → Build and deployment → Source: Deploy from a branch*, Branch `main`, Ordner `/ (root)`.
3. Nach ein bis zwei Minuten ist die Seite unter `https://<benutzername>.github.io/<repository>/` erreichbar.

Lokal testen: `python3 -m http.server` im Ordner starten und `http://localhost:8000` öffnen.

## Bedienung

- Sequenzleiste: ⏮ Anfang, ◀ zurück, ▶ vor, Abspielen; Sprungmarken 1–15; Pfeiltasten ←/→ und Pos1.
- Alle Kugelansichten, Einzelbild, Farbmatrix und Kontaktabzug folgen der gewählten Sequenzposition.
- Kontaktabzug: grüner Rahmen = Start einer Drehrichtung, roter Rahmen = Stopp; Bilder 6, 10 und 13 sind beides.
