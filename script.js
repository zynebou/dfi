const games = {
  morpion: { title: 'Morpion', description: 'Aligne trois croix avant l’ordinateur.', art: '× ○ ×', colors: ['#e9e1fc', '#60419a'], rules: 'Tu joues les croix. Aligne-en trois pour marquer 10 points. Un match nul rapporte 3 points.', mount: morpion },
  snake: { title: 'Snake', description: 'Fais grandir le serpent sans te cogner.', art: '▰▰▸', colors: ['#dff2bf', '#455e24'], rules: 'Dirige le serpent avec les flèches du clavier ou les boutons. Chaque fruit rapporte 1 point.', mount: snake },
  memory: { title: 'Mémoire', description: 'Retourne les cartes et retrouve les paires.', art: '◆ ◈', colors: ['#fce3d8', '#a04436'], rules: 'Retrouve les six paires. Chaque paire rapporte 2 points.', mount: memory },
  hands: { title: 'Pierre-Papier-Ciseaux', description: 'Défie l’ordinateur en cinq manches.', art: '✊ ✌', colors: ['#dcebf9', '#345e83'], rules: 'Choisis un geste à chaque manche. Une victoire rapporte 3 points et une égalité rapporte 1 point.', mount: hands },
  guess: { title: 'Nombre mystère', description: 'Trouve le bon nombre grâce aux indices.', art: '7 ?', colors: ['#fbefc8', '#805f22'], rules: 'Devine le nombre entre 1 et 100 en sept essais. Une victoire rapporte 2 points par essai restant, plus 2 points.', mount: guess },
};

const byId = id => document.getElementById(id);
const home = byId('home');
const play = byId('play');
const board = byId('board');
const status = byId('status');
let records = {};
let current = null;
let score = 0;
let cleanup = () => {};

try {
  const saved = JSON.parse(localStorage.getItem('game-zone-records')) || {};
  for (const id of Object.keys(games)) {
    if (Number.isSafeInteger(saved[id]) && saved[id] > 0) records[id] = saved[id];
  }
} catch {
  // Scores still work in memory when browser storage is unavailable.
}

function makeButton(label, onClick, className = 'button') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function refreshTotal() {
  byId('total').textContent = Object.values(records).reduce((sum, record) => sum + record, 0);
}

function addPoints(points) {
  score += points;
  byId('points').textContent = score;
  if (score <= (records[current] || 0)) return;
  records[current] = score;
  refreshTotal();
  try {
    localStorage.setItem('game-zone-records', JSON.stringify(records));
  } catch {
    // Keep the record for the current session.
  }
}

function renderCards() {
  const cards = byId('cards');
  cards.replaceChildren();
  for (const [id, game] of Object.entries(games)) {
    const card = document.createElement('article');
    card.className = 'card';
    card.style.setProperty('--tint', game.colors[0]);
    card.style.setProperty('--art', game.colors[1]);
    card.innerHTML = '<div class="card-art" aria-hidden="true"><b></b></div><div class="card-body"><h3></h3><p></p><div class="card-actions"><span class="record"></span></div></div>';
    card.querySelector('b').textContent = game.art;
    card.querySelector('h3').textContent = game.title;
    card.querySelector('p').textContent = game.description;
    card.querySelector('.record').textContent = 'Record · ' + (records[id] || 0) + ' pts';
    const start = makeButton('Commencer', () => startGame(id));
    start.id = 'start-' + id;
    start.setAttribute('aria-label', 'Commencer — ' + game.title);
    card.querySelector('.card-actions').prepend(start);
    cards.append(card);
  }
}

function startGame(id) {
  cleanup();
  current = id;
  score = 0;
  byId('points').textContent = '0';
  home.hidden = true;
  play.hidden = false;
  board.replaceChildren();
  byId('game-title').textContent = games[id].title;
  byId('rules').textContent = games[id].rules;
  cleanup = games[id].mount() || (() => {});
  window.scrollTo(0, 0);
  byId('game-title').focus({ preventScroll: true });
}

function showHome() {
  const previous = current;
  cleanup();
  cleanup = () => {};
  current = null;
  board.replaceChildren();
  play.hidden = true;
  home.hidden = false;
  renderCards();
  if (previous) byId('start-' + previous).focus();
  else window.scrollTo(0, 0);
}

byId('back').addEventListener('click', showHome);
byId('brand').addEventListener('click', event => {
  event.preventDefault();
  showHome();
});
byId('restart').addEventListener('click', () => startGame(current));
refreshTotal();
renderCards();

function tileGrid(columns) {
  const grid = document.createElement('div');
  grid.className = 'tiles';
  grid.style.gridTemplateColumns = 'repeat(' + columns + ', minmax(0, 1fr))';
  board.append(grid);
  return grid;
}

function morpion() {
  const grid = tileGrid(3);
  const values = Array(9).fill('');
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  status.textContent = 'À toi de jouer.';
  const cells = values.map((_, index) => {
    const cell = makeButton('', () => turn(index), 'tile');
    cell.setAttribute('aria-label', 'Case ' + (index + 1) + ', vide');
    grid.append(cell);
    return cell;
  });

  function place(index, mark) {
    values[index] = mark;
    cells[index].textContent = mark;
    cells[index].setAttribute('aria-label', 'Case ' + (index + 1) + ', ' + mark);
    cells[index].disabled = true;
  }

  function finish(mark) {
    const line = lines.find(indices => indices.every(index => values[index] === mark));
    if (!line && values.includes('')) return false;
    cells.forEach(cell => { cell.disabled = true; });
    if (line) line.forEach(index => cells[index].classList.add('matched'));
    if (!line) {
      status.textContent = 'Match nul. +3 points';
      addPoints(3);
    } else if (mark === '×') {
      status.textContent = 'Tu as gagné ! +10 points';
      addPoints(10);
    } else {
      status.textContent = 'L’ordinateur a gagné.';
    }
    return true;
  }

  function completingMove(mark) {
    const line = lines.find(indices => indices.filter(index => values[index] === mark).length === 2 &&
      indices.some(index => values[index] === ''));
    return line?.find(index => values[index] === '');
  }

  function turn(index) {
    place(index, '×');
    if (finish('×')) return;
    const available = values.map((mark, i) => mark === '' ? i : null).filter(i => i !== null);
    const move = completingMove('○') ?? completingMove('×') ?? available[Math.floor(Math.random() * available.length)];
    place(move, '○');
    finish('○');
  }
}

function memory() {
  const symbols = ['★', '◆', '☀', '☾', '●', '✿'];
  const deck = [...symbols, ...symbols];
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  const grid = tileGrid(4);
  let first = null;
  let timer = null;
  let pairs = 0;
  status.textContent = '0 paire sur 6';
  deck.forEach((symbol, index) => {
    const label = 'Carte ' + (index + 1);
    const card = makeButton('?', () => {
      if (timer !== null) return;
      card.textContent = symbol;
      card.setAttribute('aria-label', label + ', ' + symbol);
      card.disabled = true;
      card.classList.add('revealed');
      const selected = { card, symbol, label };
      if (!first) {
        first = selected;
        return;
      }
      if (first.symbol === symbol) {
        for (const tile of [first.card, card]) tile.classList.add('matched');
        first = null;
        pairs++;
        addPoints(2);
        status.textContent = pairs === 6 ? 'Bravo, les six paires sont trouvées !' : pairs + ' sur 6 paires trouvées';
        return;
      }
      timer = setTimeout(() => {
        for (const tile of [first, selected]) {
          tile.card.textContent = '?';
          tile.card.setAttribute('aria-label', tile.label + ', cachée');
          tile.card.classList.remove('revealed');
          tile.card.disabled = false;
        }
        first = null;
        timer = null;
      }, 750);
    }, 'tile');
    card.setAttribute('aria-label', label + ', cachée');
    grid.append(card);
  });
  return () => clearTimeout(timer);
}

function hands() {
  const names = ['Pierre', 'Papier', 'Ciseaux'];
  const icons = ['✊', '✋', '✌️'];
  const choices = document.createElement('div');
  choices.className = 'choices';
  board.append(choices);
  let rounds = 0;
  status.textContent = 'Manche 1 sur 5';
  names.forEach((name, index) => {
    choices.append(makeButton(icons[index] + ' ' + name, () => {
      const opponent = Math.floor(Math.random() * names.length);
      rounds++;
      const result = (index - opponent + names.length) % names.length;
      addPoints([1, 3, 0][result]);
      const outcome = ['Égalité', 'Victoire', 'Défaite'][result];
      status.textContent = 'Manche ' + rounds + '/5 · Ordinateur : ' + names[opponent] + ' · ' + outcome +
        (rounds === 5 ? ' · Partie terminée.' : '');
      if (rounds === 5) {
        for (const button of choices.children) button.disabled = true;
      }
    }, 'choice'));
  });
}

function guess() {
  const secret = 1 + Math.floor(Math.random() * 100);
  let remaining = 7;
  status.textContent = '7 essais disponibles.';
  const form = document.createElement('form');
  form.className = 'guess';
  form.innerHTML = '<label for="guess-input">Ton nombre <input id="guess-input" name="guess" type="number" min="1" max="100" step="1" inputmode="numeric" required></label><button class="button" type="submit">Valider</button>';
  const input = form.elements.guess;
  const submit = form.querySelector('button');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!remaining || input.disabled || !input.checkValidity()) return;
    const value = input.valueAsNumber;
    remaining--;
    if (value === secret || remaining === 0) {
      if (value === secret) {
        addPoints(2 * (remaining + 1));
        status.textContent = 'Bravo, le nombre était ' + secret + ' !';
      } else {
        status.textContent = 'Essais épuisés. Le nombre était ' + secret + '.';
      }
      input.disabled = true;
      submit.disabled = true;
      return;
    }
    status.textContent = value < secret ? 'Le nombre est plus grand.' : 'Le nombre est plus petit.';
    status.textContent += ' Il te reste ' + remaining + (remaining === 1 ? ' essai.' : ' essais.');
    input.focus();
    input.select();
  });
  board.append(form);
}

function snake() {
  const count = 18;
  const size = 20;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = count * size;
  canvas.className = 'snake-field';
  canvas.setAttribute('aria-label', 'Plateau de Snake');
  const context = canvas.getContext('2d');
  const body = [{ x: 7, y: 9 }, { x: 6, y: 9 }, { x: 5, y: 9 }];
  const directions = {
    ArrowUp: { x: 0, y: -1, icon: '↑', label: 'Haut' },
    ArrowLeft: { x: -1, y: 0, icon: '←', label: 'Gauche' },
    ArrowDown: { x: 0, y: 1, icon: '↓', label: 'Bas' },
    ArrowRight: { x: 1, y: 0, icon: '→', label: 'Droite' },
  };
  let direction = directions.ArrowRight;
  let next = null;
  let timer = null;
  let ended = false;
  let fruit = { x: 12, y: 9 };
  const same = (a, b) => a.x === b.x && a.y === b.y;

  const controls = document.createElement('div');
  controls.className = 'directions';
  Object.entries(directions).forEach(([key, move]) => {
    const button = makeButton(move.icon, () => steer(key), 'arrow');
    button.setAttribute('aria-label', move.label);
    controls.append(button);
  });
  board.append(canvas, controls);
  status.textContent = 'Choisis une direction pour démarrer.';
  draw();

  function draw() {
    context.fillStyle = '#202321';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#343a31';
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) context.fillRect(x * size, y * size, size - 1, size - 1);
    }
    if (fruit) {
      context.fillStyle = '#ff927d';
      context.beginPath();
      context.arc(fruit.x * size + size / 2, fruit.y * size + size / 2, 7, 0, 2 * Math.PI);
      context.fill();
    }
    body.forEach((part, index) => {
      context.fillStyle = index === 0 ? '#e7ff98' : '#a8c968';
      context.fillRect(part.x * size + 1, part.y * size + 1, size - 3, size - 3);
    });
  }

  function stop(message) {
    ended = true;
    clearInterval(timer);
    status.textContent = message;
    for (const button of controls.children) button.disabled = true;
  }

  function tick() {
    direction = next || direction;
    next = null;
    const head = { x: body[0].x + direction.x, y: body[0].y + direction.y };
    const eating = same(head, fruit);
    const occupied = eating ? body : body.slice(0, -1);
    if (head.x < 0 || head.y < 0 || head.x >= count || head.y >= count || occupied.some(part => same(part, head))) {
      stop('Partie terminée. Score : ' + score + ' points.');
      return;
    }
    body.unshift(head);
    if (eating) {
      addPoints(1);
      const empty = [];
      for (let y = 0; y < count; y++) {
        for (let x = 0; x < count; x++) {
          const cell = { x, y };
          if (!body.some(part => same(part, cell))) empty.push(cell);
        }
      }
      fruit = empty[Math.floor(Math.random() * empty.length)];
      if (!fruit) stop('Bravo, tu as rempli le plateau !');
    } else {
      body.pop();
    }
    draw();
  }

  function steer(key) {
    if (ended || next) return;
    const move = directions[key];
    if (move.x === -direction.x && move.y === -direction.y) return;
    next = move;
    if (timer === null) {
      status.textContent = 'Attrape les fruits !';
      timer = setInterval(tick, 145);
    }
  }

  function onKey(event) {
    if (!Object.hasOwn(directions, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) steer(event.key);
  }
  document.addEventListener('keydown', onKey);
  return () => {
    clearInterval(timer);
    document.removeEventListener('keydown', onKey);
  };
}
