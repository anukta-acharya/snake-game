/* =========================================================
   Modern Retro Snake Game — script.js
   Vanilla JavaScript (ES6), HTML5 Canvas API. No frameworks.
   ========================================================= */

'use strict';

/* =========================================================
   1. CONSTANTS
   ========================================================= */
const CANVAS_SIZE   = 400;               // canvas is 400x400
const GRID_SIZE     = 20;                // 20x20 grid
const CELL_SIZE     = CANVAS_SIZE / GRID_SIZE; // 20px per cell

const MOVE_INTERVAL_START = 140;         // ms, within the 120-150ms range
const MOVE_INTERVAL_MIN   = 80;          // fastest speed after golden apples
const SPEED_STEP          = 4;           // ms shaved off per golden apple

const CHERRY_SPAWN_INTERVAL_MS = 10000;  // cherry appears every 10s
const CHERRY_LIFETIME_MS       = 5000;   // cherry disappears after 5s
const GOLDEN_APPLE_CHANCE      = 0.05;   // 5% chance when spawning food

const SCORE_APPLE  = 1;
const SCORE_CHERRY = 3;
const SCORE_GOLDEN = 5;

const DIRECTIONS = {
  UP:    { x: 0,  y: -1, angle: 270 },
  DOWN:  { x: 0,  y: 1,  angle: 90 },
  LEFT:  { x: -1, y: 0,  angle: 180 },
  RIGHT: { x: 1,  y: 0,  angle: 0 },
};

const OPPOSITE = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

const GAME_STATE = {
  START: 'START',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

const HIGH_SCORE_KEY = 'snakeGame.highScore';
const MUTE_KEY       = 'snakeGame.muted';

/* =========================================================
   2. DOM REFERENCES
   ========================================================= */
const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');

const scoreValueEl     = document.getElementById('scoreValue');
const highScoreValueEl = document.getElementById('highScoreValue');
const finalScoreEl     = document.getElementById('finalScore');
const finalHighScoreEl = document.getElementById('finalHighScore');

const startOverlay    = document.getElementById('startOverlay');
const pauseOverlay    = document.getElementById('pauseOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');

const startBtn   = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const muteBtn    = document.getElementById('muteBtn');

const gameStage = document.querySelector('.game-stage');

/* =========================================================
   3. ASSET LOADING (images + sounds)
   ========================================================= */
const IMAGE_SOURCES = {
  background: 'assets/images/background.png',
  snakeHead:  'assets/images/snake-head.png',
  snakeBody:  'assets/images/snake-body.png',
  snakeTail:  'assets/images/snake-tail.png',
  apple:      'assets/images/apple.png',
  cherry:     'assets/images/cherry.png',
  goldenApple:'assets/images/golden-apple.png',
};

const images = {};
let imagesLoaded = 0;
const totalImages = Object.keys(IMAGE_SOURCES).length;

function loadImages(onAllLoaded) {
  Object.entries(IMAGE_SOURCES).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      imagesLoaded += 1;
      if (imagesLoaded === totalImages) onAllLoaded();
    };
    img.onerror = () => {
      console.error(`Failed to load image: ${src}`);
      imagesLoaded += 1;
      if (imagesLoaded === totalImages) onAllLoaded();
    };
    images[key] = img;
  });
}

const sounds = {
  eat:      new Audio('sounds/eat.wav'),
  bonus:    new Audio('sounds/bonus.wav'),
  gameover: new Audio('sounds/gameover.wav'),
};

let isMuted = localStorage.getItem(MUTE_KEY) === 'true';

function playSound(name) {
  if (isMuted) return;
  const base = sounds[name];
  if (!base) return;
  // clone so overlapping plays don't cut each other off
  const clone = base.cloneNode();
  clone.volume = 0.5;
  clone.play().catch(() => {}); // ignore autoplay-block errors
}

/* =========================================================
   4. GAME STATE VARIABLES
   ========================================================= */
let snake = [];              // array of {x, y} in grid units
let direction = 'RIGHT';     // current direction
let pendingDirection = 'RIGHT'; // buffered next direction (avoids double-turn bug)

let food = null;             // { x, y, type: 'apple' }
let cherry = null;           // { x, y, spawnedAt, type: 'cherry' } | null
let goldenApple = null;      // { x, y, type: 'golden' } | null

let score = 0;
let highScore = Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;

let gameState = GAME_STATE.START;
let moveInterval = MOVE_INTERVAL_START;

let lastMoveTime = 0;
let cherryTimerId = null;
let cherryExpireId = null;
let animationFrameId = null;

/* =========================================================
   5. INITIALIZATION / RESTART LOGIC
   ========================================================= */
function initSnake() {
  // Start with 3 segments moving right, matching the array format in the spec
  snake = [
    { x: 8 * CELL_SIZE, y: 10 * CELL_SIZE },
    { x: 7 * CELL_SIZE, y: 10 * CELL_SIZE },
    { x: 6 * CELL_SIZE, y: 10 * CELL_SIZE },
  ];
}

function resetGame() {
  initSnake();
  direction = 'RIGHT';
  pendingDirection = 'RIGHT';
  score = 0;
  moveInterval = MOVE_INTERVAL_START;
  food = spawnFood();
  clearCherryTimers();
  cherry = null;
  goldenApple = null;
  scheduleCherrySpawn();
  updateScoreDisplay();
  lastMoveTime = 0;
}

function clearCherryTimers() {
  if (cherryTimerId) clearTimeout(cherryTimerId);
  if (cherryExpireId) clearTimeout(cherryExpireId);
  cherryTimerId = null;
  cherryExpireId = null;
}

/* =========================================================
   6. FOOD LOGIC
   ========================================================= */
function isOccupiedBySnake(x, y) {
  return snake.some(segment => segment.x === x && segment.y === y);
}

function randomGridPosition() {
  const x = Math.floor(Math.random() * GRID_SIZE) * CELL_SIZE;
  const y = Math.floor(Math.random() * GRID_SIZE) * CELL_SIZE;
  return { x, y };
}

function randomEmptyPosition() {
  let pos;
  do {
    pos = randomGridPosition();
  } while (
    isOccupiedBySnake(pos.x, pos.y) ||
    (food && food.x === pos.x && food.y === pos.y) ||
    (cherry && cherry.x === pos.x && cherry.y === pos.y) ||
    (goldenApple && goldenApple.x === pos.x && goldenApple.y === pos.y)
  );
  return pos;
}

// Spawns the always-available apple, occasionally a golden apple instead.
function spawnFood() {
  const pos = randomEmptyPosition();
  if (Math.random() < GOLDEN_APPLE_CHANCE) {
    goldenApple = { x: pos.x, y: pos.y };
    // still need a normal apple on the board
    const applePos = randomEmptyPosition();
    return { x: applePos.x, y: applePos.y, type: 'apple' };
  }
  return { x: pos.x, y: pos.y, type: 'apple' };
}

function scheduleCherrySpawn() {
  cherryTimerId = setTimeout(() => {
    if (gameState !== GAME_STATE.PLAYING) {
      scheduleCherrySpawn();
      return;
    }
    const pos = randomEmptyPosition();
    cherry = { x: pos.x, y: pos.y };
    cherryExpireId = setTimeout(() => {
      cherry = null;
      scheduleCherrySpawn();
    }, CHERRY_LIFETIME_MS);
  }, CHERRY_SPAWN_INTERVAL_MS);
}

/* =========================================================
   7. INPUT HANDLING
   ========================================================= */
function setDirection(newDirection) {
  // prevent reversing directly into itself
  if (OPPOSITE[newDirection] === direction) return;
  pendingDirection = newDirection;
}

function handleKeydown(e) {
  switch (e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      setDirection('UP');
      e.preventDefault();
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      setDirection('DOWN');
      e.preventDefault();
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
      setDirection('LEFT');
      e.preventDefault();
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      setDirection('RIGHT');
      e.preventDefault();
      break;
    case ' ':
      togglePause();
      e.preventDefault();
      break;
    case 'Enter':
      if (gameState === GAME_STATE.GAME_OVER) restartGame();
      e.preventDefault();
      break;
    default:
      break;
  }
}

document.addEventListener('keydown', handleKeydown);

/* =========================================================
   8. GAME STATE TRANSITIONS
   ========================================================= */
function startGame() {
  resetGame();
  gameState = GAME_STATE.PLAYING;
  startOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  lastMoveTime = performance.now();
  if (!animationFrameId) animationFrameId = requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (gameState === GAME_STATE.PLAYING) {
    gameState = GAME_STATE.PAUSED;
    pauseOverlay.classList.remove('hidden');
  } else if (gameState === GAME_STATE.PAUSED) {
    gameState = GAME_STATE.PLAYING;
    pauseOverlay.classList.add('hidden');
    lastMoveTime = performance.now();
  }
}

function endGame() {
  gameState = GAME_STATE.GAME_OVER;
  clearCherryTimers();
  playSound('gameover');

  if (score > highScore) {
    highScore = score;
    localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
  }

  finalScoreEl.textContent = String(score);
  finalHighScoreEl.textContent = String(highScore);
  updateScoreDisplay();

  gameOverOverlay.classList.remove('hidden');
  gameStage.classList.add('shake');
  setTimeout(() => gameStage.classList.remove('shake'), 400);
}

function restartGame() {
  gameOverOverlay.classList.add('hidden');
  startGame();
}

/* =========================================================
   9. COLLISION DETECTION
   ========================================================= */
function isWallCollision(head) {
  return (
    head.x < 0 ||
    head.y < 0 ||
    head.x >= CANVAS_SIZE ||
    head.y >= CANVAS_SIZE
  );
}

function isSelfCollision(head, body) {
  return body.some(segment => segment.x === head.x && segment.y === head.y);
}

/* =========================================================
   10. SNAKE MOVEMENT + GROWTH
   ========================================================= */
function moveSnake() {
  direction = pendingDirection;
  const dir = DIRECTIONS[direction];

  const currentHead = snake[0];
  const newHead = {
    x: currentHead.x + dir.x * CELL_SIZE,
    y: currentHead.y + dir.y * CELL_SIZE,
  };

  // --- collisions end the game before mutating the snake array ---
  if (isWallCollision(newHead) || isSelfCollision(newHead, snake)) {
    endGame();
    return;
  }

  let ateSomething = false;

  // Apple
  if (food && newHead.x === food.x && newHead.y === food.y) {
    score += SCORE_APPLE;
    playSound('eat');
    food = spawnFood();
    ateSomething = true;
  }

  // Cherry (bonus, temporary)
  if (cherry && newHead.x === cherry.x && newHead.y === cherry.y) {
    score += SCORE_CHERRY;
    playSound('bonus');
    clearTimeout(cherryExpireId);
    cherry = null;
    ateSomething = true;
  }

  // Golden apple (rare, speeds the game up)
  if (goldenApple && newHead.x === goldenApple.x && newHead.y === goldenApple.y) {
    score += SCORE_GOLDEN;
    playSound('bonus');
    goldenApple = null;
    moveInterval = Math.max(MOVE_INTERVAL_MIN, moveInterval - SPEED_STEP);
    ateSomething = true;
  }

  // Growth rule: unshift always; only pop when nothing was eaten
  snake.unshift(newHead);
  if (!ateSomething) {
    snake.pop();
  }

  if (ateSomething) updateScoreDisplay();
}

/* =========================================================
   11. ROTATION LOGIC FOR SNAKE HEAD
   ========================================================= */
function drawRotatedImage(image, x, y, size, angleDegrees) {
  const angleRad = (angleDegrees * Math.PI) / 180;
  const cx = x + size / 2;
  const cy = y + size / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/* =========================================================
   12. DRAWING (fixed draw order per frame)
   ========================================================= */
function drawBackground() {
  if (images.background && images.background.complete) {
    ctx.drawImage(images.background, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
  } else {
    ctx.fillStyle = '#0a0c14';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }
}

function drawFood() {
  if (food && images.apple) {
    ctx.drawImage(images.apple, food.x, food.y, CELL_SIZE, CELL_SIZE);
  }
}

function drawBonusFruit() {
  if (cherry && images.cherry) {
    ctx.drawImage(images.cherry, cherry.x, cherry.y, CELL_SIZE, CELL_SIZE);
  }
  if (goldenApple && images.goldenApple) {
    ctx.drawImage(images.goldenApple, goldenApple.x, goldenApple.y, CELL_SIZE, CELL_SIZE);
  }
}

function drawSnakeBody() {
  // all segments except head and tail
  for (let i = 1; i < snake.length - 1; i++) {
    const seg = snake[i];
    ctx.drawImage(images.snakeBody, seg.x, seg.y, CELL_SIZE, CELL_SIZE);
  }
}

function drawSnakeTail() {
  if (snake.length < 2) return;
  const tail = snake[snake.length - 1];
  const beforeTail = snake[snake.length - 2];

  // orient tail based on the direction it is being "pulled" from
  let angle = DIRECTIONS[direction].angle;
  const dx = beforeTail.x - tail.x;
  const dy = beforeTail.y - tail.y;
  if (dx > 0) angle = DIRECTIONS.RIGHT.angle;
  else if (dx < 0) angle = DIRECTIONS.LEFT.angle;
  else if (dy > 0) angle = DIRECTIONS.DOWN.angle;
  else if (dy < 0) angle = DIRECTIONS.UP.angle;

  drawRotatedImage(images.snakeTail, tail.x, tail.y, CELL_SIZE, angle);
}

function drawSnakeHead() {
  const head = snake[0];
  const angle = DIRECTIONS[direction].angle;
  drawRotatedImage(images.snakeHead, head.x, head.y, CELL_SIZE, angle);
}

function drawScore() {
  // primary score UI lives in the HTML scoreboard; this keeps a lightweight
  // in-canvas readout too, useful if the canvas is ever used standalone.
  ctx.font = '10px "Press Start 2P", monospace';
  ctx.fillStyle = 'rgba(57, 255, 20, 0.85)';
  ctx.textBaseline = 'top';
  ctx.fillText(`${score}`, 8, 8);
}

function render() {
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  drawBackground();     // 1
  drawFood();            // 2
  drawBonusFruit();      // 3
  drawSnakeBody();       // 4
  drawSnakeTail();       // 5
  drawSnakeHead();       // 6
  drawScore();           // 7
}

/* =========================================================
   13. SCORE DISPLAY
   ========================================================= */
function updateScoreDisplay() {
  scoreValueEl.textContent = String(score);
  highScoreValueEl.textContent = String(Math.max(highScore, score));
}

/* =========================================================
   14. MAIN GAME LOOP (rAF for smooth 60fps rendering,
       fixed-interval snake movement decoupled from framerate)
   ========================================================= */
function gameLoop(timestamp) {
  if (gameState === GAME_STATE.PLAYING) {
    if (timestamp - lastMoveTime >= moveInterval) {
      moveSnake();
      lastMoveTime = timestamp;
    }
    render();
  }
  animationFrameId = requestAnimationFrame(gameLoop);
}

/* =========================================================
   15. MUTE TOGGLE
   ========================================================= */
function updateMuteButton() {
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(isMuted));
}

function toggleMute() {
  isMuted = !isMuted;
  localStorage.setItem(MUTE_KEY, String(isMuted));
  updateMuteButton();
}

/* =========================================================
   16. EVENT LISTENERS (buttons)
   ========================================================= */
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', restartGame);
muteBtn.addEventListener('click', toggleMute);

/* =========================================================
   17. BOOTSTRAP
   ========================================================= */
function init() {
  highScoreValueEl.textContent = String(highScore);
  updateMuteButton();
  initSnake();
  render(); // draw an initial idle frame behind the start overlay
}

loadImages(init);
