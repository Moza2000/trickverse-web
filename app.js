const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

const players = [
  { id: 0, name: "Du", hand: [], tricks: 0, isHuman: true, team: "A" },
  { id: 1, name: "Bot 1", hand: [], tricks: 0, isHuman: false, team: "B" },
  { id: 2, name: "Bot 2", hand: [], tricks: 0, isHuman: false, team: "A" },
  { id: 3, name: "Bot 3", hand: [], tricks: 0, isHuman: false, team: "B" },
];

let deck = []; // persistenter Stapel zwischen Runden
let leader = 0;
let currentTurn = 0;
let trick = [];
let running = false;
let phase = "idle"; // idle | readyToDeal | chooseTrump | playing | ended
let trumpSuit = null;
let roundCapturedCards = []; // Karten in gespielter Stich-Reihenfolge
let lastRoundWinnerTeam = null;

const newGameBtn = document.getElementById("newGameBtn");
const trumpInfo = document.getElementById("trumpInfo");
const trumpPicker = document.getElementById("trumpPicker");
const trumpButtons = [...document.querySelectorAll(".trump-btn")];
const cutPanel = document.getElementById("cutPanel");
const cutIndexInput = document.getElementById("cutIndex");
const cutValue = document.getElementById("cutValue");
const applyCutBtn = document.getElementById("applyCutBtn");
const statusText = document.getElementById("statusText");
const scoreList = document.getElementById("scoreList");
const trickArea = document.getElementById("trickArea");
const playerHand = document.getElementById("playerHand");

newGameBtn.addEventListener("click", onMainButtonClick);
trumpButtons.forEach((btn) => btn.addEventListener("click", () => chooseTrump(btn.dataset.suit)));
cutIndexInput.addEventListener("input", () => (cutValue.textContent = cutIndexInput.value));
applyCutBtn.addEventListener("click", applyHumanCut);

function setStatus(text) {
  statusText.textContent = text;
}

function makeDeck() {
  const d = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      d.push({ suit, rank, value: RANKS.indexOf(rank) });
    }
  }
  return d;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function cutDeckOnce(index) {
  const top = deck.slice(0, index);
  const rest = deck.slice(index);
  deck = [...rest, ...top];
}

function sortHand(hand) {
  hand.sort((a, b) => {
    const s = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    if (s !== 0) return s;
    return a.value - b.value;
  });
}

function cardLabel(card) {
  return `${card.rank}${card.suit}`;
}

function isRedSuit(suit) {
  return suit === "♥" || suit === "♦";
}

function ledSuit() {
  return trick.length > 0 ? trick[0].card.suit : null;
}

function onMainButtonClick() {
  // Erste Runde: frisches gemischtes Deck
  if (phase === "idle") {
    deck = makeDeck();
    shuffle(deck);
    phase = "readyToDeal";
  }

  if (phase === "readyToDeal") {
    dealRound();
  }
}

function dealRound() {
  players.forEach((p) => {
    p.hand = [];
    p.tricks = 0;
  });

  trick = [];
  trumpSuit = null;
  running = false;
  phase = "chooseTrump";
  roundCapturedCards = [];

  // Fis Kut: zuerst 5 Karten je Spieler
  for (let i = 0; i < 5; i++) {
    for (let p = 0; p < players.length; p++) {
      players[p].hand.push(deck.pop());
    }
  }

  players.forEach((p) => sortHand(p.hand));

  leader = 0; // gemäß Wunsch: Trumpf vom ersten Spieler
  currentTurn = leader;

  cutPanel.classList.add("hidden");
  trumpPicker.classList.remove("hidden");
  updateTrumpInfo();
  setStatus("Trumpf wählen. Danach werden die restlichen Karten ausgeteilt.");
  render();
}

function chooseTrump(suit) {
  if (phase !== "chooseTrump") return;
  trumpSuit = suit;

  // Restkarten verteilen bis 13 pro Spieler
  for (let i = 0; i < 8; i++) {
    for (let p = 0; p < players.length; p++) {
      players[p].hand.push(deck.pop());
    }
  }

  players.forEach((p) => sortHand(p.hand));

  phase = "playing";
  running = true;
  trumpPicker.classList.add("hidden");
  updateTrumpInfo();
  setStatus(`Trumpf ist ${trumpSuit}. Du eröffnest den ersten Stich.`);
  render();
  maybePlayBots();
}

function updateTrumpInfo() {
  trumpInfo.textContent = `Trumpf: ${trumpSuit ?? "—"}`;
}

function canPlayCard(player, card) {
  const lead = ledSuit();
  if (!lead) return true;
  if (card.suit === lead) return true;

  const hasLeadSuit = player.hand.some((c) => c.suit === lead);
  return !hasLeadSuit;
}

function playCard(playerId, cardIndex) {
  if (!running || phase !== "playing") return;
  if (playerId !== currentTurn) return;

  const player = players[playerId];
  const card = player.hand[cardIndex];
  if (!card) return;

  if (!canPlayCard(player, card)) {
    setStatus(`Ungültiger Zug: Du musst ${ledSuit()} bedienen.`);
    return;
  }

  player.hand.splice(cardIndex, 1);
  trick.push({ playerId, card });

  if (trick.length < 4) {
    currentTurn = (currentTurn + 1) % 4;
    render();
    maybePlayBots();
    return;
  }

  finishTrick();
}

function decideTrickWinner() {
  const lead = trick[0].card.suit;
  const trumps = trick.filter((t) => t.card.suit === trumpSuit);

  if (trumps.length > 0) {
    return trumps.reduce((best, t) => (t.card.value > best.card.value ? t : best));
  }

  const leadCards = trick.filter((t) => t.card.suit === lead);
  return leadCards.reduce((best, t) => (t.card.value > best.card.value ? t : best));
}

function teamTricks(team) {
  return players.filter((p) => p.team === team).reduce((sum, p) => sum + p.tricks, 0);
}

function finishTrick() {
  const winner = decideTrickWinner();

  // Karten in Stich-Reihenfolge sammeln (kein Mischen für nächste Runde)
  trick.forEach((t) => roundCapturedCards.push(t.card));

  players[winner.playerId].tricks += 1;
  leader = winner.playerId;
  currentTurn = leader;

  const teamA = teamTricks("A");
  const teamB = teamTricks("B");
  setStatus(`${players[winner.playerId].name} gewinnt den Stich mit ${cardLabel(winner.card)}. (Team A ${teamA} : ${teamB} Team B)`);

  render();

  if (checkRoundEnd()) return;

  setTimeout(() => {
    trick = [];
    render();
    maybePlayBots();
  }, 850);
}

function buildDeckForNextRound() {
  // 1) Gespielte Stiche bleiben in ihrer Reihenfolge
  const nextDeck = [...roundCapturedCards];

  // 2) Falls Runde früh endet (bei 7 Stichen/Kut), restliche Handkarten hinten anlegen
  for (const p of players) {
    nextDeck.push(...p.hand);
  }

  // Safety: falls aus irgendeinem Grund nicht 52 Karten, fallback
  if (nextDeck.length !== 52) {
    deck = makeDeck();
    shuffle(deck);
    return;
  }

  deck = nextDeck;
}

function checkRoundEnd() {
  const teamA = teamTricks("A");
  const teamB = teamTricks("B");

  if ((teamA >= 7 && teamB === 0) || (teamB >= 7 && teamA === 0)) {
    endRound(`KUT! ${teamA > teamB ? "Team A (Du + Bot 2)" : "Team B (Bot 1 + Bot 3)"} gewinnt die ersten 7 Stiche in Folge.`, teamA > teamB ? "A" : "B");
    return true;
  }

  if (teamA >= 7 || teamB >= 7) {
    endRound(`${teamA > teamB ? "Team A (Du + Bot 2)" : "Team B (Bot 1 + Bot 3)"} gewinnt die Runde mit ${Math.max(teamA, teamB)} Stichen.`, teamA > teamB ? "A" : "B");
    return true;
  }

  const allEmpty = players.every((p) => p.hand.length === 0);
  if (allEmpty) {
    if (teamA === teamB) endRound(`Runde beendet: Unentschieden ${teamA}:${teamB}.`, null);
    else endRound(`${teamA > teamB ? "Team A" : "Team B"} gewinnt nach 13 Stichen (${teamA}:${teamB}).`, teamA > teamB ? "A" : "B");
    return true;
  }

  return false;
}

function endRound(message, winnerTeam) {
  running = false;
  phase = "ended";
  lastRoundWinnerTeam = winnerTeam;

  buildDeckForNextRound();
  prepareCutPhase();

  setStatus(`Rundenende: ${message} Jetzt: abheben (1x) und nächste Runde starten.`);
  render();
}

function prepareCutPhase() {
  trick = [];
  trumpSuit = null;
  updateTrumpInfo();
  trumpPicker.classList.add("hidden");

  // Gewinner-Team darf schneiden. Wenn Team A gewonnen hat (mit dir), manuell; sonst Bot-Autocut.
  if (lastRoundWinnerTeam === "A") {
    phase = "readyToDeal";
    cutPanel.classList.remove("hidden");
    newGameBtn.disabled = true;
    setStatus("Dein Team hat gewonnen: hebe den Stapel genau 1x ab.");
  } else {
    const randomCut = Math.floor(Math.random() * 51) + 1;
    cutDeckOnce(randomCut);
    phase = "readyToDeal";
    cutPanel.classList.add("hidden");
    newGameBtn.disabled = false;
    setStatus(`Gegner-Team hebt ab (Schnitt ${randomCut}). Klicke auf „Neue Runde starten“.`);
  }
}

function applyHumanCut() {
  if (phase !== "readyToDeal") return;
  const cut = Number(cutIndexInput.value);
  if (!Number.isInteger(cut) || cut < 1 || cut > 51) return;

  cutDeckOnce(cut);
  cutPanel.classList.add("hidden");
  newGameBtn.disabled = false;
  setStatus(`Abheben angewendet (Schnitt ${cut}). Klicke auf „Neue Runde starten“.`);
}

function botChooseCard(bot) {
  const lead = ledSuit();
  const valid = bot.hand
    .map((card, idx) => ({ card, idx }))
    .filter(({ card }) => canPlayCard(bot, card));

  if (!lead) {
    valid.sort((a, b) => {
      const aTrump = a.card.suit === trumpSuit ? 1 : 0;
      const bTrump = b.card.suit === trumpSuit ? 1 : 0;
      if (aTrump !== bTrump) return aTrump - bTrump;
      return a.card.value - b.card.value;
    });
    return valid[0].idx;
  }

  const currentWinning = decideCurrentWinningCard();
  const winning = valid.filter(({ card }) => beats(card, currentWinning.card, lead));

  if (winning.length > 0) {
    winning.sort((a, b) => a.card.value - b.card.value);
    return winning[0].idx;
  }

  valid.sort((a, b) => a.card.value - b.card.value);
  return valid[0].idx;
}

function decideCurrentWinningCard() {
  if (trick.length === 0) return null;
  const lead = trick[0].card.suit;
  const trumps = trick.filter((t) => t.card.suit === trumpSuit);
  if (trumps.length > 0) return trumps.reduce((best, t) => (t.card.value > best.card.value ? t : best));
  const leadCards = trick.filter((t) => t.card.suit === lead);
  return leadCards.reduce((best, t) => (t.card.value > best.card.value ? t : best));
}

function beats(candidate, currentBest, lead) {
  if (candidate.suit === trumpSuit && currentBest.suit !== trumpSuit) return true;
  if (candidate.suit !== trumpSuit && currentBest.suit === trumpSuit) return false;
  if (candidate.suit === currentBest.suit) return candidate.value > currentBest.value;
  if (currentBest.suit !== trumpSuit && candidate.suit === lead && currentBest.suit !== lead) return true;
  return false;
}

function maybePlayBots() {
  if (!running || phase !== "playing") return;
  const p = players[currentTurn];

  if (p.isHuman) {
    setStatus(ledSuit() ? `Du bist dran. Bediene ${ledSuit()} wenn möglich. Trumpf: ${trumpSuit}.` : `Du bist dran. Spiele aus (Trumpf: ${trumpSuit}).`);
    render();
    return;
  }

  setTimeout(() => {
    const idx = botChooseCard(p);
    playCard(p.id, idx);
  }, 600);
}

function renderScores() {
  scoreList.innerHTML = "";

  const teamA = teamTricks("A");
  const teamB = teamTricks("B");
  const lines = [
    `Team A (Du + Bot 2): ${teamA}`,
    `Team B (Bot 1 + Bot 3): ${teamB}`,
    "—",
    ...players.map((p) => `${p.name}: ${p.tricks}`),
  ];

  lines.forEach((line) => {
    const li = document.createElement("li");
    li.textContent = line;
    scoreList.appendChild(li);
  });
}

function renderTrick() {
  trickArea.innerHTML = "";
  for (const p of players) {
    const slot = document.createElement("div");
    slot.className = "trick-slot";

    const name = document.createElement("div");
    name.className = "name";
    name.textContent = `${p.name} (${p.team})${p.id === currentTurn && running ? " • dran" : ""}`;

    const card = trick.find((t) => t.playerId === p.id)?.card;
    const cardEl = document.createElement("div");
    cardEl.className = "card";
    cardEl.textContent = card ? cardLabel(card) : "—";
    if (card && isRedSuit(card.suit)) cardEl.style.color = "#cf1637";
    if (card && card.suit === trumpSuit) cardEl.style.textDecoration = "underline";

    slot.appendChild(name);
    slot.appendChild(cardEl);
    trickArea.appendChild(slot);
  }
}

function renderHand() {
  playerHand.innerHTML = "";
  const human = players[0];

  human.hand.forEach((card, idx) => {
    const btn = document.createElement("button");
    btn.className = "card-btn";
    if (isRedSuit(card.suit)) btn.classList.add("red");
    btn.textContent = cardLabel(card);
    if (card.suit === trumpSuit) btn.title = "Trumpf";

    const playable = running && phase === "playing" && currentTurn === 0 && canPlayCard(human, card);
    if (!playable) btn.classList.add("invalid");

    btn.addEventListener("click", () => playCard(0, idx));
    playerHand.appendChild(btn);
  });
}

function render() {
  updateTrumpInfo();
  renderScores();
  renderTrick();
  renderHand();
}

render();
