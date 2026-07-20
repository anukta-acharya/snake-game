# 🐍 Modern Retro Snake Game

A fully playable, modern take on the classic Snake game — built entirely from scratch with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6)**. No frameworks, no game engines, no libraries. Just the Canvas API and clean, hand-written code.

![Made with HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![Made with CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![Made with JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![No Frameworks](https://img.shields.io/badge/Frameworks-None-success)

---
Link: snake-game-beige-kappa.vercel.app

## ✨ Features

- 🕹️ **Smooth, grid-based movement** on a 400×400 canvas (20×20 grid, 20px cells)
- 🎨 **Custom pixel-art image assets** — no colored rectangles, every element (snake, food, panels, buttons) is a drawn sprite
- 🔄 **Rotating snake head** — the head sprite rotates in real time to face the direction of travel
- 🍎 **Three food types**:
  - Apple — always on the board, +1 point
  - Cherry — spawns every 10s, disappears after 5s, +3 points
  - Golden Apple — 5% spawn chance, +5 points, and slightly increases speed
- 💥 **Wall & self-collision detection** with a Game Over screen
- ⏸️ **Pause / Resume**, **Restart**, and a dedicated **Start screen**
- 🏆 **Persistent high score** via `localStorage`
- 🔊 **Sound effects** for eating, bonus food, and game over, with a mute toggle
- 🌌 **Dark neon arcade UI** — glassmorphism panels, glow effects, fade transitions, animated buttons
- 📱 **Fully responsive** — scales cleanly from desktop down to small mobile screens
- 🧼 **Clean, commented, framework-free code** organized into small, single-purpose functions

---

## 📸 Screenshots

> Add your own gameplay screenshots/GIFs here after running the game locally, e.g.:
>
> `![Start Screen](docs/screenshot-start.png)`
> `![Gameplay](docs/screenshot-gameplay.png)`
> `![Game Over](docs/screenshot-gameover.png)`

---

## 📁 Folder Structure

```
snake-game/
│
├── index.html              # Semantic HTML markup (no inline CSS/JS)
├── style.css                # Dark neon arcade theme, glassmorphism, animations
├── script.js                 # Game logic — vanilla ES6, organized into functions
├── README.md
├── LICENSE
│
├── assets/
│   └── images/
│       ├── background.png       # Seamless dark neon grid background
│       ├── logo.png             # Neon green wordmark logo
│       ├── snake-head.png       # Rotates to match movement direction
│       ├── snake-body.png       # Repeating body segment
│       ├── snake-tail.png       # Tapered tail sprite
│       ├── apple.png            # Standard food (+1)
│       ├── cherry.png           # Timed bonus food (+3)
│       ├── golden-apple.png     # Rare glowing food (+5, speed boost)
│       ├── score-panel.png      # Glass score panel background
│       ├── start-button.png     # Neon "Start" button
│       ├── restart-button.png   # Neon "Restart" button
│       └── game-over-panel.png  # Game over popup background
│
└── sounds/
    ├── eat.wav
    ├── bonus.wav
    └── gameover.wav
```

---

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/snake-game.git
   cd snake-game
   ```

2. **Run it locally**

   Because the game loads images and audio via relative paths, open it through a local server rather than double-clicking the HTML file directly (avoids browser file:// restrictions):

   - **VS Code**: install the *Live Server* extension → right-click `index.html` → **Open with Live Server**
   - **Python**:
     ```bash
     python3 -m http.server 8000
     ```
     then visit `http://localhost:8000`
   - **Node**:
     ```bash
     npx serve .
     ```

No build step, no `npm install`, no dependencies. It just runs.

---

## 🎮 How to Play

1. Click **Start** (or press any arrow key) to begin.
2. Guide the snake around the board to eat food and grow longer.
3. Avoid crashing into the walls or the snake's own body.
4. Grab **cherries** and **golden apples** when they appear for bonus points.
5. Beat your **high score** — it's saved automatically between sessions.

### Controls

| Key                          | Action        |
|-------------------------------|---------------|
| `↑` `↓` `←` `→` / `W A S D`   | Move the snake |
| `Space`                       | Pause / Resume |
| `Enter`                       | Restart (after Game Over) |

---

## 🛠️ Tech Notes

- **Snake representation**: the snake is a simple array of `{ x, y }` grid coordinates, with the head at index `0`.
- **Growth logic**: eating food calls `snake.unshift(newHead)` **without** a matching `snake.pop()`, so the snake grows by exactly one segment. On a normal move, both `unshift` and `pop` run, so the snake glides forward without changing length.
- **Head rotation**: the head sprite is drawn facing right by default. Each frame, `ctx.translate()` + `ctx.rotate()` + `ctx.drawImage()` rotate it to match the current direction (0°/90°/180°/270°).
- **Movement timing**: the snake advances on a fixed interval (120–150ms) that is decoupled from the render loop, which runs on `requestAnimationFrame` for smooth 60 FPS visuals regardless of movement speed.
- **Draw order** (every frame): background → food → bonus fruit → snake body → snake tail → snake head → score.

---

## 🔮 Future Improvements

- [ ] Difficulty levels (adjustable starting speed / grid size)
- [ ] Mobile on-screen swipe/touch controls
- [ ] Obstacles / wrap-around wall mode
- [ ] Local leaderboard with player initials
- [ ] Theming system (multiple color palettes / skins)
- [ ] Power-ups (e.g., temporary invincibility, slow-motion)

---

## 📄 License

Released under the [MIT License](LICENSE) — free to use, modify, and distribute.

---

Built as a portfolio project to demonstrate clean vanilla JavaScript game architecture, Canvas API usage, and modern front-end UI design without relying on any external frameworks or engines.
