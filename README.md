# TrickVerse – Initial Offline MVP

Funktionierendes Startprojekt für ein Trick-Taking-Kartenspiel (ohne Online-Funktion).

## Was funktioniert bereits

- 4 Spieler (Du + 3 Bots)
- 52-Karten-Deck, gemischt und verteilt
- Stich-Logik: höchste Karte der angespielten Farbe gewinnt
- Pflicht zum Bedienen der Farbe (Follow Suit)
- Zählung der gewonnenen Stiche
- Spielende nach 13 Stichen mit Gewinneranzeige
- Neustart per Button

## Starten

Einfach `index.html` im Browser öffnen.

Optional mit lokalem Server:

```bash
python3 -m http.server 8080
```

Dann im Browser öffnen:

`http://localhost:8080`

## Projektstruktur

- `index.html` – UI-Struktur
- `styles.css` – Styling
- `app.js` – Spiel-Logik + Bot-Züge

## Nächster Schritt (Online)

- WebSocket-Server (z. B. Node.js + Socket.IO)
- Auth + Freunde-System
- Lobby/Matchmaking + private Räume
- Server-authoritative Zugvalidierung
