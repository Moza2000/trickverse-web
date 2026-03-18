# TrickVerse – Fis Kut Offline MVP

Funktionierendes Startprojekt für ein **Fis Kut / Court Piece**-ähnliches Stichspiel (ohne Online-Funktion).

## Umgesetzte Regeln

- 4 Spieler, 2 Teams
  - Team A: Du + Bot 2
  - Team B: Bot 1 + Bot 3
- Standarddeck (52 Karten), Rang: A, K, Q, J, 10 ... 2
- **Deal in 2 Phasen**:
  1. Erst 5 Karten je Spieler
  2. **Erster Spieler (du) wählt Trumpf**
  3. Restkarten bis 13 je Spieler
- **Bedienzwang** (Follow Suit)
- **Trumpf sticht**
- Ziel: Team mit 7 Stichen gewinnt die Runde
- **Kut**: Wenn ein Team die ersten 7 Stiche holt und das andere Team 0 hat

## Neu: Kein Mischen nach jeder Runde + Abheben

- Nach einer Runde wird **nicht neu gemischt**
- Die gespielten Stiche werden in Reihenfolge als nächster Stapel übernommen
- Bei vorzeitigem Rundenende (7 Stiche/Kut) werden restliche Handkarten angehängt
- Vor dem Austeilen gibt es genau **ein Abheben (Cut)**
  - Wenn Team A gewinnt: du schneidest per Slider
  - Wenn Team B gewinnt: Bot schneidet automatisch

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
