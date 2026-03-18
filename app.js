const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

const players = [
  { id: 0, name: "Du", hand: [], tricks: 0, isHuman: true },
  { id: 1, name: "Bot 1", hand: [], tricks: 0, isHuman: false },
  { id: 2, name: "Bot 2", hand: [], tricks: 0, isHuman: false },
  { id: 3, name: "Bot 3", hand: [], tricks: 0, isHuman: false },
];

let leader = 0;
let currentTurn = 0;
let trick = []; // {playerId, card}
let running = false;

const newGameBtn = document.getElementById("newGameBtn");
const statusText = document.getElementById("statusText");
const scoreList = document.getElementById("scoreList");
const trickArea = document.getElementById("trickArea");
const playerHand = document.getElementById("playerHand");

newGameBtn.addEventListener("click", startGame);

function setStatus(text) {
  statusText.textContent = text;
}

function makeDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, value: RANKS.indexOf(rank) });
    }
  }
  return deck;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function sortHand(hand) {
  hand.sort((a, b) => {
    const s = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    if (s !== 0) return s;
    return a.value - b.value;
  });
}

function startGame() {
  const deck = makeDeck();
  shuffle(deck);

  players.forEach((p) => {
    p.hand = [];
    p.tricks = 0;
  });

  for (let i = 0; i < 13; i++) {
    for (let p = 0; p < players.length; p++) {
      players[p].hand.push(deck.pop());
    }
  }

  players.forEach((p) => sortHand(p.hand));

  leader = 0;
  currentTurn = leader;
  trick = [];
  running = true;

  render();
  setStatus("Neues Spiel gestartet. Du führst den ersten Stich an.");
  maybePlayBots();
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

function canPlayCard(player, card) {
  const lead = ledSuit();
  if (!lead) return true;
  if (card.suit === lead) return true;

  const hasLeadSuit = player.hand.some((c) => c.suit === lead);
  return !hasLeadSuit;
}

function playCard(playerId, cardIndex) {
  if (!running) return;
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

function finishTrick() {
  const lead = trick[0].card.suit;
  let winner = trick[0];

  for (const t of trick) {
    if (t.card.suit === lead && t.card.value > winner.card.value) {
      winner = t;
    }
  }

  players[winner.playerId].tricks += 1;
  leader = winner.playerId;
  currentTurn = leader;

  setStatus(`${players[winner.playerId].name} gewinnt den Stich mit ${cardLabel(winner.card)}.`);
  render();

  const allEmpty = players.every((p) => p.hand.length === 0);
  if (allEmpty) {
    running = false;
    showGameResult();
    return;
  }

  setTimeout(() => {
    trick = [];
    render();
    maybePlayBots();
  }, 900);
}

function botChooseCard(bot) {
  const lead = ledSuit();

  if (!lead) {
    // lead with lowest card
    return 0;
  }

  const validIndices = bot.hand
    .map((card, idx) => ({ card, idx }))
    .filter(({ card }) => canPlayCard(bot, card));

  // simple logic: play lowest valid card
  validIndices.sort((a, b) => a.card.value - b.card.value);
  return validIndices[0].idx;
}

function maybePlayBots() {
  if (!running) return;
  const p = players[currentTurn];
  if (p.isHuman) {
    setStatus(ledSuit() ? `Du bist dran. Bediene ${ledSuit()} wenn möglich.` : "Du bist dran. Spiele eine Karte.");
    render();
    return;
  }

  setTimeout(() => {
    const idx = botChooseCard(p);
    playCard(p.id, idx);
  }, 650);
}

function showGameResult() {
  const sorted = [...players].sort((a, b) => b.tricks - a.tricks);
  const winner = sorted[0];
  const tie = sorted.filter((p) => p.tricks === winner.tricks);

  if (tie.length > 1) {
    setStatus(`Spielende: Unentschieden mit ${winner.tricks} Stichen (${tie.map((p) => p.name).join(", ")}).`);
  } else {
    setStatus(`Spielende: ${winner.name} gewinnt mit ${winner.tricks} Stichen.`);
  }
  render();
}

function renderScores() {
  scoreList.innerHTML = "";
  players.forEach((p) => {
    const li = document.createElement("li");
    li.textContent = `${p.name}: ${p.tricks}`;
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
    name.textContent = p.name + (p.id === currentTurn && running ? " • dran" : "");

    const card = trick.find((t) => t.playerId === p.id)?.card;
    const cardEl = document.createElement("div");
    cardEl.className = "card";
    cardEl.textContent = card ? cardLabel(card) : "—";
    if (card && isRedSuit(card.suit)) cardEl.style.color = "#cf1637";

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

    const playable = running && currentTurn === 0 && canPlayCard(human, card);
    if (!playable) btn.classList.add("invalid");

    btn.addEventListener("click", () => playCard(0, idx));
    playerHand.appendChild(btn);
  });
}

function render() {
  renderScores();
  renderTrick();
  renderHand();
}

render();
